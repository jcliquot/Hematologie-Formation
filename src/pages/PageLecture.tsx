import { useState } from 'react'
import { repo } from '../data/repo'
import type { User } from '../domain/types'
import { libelleEcarts, resultatDe } from '../domain/correction'
import { FormuleComparee, MorphoComparee } from '../components/Correction'
import { Attente, date, duree, Galerie, Statut, useDonnees, useOutils } from '../components/ui'

export function PageLecture({ id, user }: { id: string; user: User }) {
  const estAdmin = user.role === 'admin'
  const { essayer } = useOutils()
  const [texte, setTexte] = useState<string | null>(null)
  const { v, erreur, recharger } = useDonnees(async () => {
    const l = await repo.lecture(id)
    if (!l || l.statut !== 'rendu') throw new Error("Cette lecture n'existe pas ou n'a pas encore été rendue.")
    if (!estAdmin) await repo.marquerLu(id)
    const auteur = estAdmin ? (await repo.users()).find(u => u.id === l.userId) : user
    const essais = (await repo.lectures()).filter(x => x.casId === l.casId && x.userId === l.userId && x.statut === 'rendu').reverse()
    return { l, auteur, cas: await repo.cas(l.casId), ref: await repo.reference(l.casId), n: essais.findIndex(x => x.id === id) + 1 }
  }, [id])
  if (!v) return <Attente erreur={erreur} />
  const { l, cas, ref, auteur } = v
  const r = resultatDe(l)!, c = l.corrige!
  const avis = (verdict: 'valide' | 'a_refaire') => essayer(async () => { await repo.donnerAvis(id, verdict, (texte ?? l.avis?.commentaire ?? '').trim()); recharger() }, 'Avis enregistré.')
  return (
    <>
      <p className="fil"><a href={`#cas-${l.casId}`}>{cas ? `Lame ${cas.lame} · ${cas.titre}` : 'Cas'}</a></p>
      <section className="bilan">
        <div><h1>{c.diagnostic || 'Correction'}</h1><p>{estAdmin && auteur && <><a href={`#formes-${auteur.id}`}>{auteur.prenom} {auteur.nom}</a> · </>}{date(l.rendu)}{duree(l) && ` · ${duree(l)}`} · {r.n} cellules{v.n > 1 && ` · relecture n° ${v.n - 1}, corrigé déjà vu`}</p>
          <p><Statut l={l} /> <small>Formule : {libelleEcarts(r.lignes.filter(x => !x.ok).length)} · morphologie : {libelleEcarts(r.manquees.length + r.enTrop.length)}{r.biologiste && ` · biologiste : ${r.biologiste.ok ? 'conforme' : 'écart'}`}</small></p></div>
      </section>
      {!!r.critiques.length && <p className="alerte" role="alert"><b>Erreur critique.</b> {r.critiques.map(x => x.sens === 'manquée' ? `${x.nom} présents sur la lame et non comptés` : `${x.nom} comptés alors que la référence n'en contient pas`).join('. ')}. À reprendre avec le responsable de formation.</p>}
      {l.avis && <section className="avis"><h2>Avis de {l.avis.par}, {date(l.avis.le)}</h2><p className="texte">{l.avis.commentaire || 'Aucun commentaire.'}</p></section>}
      <section><h2>Formule leucocytaire</h2><FormuleComparee r={r} qui={estAdmin ? 'Lecture de l’apprenant' : 'Votre lecture'} /></section>
      <section><h2>Morphologie</h2><MorphoComparee r={r} /></section>
      {r.biologiste && <section><h2>À montrer au biologiste</h2><p className="decision"><span className={'etat ' + (r.biologiste.ok ? 'bon' : 'mauvais')}>{r.biologiste.ok ? '✓ Conforme' : '✕ Écart'}</span>
        {estAdmin ? 'Décision de l’apprenant' : 'Votre décision'} : {r.biologiste.coche ? 'à montrer' : 'ne pas montrer'}. Attendu : {r.biologiste.attendu ? 'à montrer' : 'pas nécessaire'}.</p></section>}
      <section className="deux"><div><h2>{estAdmin ? 'Conclusion de l’apprenant' : 'Votre conclusion'}</h2><p className="texte">{l.conclusion || 'Non renseignée.'}</p></div><div><h2>Conclusion de référence</h2><p className="texte">{c.conclusion}</p></div></section>
      {c.pointsCles && <section className="retenir"><h2>À retenir</h2><p className="texte">{c.pointsCles}</p></section>}
      {!!ref?.photos.length && <section><h2>Photos de la lame</h2><Galerie images={ref.photos} /></section>}
      {estAdmin ? <section className="relecture"><h2>{l.avis ? 'Modifier votre avis' : 'Votre avis'}</h2>
        <label className="champ-f"><span>Commentaire pour l’apprenant</span><textarea id="avis" rows={4} value={texte ?? l.avis?.commentaire ?? ''} onChange={e => setTexte(e.target.value)} /></label>
        <div className="actions"><button onClick={() => avis('valide')}>Valider la lecture</button><button className="second" onClick={() => avis('a_refaire')}>Demander de refaire</button><small>Votre avis seul décide si le cas est validé.</small></div></section>
        : cas?.statut === 'publie' && <div className="actions"><a className="bouton second" href={`#cas-${l.casId}`}>Revenir au cas pour relire la lame</a></div>}
    </>
  )
}
