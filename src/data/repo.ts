/**
 * Seul point d'accès aux données. Les pages n'utilisent que cet objet :
 * pour passer à Supabase, il suffit de réécrire ces fonctions (voir supabase/schema.sql).
 *
 * ATTENTION : dans cette version de démo tout vit dans le navigateur. Les contrôles d'accès
 * ci-dessous reproduisent les règles voulues mais ne constituent pas une vraie sécurité.
 */
import type { Attestation, Avis, Cas, Fiche, Lecture, Normes, Parcours, Reference, User } from '../domain/types'
import { NORMES_DEFAUT } from '../domain/xn'
import { COLLECTIONS, ecrire, retirer, tous, un, vider, type Collection } from './store'
import { completerBiologiste, semer } from './seed'

export const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('')
const maintenant = () => new Date().toISOString()
const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('')

interface Secret { id: string; sel: string; hash: string }
async function hacher(mdp: string, sel: string) {
  const enc = new TextEncoder()
  const cle = await crypto.subtle.importKey('raw', enc.encode(mdp), 'PBKDF2', false, ['deriveBits'])
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(sel), iterations: 100_000 }, cle, 256))
}
async function poserMdp(id: string, mdp: string) {
  const sel = uid()
  await ecrire<Secret>('secrets', { id, sel, hash: await hacher(mdp, sel) })
}

// ---------- Session (propre à l'onglet : admin et apprenant peuvent être ouverts côte à côte) ----------
let courant: User | null = null
const CLE = 'hf-session'
const session = {
  lire: () => { try { return sessionStorage.getItem(CLE) } catch { return null } },
  poser: (id: string | null) => { try { id ? sessionStorage.setItem(CLE, id) : sessionStorage.removeItem(CLE) } catch { /* mémoire seule */ } },
}
const connecte = () => { if (!courant) throw new Error('Session expirée, reconnectez-vous.'); return courant }
const admin = () => { const u = connecte(); if (u.role !== 'admin') throw new Error("Action réservée à l'administrateur."); return u }

let pret: Promise<void> | undefined
export const initialiser = () => (pret ??= (async () => {
  if (!(await un('meta', 'init'))) {
    await vider()
    await semer(poserMdp)
    await ecrire('meta', { id: 'init' })
  } else await completerBiologiste()
  const id = session.lire()
  const u = id ? await un<User>('users', id) : undefined
  courant = u?.actif ? u : null
})())

