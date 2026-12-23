import { describe, expect, it } from 'vitest'
import { corriger, tolerance, toleranceNrbc, validee } from './correction'
import type { Corrige, Lecture } from './types'

describe('tolérance', () => {
  it('retrouve les limites exactes à 95 % pour 100 cellules', () => {
    const [lo, hi] = tolerance(10, 100)
    expect(lo).toBeCloseTo(4.9, 1); expect(hi).toBeCloseTo(17.62, 1)
    const [a, b] = tolerance(50, 100)
    expect(a).toBeCloseTo(39.83, 1); expect(b).toBeCloseTo(60.17, 1)
    expect(tolerance(0, 100)[1]).toBeCloseTo(3.62, 1)
    expect(tolerance(100, 100)).toEqual([expect.closeTo(96.38, 1), 100])
  })
  it('se resserre avec 200 cellules', () => {
    const l = (n: number) => { const [a, b] = tolerance(30, n); return b - a }
    expect(l(200)).toBeLessThan(l(100))
  })
  it('suit la loi de Poisson pour les érythroblastes', () => {
    const [lo, hi] = toleranceNrbc(10, 100)
    expect(lo).toBeCloseTo(4.8, 1); expect(hi).toBeCloseTo(18.39, 1)
  })
})

const ref: Corrige = { diagnostic: '', formule: { pnn: 58, lympho: 30, mono: 8, eo: 2, blaste: 2 }, nrbc: 0, morpho: ['auer', 'blastose'], conclusion: '', pointsCles: '' }
const rendu = (p: Partial<Lecture>): Lecture => ({ id: '1', casId: 'c', userId: 'u', statut: 'rendu', comptes: {}, nrbc: 0, morpho: [], conclusion: '', debut: '', corrige: ref, ...p })

describe('correction', () => {
  it('ne trouve aucun écart dans une lecture conforme', () => {
    const r = corriger({ comptes: { pnn: 60, lympho: 28, mono: 7, eo: 2, blaste: 3 }, nrbc: 0, morpho: ['auer', 'blastose'] }, ref)
    expect(r.nbEcarts).toBe(0); expect(r.critiques).toEqual([])
  })
  it('signale des blastes manqués', () => {
    const l = rendu({ comptes: { pnn: 60, lympho: 29, mono: 9, eo: 2 }, morpho: ['auer', 'blastose'] })
    expect(corriger(l, ref).nbEcarts).toBe(1)
    expect(corriger(l, ref).critiques[0]).toMatchObject({ id: 'blaste', sens: 'manquée' })
  })
  it('signale des blastes comptés à tort même dans les limites statistiques', () => {
    const r = corriger({ comptes: { pnn: 69, lympho: 30, blaste: 1 }, nrbc: 0, morpho: [] }, { formule: { pnn: 70, lympho: 30 }, nrbc: 0, morpho: [] })
    expect(r.critiques[0].sens).toBe('à tort')
    expect(r.lignes.find(l => l.id === 'blaste')!.ok).toBe(false)
  })
  it("ne valide une lecture que sur avis de l'admin", () => {
    const avis = (verdict: 'valide' | 'a_refaire') => ({ verdict, commentaire: '', par: '', le: '' })
    const conforme = { comptes: { pnn: 60, lympho: 28, mono: 7, eo: 2, blaste: 3 }, morpho: ['auer', 'blastose'] }
    expect(validee(rendu(conforme))).toBe(false)
    expect(validee(rendu({ avis: avis('valide') }))).toBe(true)
    expect(validee(rendu({ ...conforme, avis: avis('a_refaire') }))).toBe(false)
  })
  it('compare la décision de montrer la lame au biologiste', () => {
    const lu = { comptes: { pnn: 60, lympho: 28, mono: 7, eo: 2, blaste: 3 }, nrbc: 0, morpho: ['auer', 'blastose'] }
    const attendu = { ...ref, biologiste: true }
    expect(corriger({ ...lu, biologiste: true }, attendu).nbEcarts).toBe(0)
    expect(corriger(lu, attendu)).toMatchObject({ nbEcarts: 1, biologiste: { attendu: true, coche: false, ok: false } })
    expect(corriger({ ...lu, biologiste: true }, { ...ref, biologiste: false }).biologiste!.ok).toBe(false)
    expect(corriger(lu, ref).biologiste).toBeUndefined()
  })
  it('compte en écart un comptage vide', () => expect(corriger({ comptes: {}, nrbc: 0, morpho: [] }, ref).lignes.every(l => !l.ok)).toBe(true))
})
