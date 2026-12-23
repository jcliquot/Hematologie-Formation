import type { Normes } from './types'

export const PARAMS = [
  ['gb', 'Leucocytes', 'G/L'], ['gr', 'Hématies', 'T/L'], ['hb', 'Hémoglobine', 'g/dL'], ['ht', 'Hématocrite', '%'],
  ['vgm', 'VGM', 'fL'], ['tcmh', 'TCMH', 'pg'], ['ccmh', 'CCMH', 'g/dL'], ['idr', 'IDR-CV', '%'],
  ['plt', 'Plaquettes', 'G/L'], ['vpm', 'VPM', 'fL'], ['ipf', 'IPF', '%'],
  ['ret', 'Réticulocytes', 'G/L'], ['rethe', 'RET-He', 'pg'],
  ['neut', 'NEUT', '%'], ['lymph', 'LYMPH', '%'], ['monoA', 'MONO', '%'], ['eoA', 'EO', '%'], ['basoA', 'BASO', '%'],
  ['ig', 'IG', '%'], ['nrbcA', 'NRBC', '/100 GB'],
] as const
export type ParamId = (typeof PARAMS)[number][0]

/** Valeurs usuelles adultes, modifiables par l'admin dans les réglages. */
export const NORMES_DEFAUT: Normes = {
  gb: { F: [4, 10], H: [4, 10] }, gr: { F: [3.8, 5.8], H: [4.5, 6.5] }, hb: { F: [12, 16], H: [13, 17] },
  ht: { F: [37, 47], H: [40, 54] }, vgm: { F: [80, 100], H: [80, 100] }, tcmh: { F: [27, 32], H: [27, 32] },
  ccmh: { F: [32, 36], H: [32, 36] }, idr: { F: [11, 16], H: [11, 16] }, plt: { F: [150, 400], H: [150, 400] },
  ret: { F: [20, 120], H: [20, 120] },
}

export const FLAGS = [
  'Blasts?', 'Abn Lympho?', 'Atypical Lympho?', 'Left Shift?', 'IG Present', 'NRBC Present', 'WBC Abn Scattergram',
  'PLT Clumps?', 'PLT Abn Distribution', 'Fragments?', 'RBC Abn Distribution', 'Dimorphic Population',
  'RBC Agglutination?', 'Turbidity/HGB Interf?', 'Iron Deficiency?', 'HGB Defect?', 'RET Abn Scattergram',
]
export const TYPES_GRAPH = ['WDF', 'WNR', 'WPC', 'RET', 'PLT-F', 'Histogramme RBC', 'Histogramme PLT', 'Autre']
