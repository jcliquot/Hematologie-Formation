import { useCallback, useEffect, useRef, useState } from 'react'
import { repo, uid } from '../data/repo'
import type { Cas, Lecture, Normes, User } from '../domain/types'
import { CELLULES, totalFormule } from '../domain/cellules'
import { MORPHO, nomMorpho } from '../domain/morphologie'
import { Compteur, type Comptage } from '../components/Compteur'
import { ChoixMorpho } from '../components/Correction'
import { Dossier } from '../components/Dossier'
import { Attente, date, Galerie, nb, Statut, useDonnees, useOutils } from '../components/ui'
import { aller } from '../router'
import { libelleEcarts, resultatDe } from '../domain/correction'

export function PageCas({ id, user }: { id: string; user: User }) {
  const estAdmin = user.role === 'admin'
  const [ouverte, setOuverte] = useState<Lecture | null>(null)
  const { v, erreur, recharger } = useDonnees(async () => {
    const cas = await repo.cas(id)
    if (!cas) throw new Error("Ce cas n'existe pas ou n'est plus disponible.")
    const lectures = (await repo.lectures()).filter(l => l.casId === id)
    if (!estAdmin) setOuverte(lectures.find(l => l.statut === 'en_cours') ?? null)
    return { cas, normes: await repo.normes(), lectures, ref: estAdmin ? await repo.reference(id) : undefined, users: estAdmin ? await repo.users() : [] }
  }, [id])
  const { essayer, confirmer } = useOutils()
  if (!v) return <Attente erreur={erreur} />
  const { cas, normes, ref } = v
  const faites = v.lectures.filter(l => l.statut === 'rendu')
  const tete = <><p className="fil"><a href="#cas">Tous les cas</a></p><div className="titre"><div><h1>{cas.titre}</h1><p className="lame"><i />Lame {cas.lame}<small> · {cas.niveau} · {cas.cible} cellules à compter</small></p></div>
    {estAdmin ? <div className="actions">
      <a className="bouton" href={`#cas-${id}-modifier`}>Modifier</a>
      <button className="second" onClick={() => essayer(async () => {
        const n = uid()
        await repo.enregistrerCas({ ...cas, id: n, lame: `${cas.lame} copie ${n.slice(0, 3)}`, titre: cas.titre + ' (copie)', statut: 'brouillon', creeLe: new Date().toISOString() }, { ...ref!, id: n })
        aller(`cas-${n}-modifier`)
      }, 'Cas dupliqué en brouillon. Indiquez le numéro de la nouvelle lame.')}>Dupliquer</button>
      <button className="second" onClick={() => essayer(async () => { await repo.enregistrerCas({ ...cas, statut: cas.statut === 'archive' ? 'brouillon' : 'archive' }, ref!); recharger() }, cas.statut === 'archive' ? 'Cas remis en brouillon.' : 'Cas archivé.')}>{cas.statut === 'archive' ? 'Désarchiver' : 'Archiver'}</button>
      <button className="discret" onClick={async () => { if (await confirmer({ titre: 'Supprimer ce cas ?', texte: `« ${cas.titre} », son corrigé et ses images seront définitivement effacés.`, ok: 'Supprimer le cas' }) && await essayer(() => repo.supprimerCas(id), 'Cas supprimé.')) aller('cas') }}>Supprimer</button>
    </div> : !ouverte && cas.statut === 'publie' && <button onClick={() => essayer(async () => setOuverte(await repo.commencer(id)))}>{faites.length ? 'Relire la lame' : 'Commencer la lecture'}</button>}</div></>

  if (ouverte) return <>{tete}<Lire key={ouverte.id} cas={cas} normes={normes} depart={ouverte} user={user} /></>
  return (
    <>{tete}
      {!!faites.length && <section><h2>{estAdmin ? 'Lectures rendues' : 'Mes lectures de cette lame'}</h2><ul className="liste">{faites.map(l => { const u = v.users.find(x => x.id === l.userId); return <li key={l.id}><a href={`#lecture-${l.id}`}><span><b>{u ? `${u.prenom} ${u.nom}` : date(l.rendu)}</b><small>{u && date(l.rendu) + ' · '}{libelleEcarts(resultatDe(l)!.nbEcarts)}</small></span><Statut l={l} /></a></li> })}</ul></section>}
      <Dossier cas={cas} normes={normes} />
      {ref && <section className="corrige"><h2>Corrigé, invisible pour les apprenants avant leur rendu</h2>
        <h3>{ref.diagnostic || 'Diagnostic non renseigné'}</h3>
        <p>{CELLULES.filter(c => ref.formule[c.id]).map(c => `${c.nom} ${nb(ref.formule[c.id]!)} %`).join(', ') || 'Formule non renseignée'}{ref.nrbc ? `. Érythroblastes ${nb(ref.nrbc)} pour 100 leucocytes` : ''}.</p>
        {!!ref.morpho.length && <ul className="puces">{ref.morpho.map(m => <li key={m}>{nomMorpho(m)}</li>)}</ul>}
        <p><b>{ref.biologiste ? 'À montrer au biologiste.' : 'Pas nécessaire de montrer au biologiste.'}</b></p>
        <p className="texte">{ref.conclusion}</p>{ref.pointsCles && <p className="texte"><b>À retenir.</b> {ref.pointsCles}</p>}<Galerie images={ref.photos} /></section>}
    </>
  )
}

