import { repo } from '../data/repo'
import type { User } from '../domain/types'
import { libelleEcarts, resultatDe, validee } from '../domain/correction'
import { acquis, ecartsParCellule, rendues } from '../domain/stats'
import { Cellule } from '../components/Cellule'
import { Attente, Barre, date, Exporter, Statut, useDonnees } from '../components/ui'
import { exportCsv } from './Formes'

export function Ecarts({ lectures }: { lectures: Parameters<typeof ecartsParCellule>[0] }) {
  const e = ecartsParCellule(lectures).slice(0, 6)
  if (!e.length) return <p className="doux">Aucun écart pour l'instant.</p>
  return <ul className="ecarts">{e.map(x => <li key={x.id}><Cellule t={x.id} taille={32} /><span>{x.nom}</span><Barre v={x.ecarts} max={x.total} nom={x.nom} /><small>{x.ecarts} écart{x.ecarts > 1 ? 's' : ''} sur {x.total} lecture{x.total > 1 ? 's' : ''}</small></li>)}</ul>
}

export function AccueilAdmin() {
  const { v, erreur } = useDonnees(async () => ({ users: await repo.users(), cas: await repo.casListe(), lectures: await repo.lectures() }), [])
  if (!v) return <Attente erreur={erreur} />
  const formes = v.users.filter(u => u.role === 'forme' && u.actif)
  const actifs = new Set(formes.map(u => u.id))
  const faites = rendues(v.lectures).filter(l => actifs.has(l.userId))
  const aRelire = faites.filter(l => !l.avis).reverse()
  const publies = v.cas.filter(c => c.statut === 'publie')
  const nom = (id: string) => { const u = v.users.find(x => x.id === id); return u ? `${u.prenom} ${u.nom}` : 'Compte supprimé' }
  const cas = (id: string) => v.cas.find(c => c.id === id)
  const recent = faites.filter(l => Date.now() - +new Date(l.rendu!) < 30 * 864e5).length
  return (
    <>
      <div className="titre"><h1>{aRelire.length ? `${aRelire.length} lecture${aRelire.length > 1 ? 's attendent' : ' attend'} votre avis` : 'Toutes les lectures sont relues'}</h1><a className="bouton" href="#cas-nouveau">Créer un cas</a></div>
      <dl className="chiffres">
        <div><dt>Apprenants actifs</dt><dd>{formes.length}</dd></div><div><dt>Cas publiés</dt><dd>{publies.length}</dd></div>
        <div><dt>Lectures sur 30 jours</dt><dd>{recent}</dd></div><div><dt>Lectures validées</dt><dd>{faites.filter(validee).length}<small> / {faites.length}</small></dd></div>
      </dl>
      <div className="deux">
        <section><h2>À relire</h2>
          {aRelire.length ? <ul className="liste">{aRelire.map(l => { const r = resultatDe(l)!; return (
            <li key={l.id}><a href={`#lecture-${l.id}`}><span><b>{nom(l.userId)}</b><small>{cas(l.casId)?.lame} · {cas(l.casId)?.titre}</small></span><span className="fin"><b>{libelleEcarts(r.nbEcarts)}</b>{r.critiques.length ? <span className="etat mauvais">✕ Erreur critique</span> : <small>{date(l.rendu)}</small>}</span></a></li>) })}</ul>
            : <p className="doux">Les prochaines lectures rendues apparaîtront ici.</p>}
        </section>
        <section><h2>Cellules les plus mal reconnues</h2><Ecarts lectures={faites} /></section>
      </div>
      <section><div className="titre"><h2>Progression des apprenants</h2><Exporter nom="resultats-formation.csv" libelle="Exporter les résultats (CSV)" contenu={() => exportCsv(v.users, v.cas, v.lectures)} /></div>
        <table className="tableau"><thead><tr><th>Apprenant</th><th>Groupe</th><th>Cas validés</th><th>À relire</th><th>Erreurs critiques</th><th>Dernière lecture</th></tr></thead><tbody>
          {formes.map(u => {
            const l = faites.filter(x => x.userId === u.id)
            const ok = publies.filter(c => l.some(x => x.casId === c.id && validee(x))).length
            return <tr key={u.id}><td data-l="Apprenant"><a href={`#formes-${u.id}`}>{u.prenom} {u.nom}</a></td><td data-l="Groupe">{u.groupe || '–'}</td>
              <td data-l="Cas validés"><div className="avance"><Barre v={ok} max={publies.length} nom="Cas validés" />{ok}/{publies.length}</div></td>
              <td data-l="À relire">{l.filter(x => !x.avis).length}</td><td data-l="Erreurs critiques">{l.filter(x => resultatDe(x)?.critiques.length).length}</td><td data-l="Dernière lecture">{l[0] ? date(l[0].rendu) : 'Aucune'}</td></tr>
          })}</tbody></table>
        {!formes.length && <p className="doux">Aucun apprenant. <a href="#formes">Créer un premier compte</a></p>}
      </section>
    </>
  )
}

