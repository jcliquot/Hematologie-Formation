import { useState } from 'react'
import { repo, uid } from '../data/repo'
import type { Fiche, User } from '../domain/types'
import { Cellule } from '../components/Cellule'
import { Attente, Champ2, Dialogue, EditeurImages, Galerie, useDonnees, useOutils } from '../components/ui'

const CATS: Fiche['categorie'][] = ['Leucocytes', 'Hématies', 'Plaquettes']
export function Atlas({ user }: { user: User }) {
  const { v, erreur, recharger } = useDonnees(() => repo.fiches(), [])
  const [q, setQ] = useState('')
  const [vue, setVue] = useState<Fiche | null>(null)
  const [edit, setEdit] = useState<Fiche | null>(null)
  const { essayer, confirmer } = useOutils()
  if (!v) return <Attente erreur={erreur} />
  const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
  const l = v.filter(f => norm(f.nom + f.resume + f.criteres.join()).includes(norm(q)))
  const estAdmin = user.role === 'admin'
  return (
    <>
      <div className="titre"><h1>Atlas</h1>{estAdmin && <button onClick={() => setEdit({ id: uid(), nom: '', categorie: 'Leucocytes', dessin: 'autre', resume: '', criteres: [], pieges: '', photos: [] })}>Ajouter une fiche</button>}</div>
      <div className="filtres"><Champ2 label="Rechercher une cellule ou un critère"><input id="q-atlas" type="search" value={q} onChange={e => setQ(e.target.value)} /></Champ2></div>
      <p className="doux">Dessins schématiques aux teintes du MGG. Le responsable de formation peut ajouter des photos réelles à chaque fiche.</p>
      {CATS.map(c => { const g = l.filter(f => f.categorie === c); return !!g.length && <section key={c}><h2>{c}</h2><ul className="atlas">{g.map(f => <li key={f.id}><button onClick={() => setVue(f)}>{f.photos[0] ? <img src={f.photos[0].src} alt="" /> : <Cellule t={f.dessin} taille={104} />}<b>{f.nom}</b></button></li>)}</ul></section> })}
      {!l.length && <p>Aucune fiche ne correspond.</p>}
      {vue && <Dialogue titre={vue.nom} fermer={() => setVue(null)}>
        <div className="fiche"><Cellule t={vue.dessin} taille={170} /><div><p>{vue.resume}</p><h3>Critères</h3><ul>{vue.criteres.map(x => <li key={x}>{x}</li>)}</ul></div></div>
        {vue.pieges && <><h3>Pièges et conduite à tenir</h3><p className="texte">{vue.pieges}</p></>}<Galerie images={vue.photos} />
        {estAdmin && <div className="actions"><button onClick={() => { setEdit(vue); setVue(null) }}>Modifier la fiche</button><button className="discret" onClick={async () => { const f = vue; setVue(null); if (await confirmer({ titre: 'Supprimer cette fiche ?', texte: `La fiche « ${f.nom} » et ses photos seront effacées.`, ok: 'Supprimer la fiche' })) { await essayer(() => repo.supprimerFiche(f.id), 'Fiche supprimée.'); recharger() } }}>Supprimer</button></div>}
      </Dialogue>}
      {edit && <Dialogue titre={edit.nom || 'Nouvelle fiche'} fermer={() => setEdit(null)} large>
        <form onSubmit={async e => { e.preventDefault(); if (await essayer(() => repo.enregistrerFiche({ ...edit, criteres: edit.criteres.map(x => x.trim()).filter(Boolean) }), 'Fiche enregistrée.')) { setEdit(null); recharger() } }}>
          <div className="grille"><Champ2 label="Nom"><input id="a-nom" required value={edit.nom} onChange={e => setEdit({ ...edit, nom: e.target.value })} /></Champ2><Champ2 label="Catégorie"><select id="a-cat" value={edit.categorie} onChange={e => setEdit({ ...edit, categorie: e.target.value as Fiche['categorie'] })}>{CATS.map(c => <option key={c}>{c}</option>)}</select></Champ2></div>
          <Champ2 label="Résumé"><input id="a-resume" value={edit.resume} onChange={e => setEdit({ ...edit, resume: e.target.value })} /></Champ2>
          <Champ2 label="Critères, un par ligne"><textarea id="a-crit" rows={4} value={edit.criteres.join('\n')} onChange={e => setEdit({ ...edit, criteres: e.target.value.split('\n') })} /></Champ2>
          <Champ2 label="Pièges et conduite à tenir"><textarea id="a-pieges" rows={3} value={edit.pieges} onChange={e => setEdit({ ...edit, pieges: e.target.value })} /></Champ2>
          <EditeurImages id="a-photos" images={edit.photos} set={f => setEdit(x => x && { ...x, photos: f(x.photos) })} libelle="Ajouter des photos" />
          <div className="actions"><button>Enregistrer la fiche</button></div>
        </form></Dialogue>}
    </>
  )
}
