/** Contenu de démonstration : personnes et cas entièrement fictifs. */
import { CELLULES, totalFormule } from '../domain/cellules'
import type { Cas, Corrige, Fiche, Formule, Img, Lecture, Parcours, Reference, User } from '../domain/types'
import { alea, histogramme, wdf } from './scatter'
import { ecrire, un } from './store'

const jours = (n: number, h = 10) => { const d = new Date(); d.setDate(d.getDate() - n); d.setHours(h, 12 + (n % 40), 0, 0); return d.toISOString() }
const img = (id: string, type: string, legende: string, src: string): Img => ({ id, type, legende, src })

const user = (id: string, prenom: string, nom: string, email: string, profil: string, groupe: string, role: User['role'] = 'forme'): User =>
  ({ id, prenom, nom, email, profil, groupe, role, actif: true, creeLe: jours(60) })
const USERS = [
  user('uadmin', 'Responsable', 'Formation', 'admin', 'Biologiste', '', 'admin'),
  user('ucamille', 'Camille', 'Martin', 'camille', 'Technicien de laboratoire', 'Nouveaux arrivants'),
  user('uhugo', 'Hugo', 'Lefèvre', 'hugo', 'Interne', 'Internes'),
  user('uines', 'Inès', 'Moreau', 'ines', 'Interne', 'Internes'),
  user('uthomas', 'Thomas', 'Girard', 'thomas', 'Technicien de laboratoire', 'Nouveaux arrivants'),
]

