import { expect, it } from 'vitest'
import { comparerXn } from './comparaisonXn'

it("regroupe les cellules comme l'automate", () => {
  const r = comparerXn({ pnn: 100, meta: 10, myelo: 6, promyelo: 4, lympho: 50, lymphoR: 10, blaste: 20 }, 4, { neut: 62, lymph: 30, ig: 9, nrbcA: 1.5 })
  expect(Object.fromEntries(r.lignes.map(l => [l.nom, l.lu]))).toEqual({ NEUT: 60, LYMPH: 30, IG: 10, NRBC: 2 })
  expect(r.sansEquivalent).toEqual(['blaste'])
  expect(comparerXn({ pnn: 100 }, 0, { gb: 2, ig: 12 }).formuleXn).toBe(false)
})