const ETAPES = ['Dossier', 'Comptage', 'Morphologie', 'Conclusion'] as const
function Lire({ cas, normes, depart, user }: { cas: Cas; normes: Normes; depart: Lecture; user: User }) {
  const [l, setL] = useState(depart)
  const [etape, setEtape] = useState(totalFormule(depart.comptes) ? 1 : 0)
  const [envoi, setEnvoi] = useState(false)
  const { confirmer, essayer } = useOutils()
  const cour = useRef(l)
  const change = l !== depart
  useEffect(() => {
    cour.current = l
    if (!change) return
    const t = setTimeout(() => void repo.sauverLecture(l), 300)
    return () => clearTimeout(t)
  }, [l, change])
  useEffect(() => () => { if (cour.current !== depart) void repo.sauverLecture(cour.current) }, [depart])
  const compter = useCallback((c: Comptage) => setL(x => ({ ...x, ...c })), [])
  const total = totalFormule(l.comptes)
  const rendre = async () => {
    const manque = [total < cas.cible && `vous avez compté ${total} cellules sur ${cas.cible}`, !l.conclusion.trim() && 'la conclusion est vide'].filter(Boolean).join(' et ')
    if (!(await confirmer({ titre: 'Rendre cette lecture ?', texte: (manque ? `Attention : ${manque}. ` : '') + `Votre décision : lame ${l.biologiste ? 'à montrer' : 'non montrée'} au biologiste. ` + 'Vous ne pourrez plus la modifier, et le corrigé s’affichera.', ok: 'Rendre la lecture' }))) return
    setEnvoi(true)
    if (await essayer(() => repo.rendre(l), 'Lecture rendue.')) aller(`lecture-${l.id}`)
    setEnvoi(false)
  }
  const faits = [true, total >= cas.cible, l.morpho.length > 0, !!l.conclusion.trim()]
  return (
    <>
      <div className="onglets" role="tablist" aria-label="Étapes de la lecture">{ETAPES.map((e, i) => <button key={e} type="button" role="tab" id={`onglet-${i}`} aria-controls="etape" aria-selected={i === etape} onClick={() => setEtape(i)}>{e}{i === 1 && total > 0 && <small> {total}/{cas.cible}</small>}{i > 0 && faits[i] && ' ✓'}</button>)}</div>
      <div role="tabpanel" id="etape" aria-labelledby={`onglet-${etape}`}>
        {etape === 0 && <Dossier cas={cas} normes={normes} />}
        {etape === 1 && <Compteur valeur={{ comptes: l.comptes, nrbc: l.nrbc }} set={compter} cible={cas.cible} gb={cas.nfs.gb} xn={cas.nfs} perso={user.touches} />}
        {etape === 2 && <><p>Cochez uniquement ce que vous voyez sur la lame. Si tout est normal, ne cochez rien.</p><ChoixMorpho groupes={MORPHO} valeur={l.morpho} set={morpho => setL(x => ({ ...x, morpho }))} /></>}
        {etape === 3 && <label className="champ-f"><span>Conclusion cytologique</span><textarea id="conclusion" rows={7} value={l.conclusion} onChange={e => { const conclusion = e.target.value; setL(x => ({ ...x, conclusion })) }} placeholder="Description, hypothèse, examens à proposer, appel du clinicien si nécessaire" /><small>Le brouillon est enregistré automatiquement.</small></label>}
        {etape === 3 && <label className="case bio"><input id="biologiste" type="checkbox" checked={!!l.biologiste} onChange={e => { const biologiste = e.target.checked; setL(x => ({ ...x, biologiste })) }} /><span><b>À montrer au biologiste</b><small>Cochez si vous montreriez cette lame avant de rendre le résultat.</small></span></label>}
      </div>
      <div className="actions pied">{etape > 0 && <button className="second" onClick={() => setEtape(etape - 1)}>{ETAPES[etape - 1]}</button>}{etape < 3 ? <button onClick={() => setEtape(etape + 1)}>Continuer : {ETAPES[etape + 1].toLowerCase()}</button> : <button onClick={rendre} disabled={envoi || !total}>Rendre la lecture</button>}{etape === 3 && !total && <span className="doux">Comptez au moins une cellule avant de rendre.</span>}</div>
    </>
  )
}