type Def = [Omit<Cas, 'ageUnite' | 'statut' | 'creeLe' | 'majLe'> & { statut?: Cas['statut'] }, Corrige]
const DEFS: Def[] = [
  [{ id: 'c1', lame: 'L-001', titre: 'Asthénie et règles abondantes', niveau: 'Débutant', sexe: 'F', age: 28, cible: 100,
    contexte: 'Fatigue progressive depuis plusieurs mois, pâleur. Ménorragies anciennes. Pas de traitement.',
    nfs: { gb: 6.4, gr: 4.35, hb: 8.7, ht: 29.6, vgm: 68, tcmh: 20, ccmh: 29.4, idr: 19.8, plt: 486, ret: 42, rethe: 18.5, neut: 58.2, lymph: 31.4, monoA: 7.6, eoA: 2.1, basoA: 0.7 },
    flags: ['Iron Deficiency?'],
    graphs: [img('g1', 'WDF', 'WDF', wdf(1, { neut: 58, lymph: 31, mono: 8, eo: 3 })), img('g2', 'Histogramme RBC', 'Distribution des hématies', histogramme('Volume', [[30, 11, 78]]))] },
   { diagnostic: 'Anémie microcytaire hypochrome par carence martiale', formule: { pnn: 59, lympho: 31, mono: 7, eo: 2, baso: 1 }, nrbc: 0,
     morpho: ['aniso', 'micro', 'hypochromie', 'ellipto', 'thrombocytose'],
     conclusion: 'Formule leucocytaire normale. Anisocytose avec microcytose et hypochromie, quelques elliptocytes. Thrombocytose modérée, probablement réactionnelle. Aspect évocateur de carence martiale : doser la ferritine.',
     pointsCles: "La thrombocytose accompagne souvent la carence martiale. Penser à la thalassémie si le VGM est très bas alors que le nombre d'hématies est normal ou élevé : l'IDR est alors souvent peu augmenté." }],
  [{ id: 'c2', lame: 'L-002', titre: 'Fièvre et angine chez un jeune adulte', niveau: 'Débutant', sexe: 'H', age: 19, cible: 100,
    contexte: "Angine fébrile depuis 6 jours, adénopathies cervicales, asthénie marquée. Pointe de rate palpable.",
    nfs: { gb: 13.8, gr: 4.9, hb: 14.4, ht: 43, vgm: 87.8, tcmh: 29.4, ccmh: 33.5, idr: 12.9, plt: 168, neut: 25.5, lymph: 58.2, monoA: 14.6, eoA: 1, basoA: 0.7 },
    flags: ['Atypical Lympho?', 'WBC Abn Scattergram'],
    graphs: [img('g1', 'WDF', 'WDF : nuage lymphocytaire étiré vers les hautes fluorescences', wdf(2, { neut: 26, lymph: 30, mono: 8, eo: 1, reac: 35 }))] },
   { diagnostic: 'Syndrome mononucléosique (primo-infection à EBV)', formule: { pnn: 26, lympho: 30, lymphoR: 35, mono: 7, eo: 1, baso: 1 }, nrbc: 0,
     morpho: ['hyperbaso'],
     conclusion: 'Hyperlymphocytose polymorphe avec 35 % de grands lymphocytes réactionnels hyperbasophiles. Aspect de syndrome mononucléosique. Compléter par les sérologies EBV, CMV et VIH.',
     pointsCles: "Le polymorphisme cellulaire oriente vers une cause réactionnelle : cytoplasme abondant, basophilie accentuée en périphérie, contours épousant les hématies. Une population monomorphe doit au contraire alerter." }],
  [{ id: 'c3', lame: 'L-003', titre: 'Hyperlymphocytose de découverte fortuite', niveau: 'Intermédiaire', sexe: 'H', age: 71, cible: 100,
    contexte: "Bilan préopératoire. Patient asymptomatique. Petites adénopathies cervicales et axillaires bilatérales.",
    nfs: { gb: 68.2, gr: 4.4, hb: 13.2, ht: 40.5, vgm: 92, tcmh: 30, ccmh: 32.6, idr: 13.8, plt: 192, neut: 9.1, lymph: 88.4, monoA: 1.9, eoA: 0.4, basoA: 0.2 },
    flags: ['Abn Lympho?', 'WBC Abn Scattergram'],
    graphs: [img('g1', 'WDF', 'WDF : nuage lymphocytaire dense', wdf(3, { neut: 9, lymph: 88, mono: 2, eo: 1 }))] },
   { diagnostic: 'Leucémie lymphoïde chronique', formule: { pnn: 9, lympho: 89, mono: 2 }, nrbc: 0, morpho: ['gumprecht'],
     conclusion: "Hyperlymphocytose faite de petits lymphocytes matures à chromatine mottée, avec ombres de Gumprecht. Aspect évocateur de LLC, à confirmer par l'immunophénotypage (score de Matutes).",
     pointsCles: "Les petits lymphocytes matures de la LLC sont comptés ici avec les lymphocytes. Les ombres de Gumprecht sont signalées dans la morphologie, pas dans la formule." }],
  [{ id: 'c4', lame: 'L-004', titre: 'Confusion, fièvre et purpura', niveau: 'Intermédiaire', sexe: 'F', age: 34, cible: 100,
    contexte: "Admise aux urgences pour confusion et fièvre à 38,4 °C. Purpura des membres inférieurs. Créatinine peu augmentée, LDH très élevées, haptoglobine effondrée.",
    nfs: { gb: 8.2, gr: 2.5, hb: 7.8, ht: 23.1, vgm: 92.4, tcmh: 31.2, ccmh: 33.8, idr: 21.4, plt: 12, ipf: 18.5, ret: 245, neut: 70.8, lymph: 20.4, monoA: 7.2, eoA: 1.1, basoA: 0.5, nrbcA: 3.1 },
    flags: ['Fragments?', 'PLT Abn Distribution', 'NRBC Present', 'RBC Abn Distribution'],
    graphs: [img('g1', 'WDF', 'WDF', wdf(4, { neut: 71, lymph: 20, mono: 7, eo: 1, ig: 1 })), img('g2', 'Histogramme RBC', 'Hématies : épaulement des petits volumes', histogramme('Volume', [[42, 11, 70], [16, 6, 24]]))] },
   { diagnostic: 'Microangiopathie thrombotique (suspicion de PTT)', formule: { pnn: 71, lympho: 20, mono: 7, eo: 1, myelo: 1 }, nrbc: 3,
     morpho: ['aniso', 'schizo', 'polychromato', 'thrombopenie'],
     conclusion: "Schizocytes nombreux, polychromatophilie, érythroblastes circulants et thrombopénie profonde vérifiée sur lame, sans agrégats. Aspect de microangiopathie thrombotique : appel immédiat du clinicien, doser l'activité ADAMTS13.",
     pointsCles: "URGENCE. L'association anémie hémolytique mécanique et thrombopénie impose de chercher les schizocytes et de téléphoner le résultat. Vérifier l'absence d'agrégats en bout de frottis." }],
  [{ id: 'c5', lame: 'L-005', titre: 'Syndrome hémorragique et pancytopénie', niveau: 'Avancé', sexe: 'H', age: 42, cible: 100,
    contexte: 'Ecchymoses spontanées et gingivorragies depuis 5 jours. TP 48 %, fibrinogène 1,1 g/L, D-dimères très augmentés.',
    nfs: { gb: 2.1, gr: 2.95, hb: 9.1, ht: 26.4, vgm: 89.5, tcmh: 30.8, ccmh: 34.5, idr: 15.6, plt: 18, ret: 21, ig: 12.4 },
    flags: ['Blasts?', 'WBC Abn Scattergram', 'Left Shift?', 'IG Present'],
    graphs: [img('g1', 'WDF', 'WDF : population anormale de forte SSC et SFL, sans séparation nette', wdf(5, { neut: 8, lymph: 12, mono: 2, eo: 0, ig: 60, blastes: 15 }))] },
   { diagnostic: 'Leucémie aiguë promyélocytaire (LAM3)', formule: { promyelo: 76, blaste: 4, pnn: 6, lympho: 13, mono: 1 }, nrbc: 0,
     morpho: ['auer', 'blastose', 'thrombopenie'],
     conclusion: "76 % de promyélocytes anormaux hypergranuleux, noyaux bilobés, corps d'Auer en fagots. Avec la CIVD, aspect de leucémie aiguë promyélocytaire. URGENCE : appel immédiat, recherche de PML::RARA, l'ATRA ne doit pas attendre la confirmation.",
     pointsCles: "Pancytopénie et CIVD : chercher activement les promyélocytes anormaux, même si les leucocytes sont bas. Les cellules à fagots signent quasiment le diagnostic. Penser à la forme variante, microgranulaire, souvent hyperleucocytaire." }],
  [{ id: 'c6', lame: 'L-006', titre: 'Pesanteur abdominale et hyperleucocytose', niveau: 'Avancé', sexe: 'F', age: 54, cible: 200,
    contexte: "Pesanteur de l'hypochondre gauche, amaigrissement modéré. Splénomégalie à 6 cm du rebord costal. Pas de fièvre, CRP normale.",
    nfs: { gb: 145, gr: 3.9, hb: 11.6, ht: 35.5, vgm: 91, tcmh: 29.7, ccmh: 32.7, idr: 15.2, plt: 612, ig: 34.5, nrbcA: 1.1 },
    flags: ['Left Shift?', 'IG Present', 'WBC Abn Scattergram', 'Blasts?', 'NRBC Present'],
    graphs: [img('g1', 'WDF', 'WDF : extension majeure de la zone des granulocytes immatures', wdf(6, { neut: 47, lymph: 3, mono: 2, eo: 5, ig: 40, blastes: 2 }))] },
   { diagnostic: 'Leucémie myéloïde chronique, phase chronique', formule: { pnn: 47, eo: 4, baso: 6, lympho: 3, mono: 2, meta: 12, myelo: 21, promyelo: 3, blaste: 2 }, nrbc: 1,
     morpho: ['myelemie', 'blastose', 'thrombocytose'],
     conclusion: "Hyperleucocytose majeure avec myélémie importante et équilibrée, basophilie à 6 %, éosinophilie absolue, 2 % de blastes. Thrombocytose. Aspect de leucémie myéloïde chronique en phase chronique : recherche de BCR::ABL1.",
     pointsCles: "La basophilie et l'absence de contexte infectieux distinguent la LMC d'une réaction leucémoïde. Compter 200 cellules : le pourcentage de blastes et de basophiles définit la phase." }],
  [{ id: 'c7', lame: 'L-007', titre: 'Thrombopénie isolée avant chirurgie', niveau: 'Débutant', sexe: 'F', age: 46, cible: 100, statut: 'brouillon',
    contexte: 'Découverte préopératoire. Aucun signe hémorragique, aucun antécédent.',
    nfs: { gb: 5.9, gr: 4.5, hb: 13.4, ht: 40, vgm: 88.9, tcmh: 29.8, ccmh: 33.5, idr: 12.6, plt: 62, neut: 55, lymph: 35, monoA: 7, eoA: 2.4, basoA: 0.6 },
    flags: ['PLT Clumps?', 'PLT Abn Distribution'], graphs: [] },
   { diagnostic: "Fausse thrombopénie par agrégation à l'EDTA", formule: { pnn: 55, lympho: 35, mono: 7, eo: 2, baso: 1 }, nrbc: 0, morpho: ['agregats'],
     conclusion: 'Nombreux agrégats plaquettaires en franges et en bout de frottis. Numération plaquettaire non rendue : contrôle sur tube citraté.', pointsCles: "Toujours regarder le frottis avant de rendre une thrombopénie inattendue." }],
]