export const repo = {
  // ----- Authentification -----
  moi: () => courant,
  async connexion(email: string, mdp: string): Promise<User> {
    const u = (await tous<User>('users')).find(x => x.email.toLowerCase() === email.trim().toLowerCase())
    const s = u && (await un<Secret>('secrets', u.id))
    if (!u || !s || (await hacher(mdp, s.sel)) !== s.hash) throw new Error('Identifiant ou mot de passe incorrect.')
    if (!u.actif) throw new Error('Ce compte est désactivé. Contactez votre responsable de formation.')
    session.poser(u.id)
    return (courant = u)
  },
  deconnexion() { session.poser(null); courant = null },
  async changerMdp(actuel: string, nouveau: string) {
    const u = connecte()
    const s = await un<Secret>('secrets', u.id)
    if (!s || (await hacher(actuel, s.sel)) !== s.hash) throw new Error('Le mot de passe actuel est incorrect.')
    await poserMdp(u.id, nouveau)
  },
  async enregistrerTouches(touches: Record<string, string>) {
    courant = await ecrire<User>('users', { ...connecte(), touches })
    return courant
  },

  // ----- Comptes -----
  async users() { admin(); return (await tous<User>('users')).sort((a, b) => a.nom.localeCompare(b.nom, 'fr')) },
  async enregistrerUser(u: User, mdp?: string) {
    const moi = admin()
    if ((await tous<User>('users')).some(x => x.id !== u.id && x.email.toLowerCase() === u.email.trim().toLowerCase()))
      throw new Error('Un compte utilise déjà cet identifiant.')
    if (u.id === moi.id && (!u.actif || u.role !== 'admin')) throw new Error('Vous ne pouvez pas retirer vos propres droits.')
    await ecrire('users', { ...u, email: u.email.trim() })
    if (mdp) await poserMdp(u.id, mdp)
    if (u.id === moi.id) courant = u
  },

  // ----- Cas -----
  async casListe(): Promise<Cas[]> {
    const u = connecte()
    const l = await tous<Cas>('cas')
    return (u.role === 'admin' ? l : l.filter(c => c.statut === 'publie')).sort((a, b) => a.lame.localeCompare(b.lame, 'fr', { numeric: true }))
  },
  async cas(id: string): Promise<Cas | undefined> {
    const u = connecte()
    const c = await un<Cas>('cas', id)
    if (!c || u.role === 'admin' || c.statut === 'publie') return c
    // Un cas archivé reste consultable par ceux qui l'ont travaillé.
    return (await repo.lectures()).some(l => l.casId === id) ? c : undefined
  },
  /** Le corrigé n'est accessible à l’apprenant qu'après avoir rendu une lecture du cas. */
  async reference(casId: string): Promise<Reference | undefined> {
    const u = connecte()
    if (u.role !== 'admin' && !(await repo.lectures()).some(l => l.casId === casId && l.statut === 'rendu')) return undefined
    return un<Reference>('references', casId)
  },
  async enregistrerCas(c: Cas, r: Reference) {
    admin()
    const lame = c.lame.trim()
    if ((await tous<Cas>('cas')).some(x => x.id !== c.id && x.lame.toLowerCase() === lame.toLowerCase()))
      throw new Error(`La lame « ${lame} » est déjà associée à un autre cas.`)
    // Le corrigé d'abord : un cas publié ne doit jamais exister sans lui.
    await ecrire('references', { ...r, id: c.id, biologiste: !!r.biologiste })
    await ecrire('cas', { ...c, lame, majLe: maintenant() })
  },
  async supprimerCas(id: string) {
    admin()
    if ((await tous<Lecture>('lectures')).some(l => l.casId === id)) throw new Error('Ce cas a déjà été travaillé : archivez-le plutôt, pour garder les résultats.')
    for (const p of await tous<Parcours>('parcours')) if (p.casIds.includes(id)) await ecrire('parcours', { ...p, casIds: p.casIds.filter(x => x !== id) })
    await retirer('cas', id); await retirer('references', id)
  },

  // ----- Lectures -----
  async lectures(): Promise<Lecture[]> {
    const u = connecte()
    const l = await tous<Lecture>('lectures')
    return (u.role === 'admin' ? l : l.filter(x => x.userId === u.id)).sort((a, b) => (b.rendu ?? b.debut).localeCompare(a.rendu ?? a.debut))
  },
  async lecture(id: string) { return (await repo.lectures()).find(l => l.id === id) },
  /** Reprend la lecture en cours du cas, ou en ouvre une nouvelle. */
  async commencer(casId: string): Promise<Lecture> {
    const u = connecte()
    const enCours = (await repo.lectures()).find(l => l.casId === casId && l.userId === u.id && l.statut === 'en_cours')
    return enCours ?? ecrire<Lecture>('lectures', { id: uid(), casId, userId: u.id, statut: 'en_cours', comptes: {}, nrbc: 0, morpho: [], conclusion: '', debut: maintenant() })
  },
  async sauverLecture(l: Lecture) {
    const u = connecte()
    const actuelle = await un<Lecture>('lectures', l.id)
    if (l.userId !== u.id || !actuelle || actuelle.statut === 'rendu') return
    await ecrire('lectures', { ...l, statut: 'en_cours' })
  },
  async rendre(l: Lecture): Promise<Lecture> {
    const u = connecte()
    const actuelle = await un<Lecture>('lectures', l.id)
    const r = await un<Reference>('references', l.casId)
    if (l.userId !== u.id || !actuelle || actuelle.statut === 'rendu') throw new Error('Cette lecture a déjà été rendue.')
    if (!r) throw new Error("Ce cas n'a pas de corrigé.")
    const { id: _i, photos: _p, ...corrige } = r
    return ecrire<Lecture>('lectures', { ...l, statut: 'rendu', rendu: maintenant(), corrige })
  },
  async donnerAvis(id: string, verdict: Avis['verdict'], commentaire: string) {
    const u = admin()
    const l = await un<Lecture>('lectures', id)
    if (!l) throw new Error('Lecture introuvable.')
    return ecrire<Lecture>('lectures', { ...l, avis: { verdict, commentaire, par: `${u.prenom} ${u.nom}`, le: maintenant() }, avisLu: false })
  },
  async marquerLu(id: string) {
    const u = connecte()
    const l = await un<Lecture>('lectures', id)
    if (l && l.userId === u.id && l.avis && !l.avisLu) await ecrire('lectures', { ...l, avisLu: true })
  },

  // ----- Parcours et attestations -----
  async parcours(): Promise<Parcours[]> {
    const u = connecte()
    const l = await tous<Parcours>('parcours')
    return (u.role === 'admin' ? l : l.filter(p => concerne(p, u))).sort((a, b) => a.titre.localeCompare(b.titre, 'fr'))
  },
  async enregistrerParcours(p: Parcours) { admin(); await ecrire('parcours', p) },
  async supprimerParcours(id: string) {
    admin()
    if ((await tous<Attestation>('attestations')).some(a => a.parcoursId === id)) throw new Error('Des attestations ont été délivrées pour ce parcours : il ne peut plus être supprimé.')
    await retirer('parcours', id)
  },
  async attestations(): Promise<Attestation[]> {
    const u = connecte()
    const l = await tous<Attestation>('attestations')
    return u.role === 'admin' ? l : l.filter(a => a.userId === u.id)
  },
  async delivrer(parcoursId: string, userId: string) {
    const u = admin()
    return ecrire<Attestation>('attestations', { id: `${parcoursId}${userId}`, parcoursId, userId, le: maintenant(), par: `${u.prenom} ${u.nom}` })
  },
  async retirerAttestation(id: string) { admin(); await retirer('attestations', id) },

  // ----- Atlas et réglages -----
  async fiches() { connecte(); return tous<Fiche>('fiches') },
  async enregistrerFiche(f: Fiche) { admin(); await ecrire('fiches', f) },
  async supprimerFiche(id: string) { admin(); await retirer('fiches', id) },
  async normes(): Promise<Normes> { return (await un<{ id: string; valeurs: Normes }>('meta', 'normes'))?.valeurs ?? NORMES_DEFAUT },
  async enregistrerNormes(valeurs: Normes) { admin(); await ecrire('meta', { id: 'normes', valeurs }) },

  // ----- Sauvegarde de la démo (sans les mots de passe) -----
  async exporter() {
    admin()
    const o: Record<string, unknown> = { format: 'hematologie-formation', version: 1, le: maintenant() }
    for (const c of COLLECTIONS) if (c !== 'secrets') o[c] = await tous(c)
    return JSON.stringify(o)
  },
  /** Ajoute ou met à jour les cas, corrigés, parcours et fiches d'une sauvegarde. */
  async importer(texte: string) {
    admin()
    const o = JSON.parse(texte)
    if (o?.format !== 'hematologie-formation') throw new Error("Ce fichier n'est pas une sauvegarde du site.")
    let n = 0
    for (const c of ['references', 'cas', 'parcours', 'fiches'] as Collection[])
      for (const v of o[c] ?? []) if (typeof v?.id === 'string') { await ecrire(c, v); if (c === 'cas') n++ }
    return n
  },
  async reinitialiser() { admin(); await vider(); session.poser(null); location.hash = ''; location.reload() },
}

export const concerne = (p: Parcours, u: User) => u.role === 'forme' && (p.userIds.includes(u.id) || (!!u.groupe && p.groupes.includes(u.groupe)))
