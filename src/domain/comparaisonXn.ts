import { totalFormule, type CelId } from './cellules'
import type { Formule, Nfs } from './types'
import type { ParamId } from './xn'

/** Sur l'XN, NEUT inclut les granulocytes immatures (IG) : on regroupe donc les cellules comptées de la même façon. */
const LIGNES: { p: ParamId; nom: string; detail: string; cellules: CelId[] }[] = [
  { p: 'neut', nom: 'NEUT', detail: 'neutrophiles et granulocytes immatures', cellules: ['pnn', 'meta', 'myelo', 'promyelo'] },
  { p: 'lymph', nom: 'LYMPH', detail: 'lymphocytes, réactionnels et anormaux compris', cellules: ['lympho', 'lymphoR', 'lymphoA'] },
  { p: 'monoA', nom: 'MONO', detail: 'monocytes', cellules: ['mono'] },
  { p: 'eoA', nom: 'EO', detail: 'éosinophiles', cellules: ['eo'] },
  { p: 'basoA', nom: 'BASO', detail: 'basophiles', cellules: ['baso'] },
  { p: 'ig', nom: 'IG', detail: 'métamyélocytes, myélocytes et promyélocytes', cellules: ['meta', 'myelo', 'promyelo'] },
]
const SANS_EQUIVALENT: CelId[] = ['blaste', 'plasmo', 'autre']

export function comparerXn(comptes: Formule, nrbc: number, nfs: Nfs) {
  const n = totalFormule(comptes)
  const pct = (ids: CelId[]) => (n ? (ids.reduce((s, id) => s + (comptes[id] ?? 0), 0) / n) * 100 : 0)
  const lignes = LIGNES.filter(l => nfs[l.p] !== undefined).map(l => ({ nom: l.nom, detail: l.detail, unite: '%', lu: pct(l.cellules), xn: nfs[l.p]! }))
  if (nfs.nrbcA !== undefined) lignes.push({ nom: 'NRBC', detail: 'érythroblastes', unite: '/100 GB', lu: n ? (nrbc / n) * 100 : 0, xn: nfs.nrbcA })
  return { lignes, formuleXn: LIGNES.slice(0, 5).some(l => nfs[l.p] !== undefined), sansEquivalent: SANS_EQUIVALENT.filter(id => comptes[id]) }
}
