// @vitest-environment node
import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'

const A = '00000000-0000-0000-0000-00000000000a', F = '00000000-0000-0000-0000-00000000000f', G = '00000000-0000-0000-0000-0000000000ff'
const C = '10000000-0000-0000-0000-000000000001', D = '10000000-0000-0000-0000-000000000002'
let db: PGlite
const comme = (id: string, sql: string) => db.transaction(async t => {
  await t.exec(`set local role authenticated; set local request.uid = '${id}'`)
  return (await t.query<any>(sql)).rows
})

beforeAll(async () => {
  db = new PGlite()
  // Reproduit le minimum fourni par Supabase.
  await db.exec(`create role anon; create role authenticated; create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
    grant usage on schema auth, public to authenticated, anon;
    alter default privileges in schema public grant all on tables to authenticated, anon;`)
  await db.exec(readFileSync('supabase/schema.sql', 'utf8'))
  await db.exec(`insert into auth.users values ('${A}'), ('${F}'), ('${G}');
    insert into public.profils (id, prenom, nom, email, role, groupe) values ('${A}','A','A','a','admin',''), ('${F}','F','F','f','forme','g'), ('${G}','G','G','g','forme','');
    insert into public.cas (id, lame, titre, niveau, sexe, age, statut) values ('${C}','L-1','t','Débutant','F',30,'publie'), ('${D}','L-2','t','Débutant','F',30,'brouillon');
    insert into public.corriges (cas_id, diagnostic) values ('${C}','secret'), ('${D}','secret');
    insert into public.parcours (titre, groupes) values ('p', '{g}'), ('sans groupe', '{""}');`)
}, 30_000)

describe("règles d'accès Supabase", () => {
  it('cache le corrigé et les brouillons à l’apprenant', async () => {
    expect(await comme(F, 'select * from corriges')).toEqual([])
    expect((await comme(F, 'select id from cas')).map(c => c.id)).toEqual([C])
    expect(await comme(A, 'select * from corriges')).toHaveLength(2)
  })
  it('refuse les écritures interdites à l’apprenant', async () => {
    await expect(comme(F, `insert into cas (lame, titre, niveau, sexe, age) values ('x','x','Débutant','F',1)`)).rejects.toThrow()
    expect(await comme(F, `update profils set role = 'admin' where id = '${F}' returning id`)).toEqual([])
    await expect(comme(F, `insert into lectures (cas_id, statut) values ('${C}', 'rendu')`)).rejects.toThrow()
    await expect(comme(F, `insert into lectures (cas_id) values ('${D}')`)).rejects.toThrow()
    await expect(comme(F, `insert into lectures (cas_id, user_id) values ('${C}', '${G}')`)).rejects.toThrow()
  })
  it("ouvre le corrigé après le rendu, puis accepte l'avis de l'admin seulement", async () => {
    const [l] = await comme(F, `insert into lectures (cas_id) values ('${C}') returning id`)
    await expect(comme(F, `select rendre_lecture('${l.id}')`)).rejects.toThrow(/vide/)
    await comme(F, `update lectures set comptes = '{"pnn": 100}', biologiste = true where id = '${l.id}'`)
    await expect(comme(F, `update lectures set statut = 'rendu' where id = '${l.id}'`)).rejects.toThrow()
    await expect(comme(G, `select rendre_lecture('${l.id}')`)).rejects.toThrow()
    await comme(F, `select rendre_lecture('${l.id}')`)
    expect(await comme(F, 'select diagnostic from corriges')).toEqual([{ diagnostic: 'secret' }])
    expect(await comme(G, 'select * from corriges')).toEqual([])
    expect(await comme(G, 'select * from lectures')).toEqual([])
    expect((await comme(F, 'select corrige from lectures'))[0].corrige).toMatchObject({ diagnostic: 'secret', biologiste: false })
    expect(await comme(F, `update lectures set comptes = '{"pnn": 1}' where id = '${l.id}' returning id`)).toEqual([])
    await expect(comme(F, `select donner_avis('${l.id}', 'valide', '')`)).rejects.toThrow()
    await comme(A, `select donner_avis('${l.id}', 'valide', 'ok')`)
    expect((await comme(F, 'select avis from lectures'))[0].avis.commentaire).toBe('ok')
  })
  it('limite les parcours aux inscrits et coupe un compte désactivé', async () => {
    expect(await comme(F, 'select titre from parcours')).toEqual([{ titre: 'p' }])
    expect(await comme(G, 'select titre from parcours')).toEqual([])
    await comme(A, `update profils set actif = false where id = '${F}'`)
    expect(await comme(F, 'select * from cas')).toEqual([])
    expect(await comme(F, 'select * from corriges')).toEqual([])
  })
})
