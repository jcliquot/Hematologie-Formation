import { CELLULES, nomCellule, totalFormule } from './cellules'
import type { Corrige, Lecture } from './types'

// ---------- Intervalles de confiance ----------
function lnGamma(x: number): number {
  const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5]
  let y = x
  const t = x + 5.5 - (x + 0.5) * Math.log(x + 5.5)
  let s = 1.000000000190015
  for (const k of c) s += k / ++y
  return -t + Math.log((2.5066282746310005 * s) / x)
}
/** Fonction bêta incomplète régularisée (fraction continue de Lentz). */
function betaInc(x: number, a: number, b: number): number {
  if (x <= 0) return 0
  if (x >= 1) return 1
  if (x > (a + 1) / (a + b + 2)) return 1 - betaInc(1 - x, b, a)
  const front = Math.exp(lnGamma(a + b) - lnGamma(a) - lnGamma(b) + a * Math.log(x) + b * Math.log(1 - x)) / a
  let c = 1
  let d = 1 / (1 - ((a + b) * x) / (a + 1))
  let h = d
  for (let m = 1; m < 300; m++) {
    const even = (m * (b - m) * x) / ((a + 2 * m - 1) * (a + 2 * m))
    d = 1 / (1 + even * d); c = 1 + even / c; h *= d * c
    const odd = (-(a + m) * (a + b + m) * x) / ((a + 2 * m) * (a + 2 * m + 1))
    d = 1 / (1 + odd * d); c = 1 + odd / c
    h *= d * c
    if (Math.abs(d * c - 1) < 1e-12) break
  }
  return front * h
}
function betaQuantile(p: number, a: number, b: number): number {
  let lo = 0, hi = 1
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (betaInc(m, a, b) < p) lo = m; else hi = m }
  return (lo + hi) / 2
}
/**
 * Limites à 95 % d'un pourcentage pour n cellules comptées (Clopper-Pearson),
 * soit le principe des tables de Rümke utilisées pour la formule leucocytaire.
 */
export function tolerance(pct: number, n: number): [number, number] {
  if (n <= 0) return [0, 100]
  const x = (pct / 100) * n
  const lo = x <= 0 ? 0 : betaQuantile(0.025, x, n - x + 1)
  const hi = x >= n ? 1 : betaQuantile(0.975, x + 1, n - x)
  return [lo * 100, hi * 100]
}
/** Érythroblastes : comptage hors formule, limites de Poisson (approximation de Byar). */
export function toleranceNrbc(pour100: number, n: number): [number, number] {
  if (n <= 0) return [0, Infinity]
  const x = (pour100 / 100) * n
  const u = x + 1
  const lo = x <= 0 ? 0 : Math.max(0, x * (1 - 1 / (9 * x) - 1.96 / (3 * Math.sqrt(x))) ** 3)
  const hi = u * (1 - 1 / (9 * u) + 1.96 / (3 * Math.sqrt(u))) ** 3
  return [(lo / n) * 100, (hi / n) * 100]
}

// ---------- Correction ----------
export interface Ligne { id: string; nom: string; ref: number; obs: number; lo: number; hi: number; ok: boolean; nrbc?: boolean }
export interface Resultat {
  n: number
  lignes: Ligne[]
  trouvees: string[]
  manquees: string[]
  enTrop: string[]
  /** Absent si le corrigé ne se prononce pas. */
  biologiste?: { attendu: boolean; coche: boolean; ok: boolean }
  /** Écarts de formule, décision « à montrer au biologiste », anomalies manquées et anomalies signalées à tort. Indicatif : ce n'est pas une note. */
  nbEcarts: number
  /** Cellules critiques manquées ou signalées à tort. */
  critiques: { id: string; nom: string; sens: 'manquée' | 'à tort' }[]
}

export function corriger(l: Pick<Lecture, 'comptes' | 'nrbc' | 'morpho' | 'biologiste'>, ref: Pick<Corrige, 'formule' | 'nrbc' | 'morpho' | 'biologiste'>): Resultat {
  const n = totalFormule(l.comptes)
  const lignes: Ligne[] = []
  const critiques: Resultat['critiques'] = []
  for (const c of CELLULES) {
    const r = ref.formule[c.id] ?? 0
    const k = l.comptes[c.id] ?? 0
    if (!r && !k) continue
    const obs = n ? (k / n) * 100 : 0
    const [lo, hi] = tolerance(r, n)
    if (c.critique && r > 0 && !k) critiques.push({ id: c.id, nom: c.nom, sens: 'manquée' })
    const aTort = !!c.critique && !r && k > 0
    if (aTort) critiques.push({ id: c.id, nom: c.nom, sens: 'à tort' })
    lignes.push({ id: c.id, nom: c.nom, ref: r, obs, lo, hi, ok: n > 0 && !aTort && obs >= lo - 1e-9 && obs <= hi + 1e-9 })
  }
  if (ref.nrbc || l.nrbc) {
    const obs = n ? (l.nrbc / n) * 100 : 0
    const [lo, hi] = toleranceNrbc(ref.nrbc, n)
    lignes.push({ id: 'ebl', nom: nomCellule('ebl'), ref: ref.nrbc, obs, lo, hi, ok: n > 0 && obs >= lo && obs <= hi, nrbc: true })
  }
  const trouvees = ref.morpho.filter(m => l.morpho.includes(m))
  const manquees = ref.morpho.filter(m => !l.morpho.includes(m))
  const enTrop = l.morpho.filter(m => !ref.morpho.includes(m))
  const coche = !!l.biologiste
  const biologiste = ref.biologiste === undefined ? undefined : { attendu: ref.biologiste, coche, ok: ref.biologiste === coche }
  const nbEcarts = lignes.filter(x => !x.ok).length + manquees.length + enTrop.length + (biologiste && !biologiste.ok ? 1 : 0)
  return { n, lignes, trouvees, manquees, enTrop, biologiste, nbEcarts, critiques }
}

export const resultatDe = (l: Lecture) => (l.corrige ? corriger(l, l.corrige) : undefined)
/** La réussite dépend uniquement de l'avis de l'admin, jamais de la correction automatique. */
export const validee = (l: Lecture) => l.statut === 'rendu' && l.avis?.verdict === 'valide'
export const libelleEcarts = (n: number) => (n ? `${n} écart${n > 1 ? 's' : ''}` : 'aucun écart')
