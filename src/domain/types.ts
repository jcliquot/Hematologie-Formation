import type { CelId } from './cellules'
import type { ParamId } from './xn'

export type Role = 'admin' | 'forme'
export type Niveau = 'Débutant' | 'Intermédiaire' | 'Avancé'
export const NIVEAUX: Niveau[] = ['Débutant', 'Intermédiaire', 'Avancé']
export const PROFILS = ['Technicien de laboratoire', 'Interne', 'Étudiant', 'Biologiste', 'Autre']

export interface User {
  id: string
  prenom: string
  nom: string
  email: string
  role: Role
  profil: string
  groupe: string
  actif: boolean
  creeLe: string
  /** Raccourcis clavier personnels du compteur. */
  touches?: Record<string, string>
}

export interface Img { id: string; type: string; legende: string; src: string }
export type Formule = Partial<Record<CelId, number>>
export type Nfs = Partial<Record<ParamId, number>>

/** Partie du cas visible par l’apprenant avant la correction. */
export interface Cas {
  id: string
  /** Numéro inscrit sur la lame physique. Unique. */
  lame: string
  titre: string
  niveau: Niveau
  sexe: 'F' | 'H'
  age: number
  ageUnite: 'ans' | 'mois' | 'jours'
  contexte: string
  cible: number
  nfs: Nfs
  flags: string[]
  graphs: Img[]
  statut: 'brouillon' | 'publie' | 'archive'
  creeLe: string
  majLe: string
}

/** Correction : jamais transmise à l’apprenant avant qu'il ait rendu sa lecture. */
export interface Corrige {
  diagnostic: string
  /** Pourcentages, total 100. */
  formule: Formule
  /** Érythroblastes pour 100 leucocytes. */
  nrbc: number
  morpho: string[]
  conclusion: string
  pointsCles: string
  /** La lame doit-elle être montrée au biologiste ? Absent des corrigés antérieurs à cette question. */
  biologiste?: boolean
}
export interface Reference extends Corrige { id: string; photos: Img[] }

export interface Avis { verdict: 'valide' | 'a_refaire'; commentaire: string; par: string; le: string }

export interface Lecture {
  id: string
  casId: string
  userId: string
  statut: 'en_cours' | 'rendu'
  comptes: Formule
  nrbc: number
  morpho: string[]
  conclusion: string
  /** L'apprenant estime que la lame est à montrer au biologiste. */
  biologiste?: boolean
  debut: string
  rendu?: string
  /** Copie du corrigé au moment du rendu : modifier un cas ne change pas les notes passées. */
  corrige?: Corrige
  avis?: Avis
  avisLu?: boolean
}

export interface Parcours {
  id: string
  titre: string
  description: string
  casIds: string[]
  limite: string
  userIds: string[]
  groupes: string[]
}
export interface Attestation { id: string; parcoursId: string; userId: string; le: string; par: string }

export interface Fiche {
  id: string
  nom: string
  categorie: 'Leucocytes' | 'Hématies' | 'Plaquettes'
  dessin: string
  resume: string
  criteres: string[]
  pieges: string
  photos: Img[]
}
export type Normes = Partial<Record<ParamId, { F: [number, number]; H: [number, number] }>>