export function AccueilForme({ user }: { user: User }) {
  const { v, erreur } = useDonnees(async () => ({ cas: await repo.casListe(), lectures: await repo.lectures(), parcours: await repo.parcours() }), [user.id])
  if (!v) return <Attente erreur={erreur} />
  const faites = rendues(v.lectures)
  const reprises = v.lectures.filter(l => l.statut === 'en_cours' && v.cas.some(c => c.id === l.casId))
  const cas = (id: string) => v.cas.find(c => c.id === id)
  const retours = faites.filter(l => l.avis && !l.avisLu)
  const restants = v.cas.filter(c => !v.lectures.some(l => l.casId === c.id))
  const reprise = reprises[0]
  const suivant = restants[0]
  return (
    <>
      <section className="reprise">
        <div><h1>Bonjour {user.prenom}</h1>
          {reprise ? <><p>Votre lecture de la lame <b>{cas(reprise.casId)!.lame}</b> est en cours : {cas(reprise.casId)!.titre.toLowerCase()}.</p><a className="bouton" href={`#cas-${reprise.casId}`}>Reprendre la lecture</a></>
            : suivant ? <><p>Prochaine lame à sortir : <b>{suivant.lame}</b>. {suivant.titre}.</p><a className="bouton" href={`#cas-${suivant.id}`}>Ouvrir le cas</a></>
              : <p>Vous avez ouvert tous les cas disponibles. Vous pouvez reprendre ceux à revoir depuis la liste.</p>}
        </div>
        <Cellule t="mono" taille={170} />
      </section>
      <dl className="chiffres"><div><dt>Lectures rendues</dt><dd>{faites.length}</dd></div><div><dt>Cas validés</dt><dd>{v.cas.filter(c => faites.some(l => l.casId === c.id && validee(l))).length}<small> / {v.cas.length}</small></dd></div><div><dt>En attente d'avis</dt><dd>{faites.filter(l => !l.avis).length}</dd></div></dl>
      {!!retours.length && <section className="retours"><h2>Nouveaux avis sur vos lectures</h2><ul className="liste">{retours.map(l => <li key={l.id}><a href={`#lecture-${l.id}`}><span><b>{cas(l.casId)?.titre ?? 'Cas archivé'}</b><small>{l.avis!.commentaire || 'Sans commentaire'}</small></span><Statut l={l} /></a></li>)}</ul></section>}
      <div className="deux">
        <section><h2>Mes parcours</h2>{v.parcours.length ? <ul className="liste">{v.parcours.map(p => { const n = acquis(p, faites, user.id).length; return <li key={p.id}><a href="#parcours"><span><b>{p.titre}</b><small>{p.limite ? `À terminer avant le ${date(p.limite)}` : 'Sans date limite'}</small></span><span className="avance"><Barre v={n} max={p.casIds.length} nom={p.titre} />{n}/{p.casIds.length}</span></a></li> })}</ul> : <p className="doux">Aucun parcours ne vous est attribué.</p>}
          <h2>Dernières lectures</h2>{faites.length ? <ul className="liste">{faites.slice(0, 5).map(l => <li key={l.id}><a href={`#lecture-${l.id}`}><span><b>{cas(l.casId)?.titre ?? 'Cas archivé'}</b><small>{date(l.rendu)} · {libelleEcarts(resultatDe(l)!.nbEcarts)}</small></span><Statut l={l} /></a></li>)}</ul> : <p className="doux">Vos résultats apparaîtront ici.</p>}</section>
        <section><h2>Cellules à retravailler</h2><Ecarts lectures={faites} /><p><a href="#atlas">Revoir les critères dans l'atlas</a></p></section>
      </div>
    </>
  )
}
