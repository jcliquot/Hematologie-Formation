export type CelId =
  | 'pnn' | 'eo' | 'baso' | 'lympho' | 'mono' | 'meta' | 'myelo' | 'promyelo'
  | 'blaste' | 'lymphoR' | 'lymphoA' | 'plasmo' | 'autre'

export interface TypeCellule {
  id: CelId | 'ebl'
  nom: string
  court: string
  touche: string
  /** Cellule à ne jamais manquer, ni signaler à tort. */
  critique?: boolean
}

/** Touches placées au même endroit sur les claviers AZERTY et QWERTY. */
export const CELLULES: (TypeCellule & { id: CelId })[] = [
  { id: 'pnn', nom: 'Neutrophiles', court: 'PNN', touche: 'd' },
  { id: 'lympho', nom: 'Lymphocytes', court: 'Lympho', touche: 'f' },
  { id: 'mono', nom: 'Monocytes', court: 'Mono', touche: 'g' },
  { id: 'eo', nom: 'Éosinophiles', court: 'PNE', touche: 'h' },
  { id: 'baso', nom: 'Basophiles', court: 'PNB', touche: 'j' },
  { id: 'meta', nom: 'Métamyélocytes', court: 'Métamyélo', touche: 'y' },
  { id: 'myelo', nom: 'Myélocytes', court: 'Myélo', touche: 't' },
  { id: 'promyelo', nom: 'Promyélocytes', court: 'Promyélo', touche: 'r', critique: true },
  { id: 'blaste', nom: 'Blastes', court: 'Blastes', touche: 'e', critique: true },
  { id: 'lymphoR', nom: 'Lymphocytes réactionnels', court: 'Lympho réact.', touche: 'c' },
  { id: 'lymphoA', nom: 'Cellules lymphoïdes anormales', court: 'Lymphoïdes anorm.', touche: 'v', critique: true },
  { id: 'plasmo', nom: 'Plasmocytes', court: 'Plasmocytes', touche: 'b' },
  { id: 'autre', nom: 'Autres ou non identifiées', court: 'Autres', touche: 'u' },
]
export const EBL: TypeCellule = { id: 'ebl', nom: 'Érythroblastes', court: 'Érythroblastes', touche: 'n' }
export const TOUTES: TypeCellule[] = [...CELLULES, EBL]
export const nomCellule = (id: string) => TOUTES.find(c => c.id === id)?.nom ?? id
export const totalFormule = (f: Partial<Record<CelId, number>>) =>
  Object.values(f).reduce<number>((s, n) => s + (n ?? 0), 0)
export const touchesDe = (perso?: Record<string, string>) =>
  Object.fromEntries(TOUTES.map(c => [c.id, perso?.[c.id] ?? c.touche])) as Record<string, string>