/** Cas de démo dont la lame est à montrer au biologiste. */
const A_MONTRER = ['c2', 'c3', 'c4', 'c5', 'c6']
for (const [c, r] of DEFS) r.biologiste = A_MONTRER.includes(c.id)
/** Complète les cas de démo enregistrés avant l'ajout de cette question. */
export async function completerBiologiste() {
  for (const [c, d] of DEFS) {
    const r = await un<Reference>('references', c.id)
    if (r && r.biologiste === undefined) await ecrire('references', { ...r, biologiste: d.biologiste })
  }
}

/** Tirage d'une lecture plausible à partir du corrigé. */
function tirage(r: () => number, ref: Corrige, n: number, erreur: number): Formule {
  const cumul: [string, number][] = []
  let s = 0
  for (const c of CELLULES) { s += ref.formule[c.id] ?? 0; cumul.push([c.id, s]) }
  const confusions: Record<string, string> = { mono: 'lympho', lymphoR: 'mono', myelo: 'meta', promyelo: 'myelo', blaste: 'lympho', baso: 'eo' }
  const f: Record<string, number> = {}
  for (let i = 0; i < n; i++) {
    const t = r() * s
    let id = cumul.find(([, v]) => t < v)![0]
    if (confusions[id] && r() < erreur) id = confusions[id]
    f[id] = (f[id] ?? 0) + 1
  }
  return f as Formule
}

