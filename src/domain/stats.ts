import { reussie, resultatDe } from './correction'
import type { Lecture, Parcours } from './types'

export const moyenne = (l: Lecture[]) => { const s = l.map(resultatDe).filter(r => !!r); return s.length ? Math.round(s.reduce((t, r) => t + r.score, 0) / s.length) : undefined }
export const rendues = (l: Lecture[]) => l.filter(x => x.statut === 'rendu')
/** Cas du parcours réussis par un formé. */
export const acquis = (p: Parcours, lectures: Lecture[], userId: string) => p.casIds.filter(c => lectures.some(l => l.userId === userId && l.casId === c && reussie(l, p.seuil)))
/** Part des lectures présentant un écart, par cellule. */
export function ecartsParCellule(l: Lecture[]) {
  const m = new Map<string, { id: string; nom: string; ecarts: number; total: number }>()
  for (const r of rendues(l).map(resultatDe)) for (const x of r?.lignes ?? []) {
    const e = m.get(x.id) ?? { id: x.id, nom: x.nom, ecarts: 0, total: 0 }
    e.total++; if (!x.ok) e.ecarts++
    m.set(x.id, e)
  }
  return [...m.values()].filter(e => e.ecarts).sort((a, b) => b.ecarts / b.total - a.ecarts / a.total || b.ecarts - a.ecarts)
}
