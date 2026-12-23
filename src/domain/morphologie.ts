export const MORPHO: { groupe: string; items: [id: string, nom: string][] }[] = [
  { groupe: 'Hématies', items: [
    ['aniso', 'Anisocytose'], ['poikilo', 'Poïkilocytose'], ['micro', 'Microcytose'], ['macro', 'Macrocytose'],
    ['hypochromie', 'Hypochromie'], ['polychromato', 'Polychromatophilie'], ['double_pop', 'Double population'],
    ['schizo', 'Schizocytes'], ['sphero', 'Sphérocytes'], ['drepano', 'Drépanocytes'], ['cible', 'Cellules cibles'],
    ['dacryo', 'Dacryocytes'], ['ellipto', 'Elliptocytes'], ['acantho', 'Acanthocytes'], ['echino', 'Échinocytes'],
    ['stomato', 'Stomatocytes'], ['jolly', 'Corps de Howell-Jolly'], ['ponctuations', 'Ponctuations basophiles'],
    ['rouleaux', 'Rouleaux'], ['agglutinats', 'Agglutinats'], ['parasites', 'Parasites intra-érythrocytaires'],
  ] },
  { groupe: 'Leucocytes', items: [
    ['myelemie', 'Myélémie'], ['blastose', 'Blastes circulants'], ['auer', "Corps d'Auer"],
    ['gran_toxiques', 'Granulations toxiques'], ['dohle', 'Corps de Döhle'], ['vacuoles', 'Vacuoles cytoplasmiques'],
    ['hypogranulation', 'PNN dégranulés'], ['hyposegmentation', 'PNN hyposegmentés (pseudo-Pelger)'],
    ['hypersegmentation', 'PNN hypersegmentés'], ['gumprecht', 'Ombres de Gumprecht'],
    ['hyperbaso', 'Lymphocytes hyperbasophiles'], ['lgl', 'Grands lymphocytes à grains'],
    ['chevelues', 'Tricholeucocytes'], ['noyau_clive', 'Lymphocytes à noyau clivé ou irrégulier'],
  ] },
  { groupe: 'Plaquettes', items: [
    ['thrombopenie', 'Thrombopénie confirmée sur lame'], ['thrombocytose', 'Thrombocytose'],
    ['agregats', 'Agrégats plaquettaires'], ['satellitisme', 'Satellitisme plaquettaire'],
    ['macroplaq', 'Macroplaquettes'], ['plaq_geantes', 'Plaquettes géantes'], ['plaq_grises', 'Plaquettes hypogranulaires'],
  ] },
]
const NOMS = new Map(MORPHO.flatMap(g => g.items))
export const nomMorpho = (id: string) => NOMS.get(id) ?? id
