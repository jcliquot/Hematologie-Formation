import { useCallback, useEffect, useState } from 'react'
import { repo, uid } from '../data/repo'
import { NIVEAUX, type Cas, type Reference } from '../domain/types'
import { CELLULES, totalFormule } from '../domain/cellules'
import { MORPHO } from '../domain/morphologie'
import { FLAGS, PARAMS, TYPES_GRAPH } from '../domain/xn'
import { Compteur, COMPTAGE_VIDE, type Comptage } from '../components/Compteur'
import { ChoixMorpho } from '../components/Correction'
import { Cellule } from '../components/Cellule'
import { Attente, Champ2, Dialogue, EditeurImages, Nombre, nb, useDonnees, useOutils } from '../components/ui'
import { aller, garde } from '../router'

export function EditionCas({ id }: { id?: string }) {
  const { v, erreur } = useDonnees(async () => {
    if (id) {
      const cas = await repo.cas(id), ref = await repo.reference(id)
      if (!cas || !ref) throw new Error("Ce cas n'existe pas.")
      return { cas, corrige: ref, lus: (await repo.lectures()).some(l => l.casId === id && l.statut === 'rendu') }
    }
    // Numéro proposé : à la suite du plus grand numéro existant.
    const max = Math.max(0, ...(await repo.casListe()).map(c => Number(/^L-(\d+)$/.exec(c.lame)?.[1] ?? 0)))
    const n = uid(), t = new Date().toISOString()
    const cas: Cas = { id: n, lame: `L-${String(max + 1).padStart(3, '0')}`, titre: '', niveau: 'Débutant', sexe: 'F', age: 50, ageUnite: 'ans', contexte: '', cible: 100, nfs: {}, flags: [], graphs: [], statut: 'brouillon', creeLe: t, majLe: t }
    const ref: Reference = { id: n, diagnostic: '', formule: {}, nrbc: 0, morpho: [], conclusion: '', pointsCles: '', biologiste: false, photos: [] }
    return { cas, corrige: ref, lus: false }
  }, [id])
  return v ? <Formulaire {...v} nouveau={!id} /> : <Attente erreur={erreur} />
}

