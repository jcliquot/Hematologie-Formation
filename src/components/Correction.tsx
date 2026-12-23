import type { ReactNode } from 'react'
import { nomMorpho } from '../domain/morphologie'
import type { Resultat } from '../domain/correction'
import { Cellule } from './Cellule'
import { nb } from './ui'

/** Pour chaque cellule : zone acceptée, valeur de référence (trait) et lecture de l’apprenant (point). */
export function FormuleComparee({ r, qui = 'Votre lecture' }: { r: Resultat; qui?: string }) {
  const max = Math.min(100, Math.ceil((Math.max(...r.lignes.flatMap(l => [l.obs, l.ref, l.nrbc ? Math.min(l.hi, 100) : l.hi]), 10) + 1) / 10) * 10)
  const x = (v: number) => `${(Math.min(v, max) / max) * 100}%`
  return (
    <div className="comparee">
      <p className="legende"><span><i className="zone" />Zone acceptée (95 %)</span><span><i className="trait" />Référence</span><span><i className="point" />{qui}</span></p>
      <ul>
        {r.lignes.map(l => (
          <li key={l.id} className={l.ok ? '' : 'ecart'} tabIndex={0} aria-label={`${l.nom} : lu ${nb(l.obs)}, référence ${nb(l.ref)}, zone acceptée ${nb(l.lo)} à ${nb(l.hi)}, ${l.ok ? 'conforme' : 'écart'}`}>
            <Cellule t={l.id} taille={30} />
            <span className="nom">{l.nom}{l.nrbc && <small> /100 GB</small>}</span>
            <span className="piste"><i className="zone" style={{ left: x(l.lo), width: `calc(${x(l.hi)} - ${x(l.lo)})` }} /><i className="trait" style={{ left: x(l.ref) }} /><i className="point" style={{ left: x(l.obs) }} />
              <span className="bulle">Accepté : {nb(l.lo)} à {nb(l.hi)}{l.nrbc ? ' /100 GB' : ' %'}</span></span>
            <span className="val"><b>{nb(l.obs)}</b> <small>réf. {nb(l.ref)}</small></span>
            <span className={'etat ' + (l.ok ? 'bon' : 'mauvais')}>{l.ok ? '✓ Conforme' : '✕ Écart'}</span>
          </li>
        ))}
      </ul>
      <p className="axe" aria-hidden="true"><span>0</span><span>{max / 2}</span><span>{max} %</span></p>
    </div>
  )
}
export function MorphoComparee({ r }: { r: Resultat }) {
  const bloc = (titre: string, ids: string[], cl: string, s: string): ReactNode => !!ids.length && <div><h3>{titre}</h3><ul className={'puces ' + cl}>{ids.map(i => <li key={i}>{s} {nomMorpho(i)}</li>)}</ul></div>
  if (!r.trouvees.length && !r.manquees.length && !r.enTrop.length) return <p>Aucune anomalie à signaler, et aucune signalée.</p>
  return <div className="morpho-c">{bloc('Reconnues', r.trouvees, 'bon', '✓')}{bloc('Manquées', r.manquees, 'mauvais', '✕')}{bloc('Signalées à tort', r.enTrop, 'moyen', '!')}</div>
}
export function ChoixMorpho({ valeur, set, groupes }: { valeur: string[]; set: (v: string[]) => void; groupes: { groupe: string; items: [string, string][] }[] }) {
  return <div className="choix">{groupes.map(g => <fieldset key={g.groupe}><legend>{g.groupe}</legend>{g.items.map(([id, nom]) => (
    <label key={id} className="case"><input type="checkbox" checked={valeur.includes(id)} onChange={e => set(e.target.checked ? [...valeur, id] : valeur.filter(x => x !== id))} /><span>{nom}</span></label>))}</fieldset>)}</div>
}
