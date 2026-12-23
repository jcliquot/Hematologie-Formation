import { useState } from 'react'
import { repo, uid } from '../data/repo'
import { PROFILS, type Cas, type Lecture, type User } from '../domain/types'
import { libelleEcarts, resultatDe, validee } from '../domain/correction'
import { nomMorpho } from '../domain/morphologie'
import { rendues } from '../domain/stats'
import { Attente, Champ2, date, Dialogue, Exporter, Statut, useDonnees, useOutils } from '../components/ui'
import { Ecarts } from './Accueil'

export function exportCsv(users: User[], cas: Cas[], lectures: Lecture[]) {
  // Neutralise les formules de tableur et protège les séparateurs.
  const cel = (v: unknown) => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"` }
  const lignes = rendues(lectures).map(l => {
    const u = users.find(x => x.id === l.userId), c = cas.find(x => x.id === l.casId), r = resultatDe(l)!
    return [u?.nom, u?.prenom, u?.profil, u?.groupe, c?.lame, c?.titre, date(l.rendu), r.n, r.lignes.filter(x => !x.ok).map(x => x.nom).join(', '), r.manquees.map(nomMorpho).join(', '), r.enTrop.map(nomMorpho).join(', '), l.biologiste ? 'oui' : 'non', r.biologiste ? (r.biologiste.attendu ? 'oui' : 'non') : '', r.critiques.map(x => `${x.nom} (${x.sens})`).join(', '), l.avis ? (validee(l) ? 'Validé' : 'À refaire') : 'En attente', l.avis?.commentaire]
  })
  const tete = ['Nom', 'Prénom', 'Profil', 'Groupe', 'Lame', 'Cas', 'Date', 'Cellules', 'Écarts de formule', 'Anomalies manquées', 'Anomalies à tort', 'Montrée au biologiste', 'À montrer (attendu)', 'Erreurs critiques', 'Avis', 'Commentaire']
  return '\uFEFF' + [tete, ...lignes].map(l => l.map(cel).join(';')).join('\r\n')
}

const genererMdp = () => { const a = 'abcdefghjkmnpqrstuvwxyz23456789'; return Array.from(crypto.getRandomValues(new Uint32Array(10)), n => a[n % a.length]).join('') }
function EditeurUser({ depart, nouveau, groupes, fermer }: { depart: User; nouveau: boolean; groupes: string[]; fermer: (maj: boolean) => void }) {
  const [u, setU] = useState(depart)
  const [mdp, setMdp] = useState(nouveau ? genererMdp : '')
  const { essayer } = useOutils()
  const maj = (p: Partial<User>) => setU({ ...u, ...p })
  return <Dialogue titre={nouveau ? 'Nouveau compte' : `${depart.prenom} ${depart.nom}`} fermer={() => fermer(false)}>
    <form onSubmit={async e => { e.preventDefault(); if (await essayer(() => repo.enregistrerUser(u, mdp || undefined), 'Compte enregistré.')) fermer(true) }}>
      <div className="grille"><Champ2 label="Prénom"><input id="u-prenom" required value={u.prenom} onChange={e => maj({ prenom: e.target.value })} /></Champ2><Champ2 label="Nom"><input id="u-nom" required value={u.nom} onChange={e => maj({ nom: e.target.value })} /></Champ2>
        <Champ2 label="Identifiant ou e-mail"><input id="u-email" required autoCapitalize="none" value={u.email} onChange={e => maj({ email: e.target.value })} /></Champ2>
        <Champ2 label="Rôle"><select id="u-role" value={u.role} onChange={e => maj({ role: e.target.value as User['role'] })}><option value="forme">Apprenant</option><option value="admin">Administrateur</option></select></Champ2>
        <Champ2 label="Profil"><select id="u-profil" value={u.profil} onChange={e => maj({ profil: e.target.value })}>{PROFILS.map(p => <option key={p}>{p}</option>)}</select></Champ2>
        <Champ2 label="Groupe"><input id="u-groupe" list="groupes" value={u.groupe} onChange={e => maj({ groupe: e.target.value.trimStart() })} /><datalist id="groupes">{groupes.map(g => <option key={g} value={g} />)}</datalist></Champ2></div>
      <Champ2 label={nouveau ? 'Mot de passe provisoire' : 'Nouveau mot de passe (laisser vide pour ne rien changer)'} aide="À transmettre à la personne, qui pourra le changer dans son compte"><input id="u-mdp" minLength={8} required={nouveau} autoComplete="off" value={mdp} onChange={e => setMdp(e.target.value)} /></Champ2>
      <label className="case"><input type="checkbox" checked={u.actif} onChange={e => maj({ actif: e.target.checked })} /><span>Compte actif</span></label>
      <div className="actions"><button>{nouveau ? 'Créer le compte' : 'Enregistrer'}</button>{!nouveau && <button type="button" className="second" onClick={() => setMdp(genererMdp())}>Générer un mot de passe</button>}</div>
    </form></Dialogue>
}