function Formulaire({ cas, corrige: ref0, lus, nouveau }: { cas: Cas; corrige: Reference; lus: boolean; nouveau: boolean }) {
  const [c, setC] = useState(cas)
  const [r, setR] = useState(ref0)
  const [anonyme, setAnonyme] = useState(cas.statut === 'publie')
  const [manques, setManques] = useState<string[]>([])
  const [compte, setCompte] = useState<Comptage | null>(null)
  const { essayer, confirmer } = useOutils()
  const maj = (p: Partial<Cas>) => setC(x => ({ ...x, ...p }))
  const majR = (p: Partial<Reference>) => setR(x => ({ ...x, ...p }))
  const total = Math.round(totalFormule(r.formule) * 10) / 10
  const images = c.graphs.length + r.photos.length > 0
  const modifie = c !== cas || r !== ref0

  useEffect(() => {
    garde.actif = modifie ? () => confirmer({ titre: 'Quitter sans enregistrer ?', texte: 'Les modifications de ce cas seront perdues.', ok: 'Quitter sans enregistrer' }) : null
    const f = (e: BeforeUnloadEvent) => { if (modifie) e.preventDefault() }
    addEventListener('beforeunload', f)
    return () => { garde.actif = null; removeEventListener('beforeunload', f) }
  }, [modifie, confirmer])

  const enregistrer = async (statut: Cas['statut']) => {
    const m: string[] = []
    if (!c.lame.trim()) m.push('Indiquez le numéro de la lame.')
    if (!c.titre.trim()) m.push('Donnez un titre au cas.')
    if (statut === 'publie') {
      if (!c.contexte.trim()) m.push('Renseignez le contexte clinique.')
      if (Math.abs(total - 100) > 0.5) m.push(`La formule de référence doit totaliser 100 % (actuellement ${nb(total)} %).`)
      if (!r.conclusion.trim()) m.push('Rédigez la conclusion de référence.')
      if (images && !anonyme) m.push("Confirmez que les images sont anonymisées.")
    }
    setManques(m)
    if (m.length) { requestAnimationFrame(() => document.getElementById('manques')?.scrollIntoView({ block: 'center' })); return }
    if (await essayer(() => repo.enregistrerCas({ ...c, statut }, r), statut === 'publie' ? 'Cas publié.' : 'Cas enregistré.')) { garde.actif = null; aller(`cas-${c.id}`) }
  }
  const setCompteur = useCallback((x: Comptage) => setCompte(x), [])
  const utiliser = () => {
    const n = totalFormule(compte!.comptes)
    // Arrondi au dixième, le reste est reporté sur la cellule la plus fréquente.
    const f = Object.fromEntries(CELLULES.filter(x => compte!.comptes[x.id]).map(x => [x.id, Math.round((compte!.comptes[x.id]! / n) * 1000) / 10])) as Reference['formule']
    const top = CELLULES.map(x => x.id).reduce((a, b) => ((f[b] ?? 0) > (f[a] ?? 0) ? b : a))
    f[top] = Math.round(((f[top] ?? 0) + 100 - totalFormule(f)) * 10) / 10
    majR({ formule: f, nrbc: Math.round((compte!.nrbc / n) * 1000) / 10 })
    setCompte(null)
  }
  return (
    <form className="edition" onSubmit={e => { e.preventDefault(); void enregistrer(c.statut) }}>
      <p className="fil"><a href={nouveau ? '#cas' : `#cas-${c.id}`}>{nouveau ? 'Tous les cas' : 'Retour au cas'}</a></p>
      <h1>{nouveau ? 'Nouveau cas' : `Modifier la lame ${cas.lame}`}</h1>
      {lus && <p className="note">Des apprenants ont déjà rendu une lecture de ce cas. Leurs notes restent calculées avec l'ancien corrigé.</p>}
      <fieldset><legend>Lame et patient</legend>
        <div className="grille">
          <Champ2 label="Numéro de la lame" aide="Le même que sur la lame physique"><input id="c-lame" value={c.lame} onChange={e => maj({ lame: e.target.value })} /></Champ2>
          <Champ2 label="Niveau"><select id="c-niveau" value={c.niveau} onChange={e => maj({ niveau: e.target.value as Cas['niveau'] })}>{NIVEAUX.map(n => <option key={n}>{n}</option>)}</select></Champ2>
          <Champ2 label="Cellules à compter"><select id="c-cible" value={c.cible} onChange={e => maj({ cible: +e.target.value })}>{[...new Set([50, 100, 200, 300, 500, c.cible])].map(n => <option key={n}>{n}</option>)}</select></Champ2>
          <Champ2 label="Sexe"><select id="c-sexe" value={c.sexe} onChange={e => maj({ sexe: e.target.value as 'F' | 'H' })}><option value="F">Femme</option><option value="H">Homme</option></select></Champ2>
          <Champ2 label="Âge"><Nombre id="c-age" v={c.age} set={n => maj({ age: Math.round(n ?? 0) })} /></Champ2>
          <Champ2 label="Unité d'âge"><select id="c-unite" value={c.ageUnite} onChange={e => maj({ ageUnite: e.target.value as Cas['ageUnite'] })}><option>ans</option><option>mois</option><option>jours</option></select></Champ2>
        </div>
        <Champ2 label="Titre visible par les apprenants" aide="Restez neutre : le titre ne doit pas révéler le diagnostic"><input id="c-titre" value={c.titre} onChange={e => maj({ titre: e.target.value })} placeholder="Asthénie et règles abondantes" /></Champ2>
        <Champ2 label="Contexte clinique"><textarea id="c-contexte" rows={3} value={c.contexte} onChange={e => maj({ contexte: e.target.value })} /></Champ2>
      </fieldset>
      <fieldset><legend>Données de l'automate XN</legend>
        <div className="grille serree">{PARAMS.map(([p, nom, unite]) => <Champ2 key={p} label={`${nom} (${unite})`}><Nombre id={`p-${p}`} v={c.nfs[p]} set={n => setC(x => { const nfs = { ...x.nfs }; if (n === undefined) delete nfs[p]; else nfs[p] = n; return { ...x, nfs } })} /></Champ2>)}</div>
        <h3>Alarmes</h3>
        <div className="choix ligne">{FLAGS.map(f => <label key={f} className="case"><input type="checkbox" checked={c.flags.includes(f)} onChange={e => maj({ flags: e.target.checked ? [...c.flags, f] : c.flags.filter(x => x !== f) })} /><span>{f}</span></label>)}</div>
        <h3>Graphiques</h3>
        <EditeurImages id="c-graphs" images={c.graphs} types={TYPES_GRAPH} set={f => setC(x => ({ ...x, graphs: f(x.graphs) }))} libelle="Ajouter des captures XN" />
      </fieldset>
      <fieldset><legend>Corrigé</legend><p className="doux">Affiché à l’apprenant seulement après le rendu de sa lecture.</p>
        <Champ2 label="Diagnostic"><input id="r-diag" value={r.diagnostic} onChange={e => majR({ diagnostic: e.target.value })} /></Champ2>
        <div className="titre"><h3>Formule de référence (%)</h3><button type="button" className="second" onClick={() => setCompte(COMPTAGE_VIDE)}>Compter la lame maintenant</button></div>
        <div className="grille serree">
          {CELLULES.map(x => <label key={x.id} className="champ-f cel"><span><Cellule t={x.id} taille={26} />{x.nom}</span><Nombre id={`f-${x.id}`} v={r.formule[x.id]} set={n => setR(y => { const formule = { ...y.formule }; if (n) formule[x.id] = n; else delete formule[x.id]; return { ...y, formule } })} /></label>)}
          <label className="champ-f cel"><span><Cellule t="ebl" taille={26} />Érythroblastes /100 GB</span><Nombre id="f-ebl" v={r.nrbc || undefined} set={n => majR({ nrbc: n ?? 0 })} /></label>
        </div>
        <p className={Math.abs(total - 100) <= 0.5 ? 'total bon' : 'total'} aria-live="polite">Total : {nb(total)} %{Math.abs(total - 100) <= 0.5 ? ' ✓' : `, il ${total < 100 ? 'manque' : 'y a en trop'} ${nb(Math.abs(100 - total))} %`}</p>
        <h3>Anomalies attendues</h3>
        <ChoixMorpho groupes={MORPHO} valeur={r.morpho} set={morpho => majR({ morpho })} />
        <label className="case bio"><input id="r-bio" type="checkbox" checked={!!r.biologiste} onChange={e => majR({ biologiste: e.target.checked })} /><span><b>À montrer au biologiste</b><small>Cochez si cette lame doit être montrée. L'apprenant devra prendre la même décision.</small></span></label>
        <Champ2 label="Conclusion de référence"><textarea id="r-conclusion" rows={4} value={r.conclusion} onChange={e => majR({ conclusion: e.target.value })} /></Champ2>
        <Champ2 label="À retenir"><textarea id="r-points" rows={3} value={r.pointsCles} onChange={e => majR({ pointsCles: e.target.value })} /></Champ2>
        <h3>Photos de la lame</h3>
        <EditeurImages id="r-photos" images={r.photos} set={f => setR(x => ({ ...x, photos: f(x.photos) }))} libelle="Ajouter des photos" />
      </fieldset>
      {images && <label className="case"><input type="checkbox" checked={anonyme} onChange={e => setAnonyme(e.target.checked)} /><span>J'ai vérifié qu'aucune image ne permet d'identifier un patient.</span></label>}
      {!!manques.length && <div className="alerte" id="manques" role="alert"><ul>{manques.map(m => <li key={m}>{m}</li>)}</ul></div>}
      <div className="actions pied">
        {c.statut === 'publie' ? <><button type="button" onClick={() => enregistrer('publie')}>Enregistrer</button><button type="button" className="second" onClick={() => enregistrer('brouillon')}>Repasser en brouillon</button></>
          : <><button type="button" onClick={() => enregistrer('publie')}>Publier le cas</button><button type="button" className="second" onClick={() => enregistrer(c.statut)}>{c.statut === 'archive' ? 'Enregistrer' : 'Enregistrer le brouillon'}</button></>}
      </div>
      {compte && <Dialogue large titre="Compter la formule de référence" fermer={() => setCompte(null)}><Compteur valeur={compte} set={setCompteur} cible={200} gb={c.nfs.gb} xn={c.nfs} perso={repo.moi()?.touches} /><div className="actions"><button type="button" disabled={!totalFormule(compte.comptes)} onClick={utiliser}>Utiliser ce comptage</button></div></Dialogue>}
    </form>
  )
}
