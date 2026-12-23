/** Petit magasin clé/valeur sur IndexedDB, avec repli en mémoire si le navigateur le refuse. */
const COLLECTIONS = ['users', 'secrets', 'cas', 'references', 'lectures', 'parcours', 'attestations', 'fiches', 'meta'] as const
export type Collection = (typeof COLLECTIONS)[number]
type Rec = { id: string }

const memoire = new Map<Collection, Map<string, Rec>>(COLLECTIONS.map(c => [c, new Map()]))
export let persistant = true

const base: Promise<IDBDatabase | null> = new Promise(res => {
  const repli = () => { persistant = false; res(null) }
  try {
    const r = indexedDB.open('hematologie-formation', 1)
    r.onupgradeneeded = () => COLLECTIONS.forEach(c => r.result.createObjectStore(c, { keyPath: 'id' }))
    r.onsuccess = () => res(r.result)
    r.onerror = repli
    r.onblocked = repli
  } catch { repli() }
})

function requete<T>(db: IDBDatabase, c: Collection, mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((ok, ko) => {
    const tx = db.transaction(c, mode)
    const r = f(tx.objectStore(c))
    tx.oncomplete = () => ok(r.result)
    tx.onerror = tx.onabort = () => ko(tx.error ?? new Error('Enregistrement impossible dans ce navigateur.'))
  })
}
export async function tous<T extends Rec>(c: Collection): Promise<T[]> {
  const db = await base
  return db ? requete(db, c, 'readonly', s => s.getAll() as IDBRequest<T[]>) : (structuredClone([...memoire.get(c)!.values()]) as T[])
}
export async function un<T extends Rec>(c: Collection, id: string): Promise<T | undefined> {
  const db = await base
  return db ? requete(db, c, 'readonly', s => s.get(id) as IDBRequest<T | undefined>) : (structuredClone(memoire.get(c)!.get(id)) as T | undefined)
}
export async function ecrire<T extends Rec>(c: Collection, v: T): Promise<T> {
  const db = await base
  if (db) await requete(db, c, 'readwrite', s => s.put(v))
  else memoire.get(c)!.set(v.id, structuredClone(v))
  return v
}
export async function retirer(c: Collection, id: string): Promise<void> {
  const db = await base
  if (db) await requete(db, c, 'readwrite', s => s.delete(id))
  else memoire.get(c)!.delete(id)
}
export async function vider(): Promise<void> {
  const db = await base
  for (const c of COLLECTIONS) {
    if (db) await requete(db, c, 'readwrite', s => s.clear())
    else memoire.get(c)!.clear()
  }
}
export { COLLECTIONS }
