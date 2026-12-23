import { useState } from 'react'
import { repo } from '../data/repo'
import { NIVEAUX, type User } from '../domain/types'
import { Attente, Champ2, Statut, useDonnees } from '../components/ui'
import { rendues } from '../domain/stats'

const LIB = { brouillon: 'Brouillon', publie: 'Publié', archive: 'Archivé' }
export function ListeCas({ user }: { user: User }) {
  const estAdmin = user.role === 'admin'
  const { v, erreur } = useDonnees(async () => ({ cas: await repo.casListe(), lectures: await repo.lectures() }), [user.id])
  const [q, setQ] = useState('')
  const [niveau, setNiveau] = useState('')
  const [etat, setEtat] = useState('')
  if (!v) return <Attente erreur={erreur} />
  const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
  const l = v.cas.filter(c => norm(`${c.lame} ${c.titre} ${c.contexte}`).includes(norm(q)) && (!niveau || c.niveau === niveau)
    && (!etat || (estAdmin ? c.statut === etat : (etat === 'faire') === !v.lectures.some(x => x.casId === c.id && x.statut === 'rendu'))))
  return (
    <>
      <div className="titre"><h1>Cas</h1>{estAdmin && <a className="bouton" href="#cas-nouveau">Créer un cas</a>}</div>
      <div className="filtres">
        <Champ2 label="Numéro de lame ou mot-clé"><input id="recherche" type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="L-004" /></Champ2>
        <Champ2 label="Niveau"><select value={niveau} onChange={e => setNiveau(e.target.value)}><option value="">Tous</option>{NIVEAUX.map(n => <option key={n}>{n}</option>)}</select></Champ2>
        <Champ2 label="État"><select value={etat} onChange={e => setEtat(e.target.value)}><option value="">Tous</option>{estAdmin ? Object.entries(LIB).map(([k, n]) => <option key={k} value={k}>{n}</option>) : <><option value="faire">À faire</option><option value="fait">Déjà lus</option></>}</select></Champ2>
      </div>
      <ul className="cas">{l.map(c => {
        const mes = v.lectures.filter(x => x.casId === c.id)
        return <li key={c.id}><a href={`#cas-${c.id}`}><span className="lame"><i />{c.lame}</span><span className="corps"><b>{c.titre}</b><small>{c.sexe === 'F' ? 'Femme' : 'Homme'}, {c.age} {c.ageUnite} · {c.niveau} · {c.cible} cellules</small></span>
          {estAdmin ? <span className="fin"><small>{rendues(mes).length} lecture{rendues(mes).length > 1 ? 's' : ''}</small><span className={'etat ' + (c.statut === 'publie' ? 'bon' : '')}>{LIB[c.statut]}</span></span> : mes[0] ? <Statut l={mes.find(x => x.statut === 'en_cours') ?? mes[0]} /> : <span className="etat">À faire</span>}</a></li>
      })}</ul>
      {!l.length && <p className="doux">{v.cas.length ? 'Aucun cas ne correspond à cette recherche.' : 'Aucun cas disponible pour le moment.'}</p>}
    </>
  )
}