export function Formes() {
  const { v, erreur, recharger } = useDonnees(async () => ({ users: await repo.users(), lectures: await repo.lectures() }), [])
  const [edit, setEdit] = useState<{ u: User; nouveau: boolean } | null>(null)
  const [q, setQ] = useState('')
  if (!v) return <Attente erreur={erreur} />
  const groupes = [...new Set(v.users.map(u => u.groupe).filter(Boolean))]
  const l = v.users.filter(u => `${u.prenom} ${u.nom} ${u.groupe} ${u.profil}`.toLowerCase().includes(q.toLowerCase()))
  return <>
    <div className="titre"><h1>Apprenants et comptes</h1><button onClick={() => setEdit({ nouveau: true, u: { id: uid(), prenom: '', nom: '', email: '', role: 'forme', profil: PROFILS[0], groupe: '', actif: true, creeLe: new Date().toISOString() } })}>Créer un compte</button></div>
    <div className="filtres"><Champ2 label="Nom, groupe ou profil"><input id="q-formes" type="search" value={q} onChange={e => setQ(e.target.value)} /></Champ2></div>
    <table className="tableau"><thead><tr><th>Nom</th><th>Profil</th><th>Groupe</th><th>Lectures</th><th>État</th><th></th></tr></thead><tbody>{l.map(u => <tr key={u.id}>
      <td data-l="Nom">{u.role === 'forme' ? <a href={`#formes-${u.id}`}>{u.prenom} {u.nom}</a> : `${u.prenom} ${u.nom}`}</td><td data-l="Profil">{u.role === 'admin' ? 'Administrateur' : u.profil}</td><td data-l="Groupe">{u.groupe || '–'}</td><td data-l="Lectures">{rendues(v.lectures).filter(x => x.userId === u.id).length}</td>
      <td data-l="État"><span className={'etat ' + (u.actif ? 'bon' : '')}>{u.actif ? 'Actif' : 'Désactivé'}</span></td><td data-l=""><button className="discret" onClick={() => setEdit({ u, nouveau: false })} aria-label={`Modifier ${u.prenom} ${u.nom}`}>Modifier</button></td></tr>)}</tbody></table>
    {edit && <EditeurUser depart={edit.u} nouveau={edit.nouveau} groupes={groupes} fermer={m => { setEdit(null); if (m) recharger() }} />}
  </>
}

export function FicheForme({ id }: { id: string }) {
  const { v, erreur } = useDonnees(async () => {
    const users = await repo.users(), u = users.find(x => x.id === id)
    if (!u) throw new Error("Ce compte n'existe pas.")
    return { u, users, cas: await repo.casListe(), lectures: (await repo.lectures()).filter(l => l.userId === id) }
  }, [id])
  if (!v) return <Attente erreur={erreur} />
  const faites = rendues(v.lectures), chrono = faites.toReversed().slice(-20)
  const cas = (c: string) => v.cas.find(x => x.id === c)
  return <>
    <p className="fil"><a href="#formes">Tous les apprenants</a></p>
    <div className="titre"><div><h1>{v.u.prenom} {v.u.nom}</h1><p>{v.u.profil}{v.u.groupe && ` · ${v.u.groupe}`}</p></div>{!!faites.length && <Exporter nom={`resultats-${v.u.nom.toLowerCase()}.csv`} libelle="Exporter ses résultats (CSV)" contenu={() => exportCsv(v.users, v.cas, v.lectures)} />}</div>
    <dl className="chiffres"><div><dt>Lectures rendues</dt><dd>{faites.length}</dd></div><div><dt>Lectures validées</dt><dd>{faites.filter(validee).length}</dd></div><div><dt>Erreurs critiques</dt><dd>{faites.filter(l => resultatDe(l)?.critiques.length).length}</dd></div></dl>
    {faites.length ? <>
      <div className="deux"><section><h2>Nombre d'écarts par lecture</h2><ol className="colonnes">{chrono.map(l => { const s = resultatDe(l)!.nbEcarts; return <li key={l.id}><a href={`#lecture-${l.id}`} title={`${cas(l.casId)?.titre ?? 'Cas'}, ${date(l.rendu)}`}><b>{s}</b><i style={{ height: `${Math.max(2, Math.min(130, s * 12))}px` }} /><small>{cas(l.casId)?.lame ?? '–'}</small></a></li> })}</ol></section><section><h2>Cellules à retravailler</h2><Ecarts lectures={faites} /></section></div>
      <section><h2>Toutes les lectures</h2><ul className="liste">{faites.map(l => <li key={l.id}><a href={`#lecture-${l.id}`}><span><b>{cas(l.casId)?.titre}</b><small>{cas(l.casId)?.lame} · {date(l.rendu)} · {libelleEcarts(resultatDe(l)!.nbEcarts)}</small></span><Statut l={l} /></a></li>)}</ul></section></> : <p className="doux">Aucune lecture rendue pour le moment.</p>}
  </>
}