const fiche = (id: string, nom: string, categorie: Fiche['categorie'], dessin: string, resume: string, criteres: string[], pieges: string): Fiche => ({ id, nom, categorie, dessin, resume, criteres, pieges, photos: [] })
const FICHES: Fiche[] = [
  fiche('f01', 'Polynucléaire neutrophile', 'Leucocytes', 'pnn', '12 à 15 µm. Le leucocyte le plus fréquent chez l’adulte.', ['Noyau à 2 à 5 lobes reliés par de fins ponts', 'Chromatine dense, en mottes', 'Cytoplasme rosé à fines granulations beiges'], "Noyau à deux lobes ou en haltère chez de nombreux PNN : évoquer une anomalie de Pelger-Huët ou une dysgranulopoïèse. Plus de 5 lobes : penser à une carence en B12 ou folates."),
  fiche('f02', 'Polynucléaire éosinophile', 'Leucocytes', 'eo', '12 à 17 µm. Granulations orangées caractéristiques.', ['Noyau le plus souvent bilobé', 'Grosses granulations rondes, orangées, régulières', "Granulations ne recouvrant pas le noyau"], "Des PNN à granulations toxiques ou mal colorés peuvent tromper : comparer la couleur avec une autre cellule du même champ."),
  fiche('f03', 'Polynucléaire basophile', 'Leucocytes', 'baso', '10 à 14 µm. Rare, moins de 1 % en général.', ['Grosses granulations violet foncé, inégales', 'Granulations recouvrant le noyau', 'Contour nucléaire difficile à suivre'], 'Granulations solubles : une cellule partiellement vidée peut passer pour un neutrophile. Une basophilie persistante doit faire évoquer un syndrome myéloprolifératif.'),
  fiche('f04', 'Lymphocyte', 'Leucocytes', 'lympho', '7 à 10 µm pour les petits. Rapport nucléo-cytoplasmique élevé.', ['Noyau rond, chromatine dense et mottée', 'Fin liseré de cytoplasme bleu clair', 'Pas de nucléole visible'], "À distinguer de l'érythroblaste, dont le noyau est plus dense et le cytoplasme gris-rosé."),
  fiche('f05', 'Monocyte', 'Leucocytes', 'mono', '15 à 20 µm. La plus grande cellule du sang normal.', ['Noyau irrégulier, en fer à cheval ou plié', 'Chromatine fine, peignée', 'Cytoplasme gris-bleu, vacuoles fréquentes'], 'Confusion classique avec le lymphocyte réactionnel : celui-ci a une chromatine plus dense et une basophilie marquée en périphérie.'),
  fiche('f06', 'Lymphocyte réactionnel', 'Leucocytes', 'lymphoR', 'Grande cellule du syndrome mononucléosique.', ['Cytoplasme abondant, bleu, plus foncé en bordure', 'Contours souples épousant les hématies voisines', "Population polymorphe d'une cellule à l'autre"], 'Des cellules toutes identiques ne sont pas en faveur d’une cause réactionnelle : penser aux blastes ou à un lymphome.'),
  fiche('f07', 'Métamyélocyte', 'Leucocytes', 'meta', '14 à 16 µm. Dernier stade compté dans la myélémie.', ['Noyau réniforme, encoche inférieure à la moitié du noyau', 'Chromatine en cours de condensation', 'Cytoplasme rosé, granulations neutrophiles'], "Si l'encoche dépasse la moitié du diamètre, il s'agit d'un neutrophile non segmenté."),
  fiche('f08', 'Myélocyte', 'Leucocytes', 'myelo', '15 à 18 µm. Granulations spécifiques visibles.', ['Noyau rond ou ovale, sans nucléole', 'Chromatine modérément condensée', 'Cytoplasme rosé, zone claire paranucléaire'], 'Le myélocyte n’a plus de nucléole et son cytoplasme n’est plus franchement bleu, contrairement au promyélocyte.'),
  fiche('f09', 'Promyélocyte', 'Leucocytes', 'promyelo', '18 à 25 µm. Grande cellule riche en granulations azurophiles.', ['Noyau rond, excentré, nucléole visible', 'Granulations pourpres nombreuses', 'Cytoplasme basophile, zone golgienne claire'], "Promyélocytes anormaux, noyau bilobé, corps d'Auer en fagots : suspicion de LAM3, urgence thérapeutique."),
  fiche('f10', 'Blaste', 'Leucocytes', 'blaste', '12 à 20 µm. Toujours pathologique ou à expliquer.', ['Rapport nucléo-cytoplasmique élevé', 'Chromatine fine, un ou plusieurs nucléoles', 'Cytoplasme basophile, granulations rares ou absentes', "Un corps d'Auer affirme la nature myéloïde"], 'En présence de blastes inattendus, faire relire la lame et prévenir le biologiste avant de rendre le résultat.'),
  fiche('f11', 'Plasmocyte', 'Leucocytes', 'plasmo', '10 à 20 µm. Absent du sang normal.', ['Noyau rond, excentré', 'Chromatine en rayons de roue', 'Cytoplasme bleu intense, zone claire paranucléaire'], 'Quelques plasmocytes peuvent être réactionnels, notamment dans une infection virale. Rouleaux associés : évoquer un myélome.'),
  fiche('f12', 'Érythroblaste', 'Hématies', 'ebl', 'Précurseur érythroïde nucléé, compté pour 100 leucocytes.', ['Noyau rond, très dense, presque noir', 'Cytoplasme gris-rosé', 'Compté à part, hors de la formule'], 'Souvent pris pour un petit lymphocyte : regarder la couleur du cytoplasme et la densité du noyau.'),
  fiche('f13', 'Schizocyte', 'Hématies', 'schizo', "Fragment d'hématie, signe d'hémolyse mécanique.", ['Forme en casque, triangle ou croissant', 'Bords anguleux', 'Pas de zone claire centrale le plus souvent'], 'Rechercher dans la zone de lecture correcte, sur au moins 1 000 hématies. Un taux de 1 % ou plus appuie le diagnostic de microangiopathie thrombotique.'),
  fiche('f14', 'Drépanocyte', 'Hématies', 'drepano', "Hématie en faucille, liée à l'hémoglobine S.", ['Forme allongée à deux extrémités pointues', 'Coloration dense, sans centre clair'], 'À confirmer par l’étude de l’hémoglobine. Les corps de Howell-Jolly associés traduisent l’asplénie fonctionnelle.'),
  fiche('f15', 'Sphérocyte', 'Hématies', 'sphero', 'Petite hématie ronde et dense.', ['Diamètre réduit', 'Disparition de la zone claire centrale', 'Contour parfaitement régulier'], 'Artefact fréquent en bout de frottis, où toutes les hématies perdent leur centre clair : changer de zone.'),
  fiche('f16', 'Cellule cible', 'Hématies', 'cible', 'Hématie en cocarde.', ['Point central coloré', 'Anneau clair intermédiaire', 'Bord périphérique coloré'], 'Thalassémies, hémoglobine C, cholestase, splénectomie. Un séchage lent de la lame peut en créer.'),
  fiche('f17', 'Agrégat plaquettaire', 'Plaquettes', 'agregat', 'Amas de plaquettes, cause de fausse thrombopénie.', ['Amas de plaquettes accolées', 'Surtout en franges et en bout de frottis'], "Ne pas rendre la numération plaquettaire : contrôler sur tube citraté ou par un prélèvement immédiat."),
  fiche('f18', 'Plaquette géante', 'Plaquettes', 'plaqG', "Plaquette de la taille d'une hématie ou plus.", ['Diamètre au moins égal à celui d’une hématie', 'Granulations violettes centrales'], "Peut être comptée comme hématie par l'automate en impédance : comparer avec la voie fluorescente (PLT-F)."),
]

