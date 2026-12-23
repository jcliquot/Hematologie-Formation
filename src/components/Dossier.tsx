import type { Cas, Normes } from '../domain/types'
import { PARAMS } from '../domain/xn'
import { Galerie, nb } from './ui'

export function Dossier({ cas, normes }: { cas: Cas; normes: Normes }) {
  const adulte = cas.ageUnite === 'ans' && cas.age >= 18
  const mesures = PARAMS.filter(([id]) => cas.nfs[id] !== undefined)
  return (
    <div className="dossier">
      <section>
        <h2>Renseignements cliniques</h2>
        <p><b>{cas.sexe === 'F' ? 'Femme' : 'Homme'}, {cas.age} {cas.ageUnite}.</b> {cas.contexte}</p>
        <h2>Alarmes de l'automate</h2>
        {cas.flags.length ? <ul className="puces">{cas.flags.map(f => <li key={f}>{f}</li>)}</ul> : <p className="doux">Aucune alarme.</p>}
        {!!cas.graphs.length && <><h2>Graphiques XN</h2><Galerie images={cas.graphs} /></>}
      </section>
      <section>
        <h2>Numération</h2>
        {mesures.length ? <table className="nfs"><thead><tr><th>Paramètre</th><th>Valeur</th><th>{adulte ? 'Usuelles' : ''}</th></tr></thead><tbody>
          {mesures.map(([id, nom, unite]) => {
            const v = cas.nfs[id]!, n = adulte ? normes[id]?.[cas.sexe] : undefined
            const e = n ? (v < n[0] ? 'bas' : v > n[1] ? 'haut' : '') : ''
            return <tr key={id}><td>{nom}</td><td className={e}>{e === 'bas' ? '↓ ' : e === 'haut' ? '↑ ' : ''}{nb(v, 2)} <small>{unite}</small></td><td className="doux">{n ? `${nb(n[0])} – ${nb(n[1])}` : ''}</td></tr>
          })}
        </tbody></table> : <p className="doux">Numération non renseignée.</p>}
        {!adulte && !!mesures.length && <p className="doux">Les valeurs usuelles affichées par le site sont celles de l'adulte : elles sont masquées ici.</p>}
      </section>
    </div>
  )
}