export async function semer(poserMdp: (id: string, mdp: string) => Promise<void>) {
  for (const u of USERS) { await ecrire('users', u); await poserMdp(u.id, 'demo') }
  for (const [c, r] of DEFS) {
    if (totalFormule(r.formule) !== 100) throw new Error(`Formule de démo invalide : ${c.lame}`)
    await ecrire<Reference>('references', { id: c.id, photos: [], ...r })
    await ecrire<Cas>('cas', { statut: 'publie', ageUnite: 'ans', creeLe: jours(50), majLe: jours(40), ...c })
  }
  for (const f of FICHES) await ecrire('fiches', f)
  const echeance = new Date(); echeance.setDate(echeance.getDate() + 45)
  const P: Parcours[] = [
    { id: 'p1', titre: 'Prise de poste en hématologie', description: 'Les aspects courants à maîtriser avant la lecture autonome.', casIds: ['c1', 'c2', 'c3'], limite: echeance.toLocaleDateString('sv-SE'), userIds: [], groupes: ['Nouveaux arrivants', 'Internes'] },
    { id: 'p2', titre: 'Urgences cytologiques', description: 'Les frottis qui imposent un appel immédiat au clinicien.', casIds: ['c4', 'c5'], limite: '', userIds: [], groupes: ['Internes'] },
  ]
  for (const p of P) await ecrire('parcours', p)

  const plan: [userId: string, casId: string, ilYa: number, erreur: number, oublis: number, faux: string[], avis?: 'valide' | 'a_refaire', commentaire?: string][] = [
    ['ucamille', 'c1', 21, 0.1, 1, [], 'valide', 'Bonne lecture. Pensez à signaler les elliptocytes.'],
    ['ucamille', 'c2', 9, 0.55, 0, ['blastose'], 'a_refaire', 'Les grandes cellules bleues sont des lymphocytes réactionnels, pas des monocytes ni des blastes. Revoyez la fiche de l’atlas, puis reprenez la lame.'],
    ['ucamille', 'c3', 2, 0.1, 0, []],
    ['uhugo', 'c1', 25, 0, 0, [], 'valide', 'Très bien.'], ['uhugo', 'c2', 18, 0.1, 0, [], 'valide', 'Lecture conforme.'], ['uhugo', 'c3', 12, 0, 0, [], 'valide', ''],
    ['uhugo', 'c4', 5, 0.2, 1, []], ['uines', 'c1', 16, 0.2, 2, ['cible']], ['uines', 'c5', 1, 0.3, 1, []], ['uthomas', 'c1', 30, 0.6, 3, []],
  ]
  for (const [i, [userId, casId, d, err, oublis, faux, verdict, commentaire]] of plan.entries()) {
    const [c, ref] = DEFS.find(([x]) => x.id === casId)!
    const r = alea(100 + i)
    const rendu = jours(d)
    await ecrire<Lecture>('lectures', {
      id: `l${i}`, casId, userId, statut: 'rendu', comptes: tirage(r, ref, c.cible, err), nrbc: ref.nrbc ? Math.round((ref.nrbc * c.cible) / 100) : 0,
      morpho: [...ref.morpho.slice(0, ref.morpho.length - oublis), ...faux], conclusion: oublis ? 'Formule vérifiée. Aspect à confronter à la clinique.' : ref.conclusion.split('. ')[0] + '.',
      biologiste: err >= 0.5 ? !ref.biologiste : ref.biologiste,
      debut: new Date(+new Date(rendu) - (14 + i) * 60_000).toISOString(), rendu, corrige: ref,
      ...(verdict && { avis: { verdict, commentaire: commentaire!, par: 'Responsable Formation', le: jours(d - 1, 15) }, avisLu: verdict === 'valide' }),
    })
  }
  await ecrire<Lecture>('lectures', { id: 'lcours', casId: 'c4', userId: 'ucamille', statut: 'en_cours', comptes: { pnn: 31, lympho: 9, mono: 3 }, nrbc: 1, morpho: ['schizo'], conclusion: '', debut: jours(0, 0) })
}
