import { useEffect, useState } from 'react'
import { initialiser, repo } from './data/repo'
import type { User } from './domain/types'
import { aller, garde, useRoute } from './router'
import { Attente } from './components/ui'
import { Cellule } from './components/Cellule'
import { Vitrine } from './pages/Vitrine'
import { AccueilAdmin, AccueilForme } from './pages/Accueil'
import { ListeCas } from './pages/ListeCas'
import { PageCas } from './pages/PageCas'
import { EditionCas } from './pages/EditionCas'
import { PageLecture } from './pages/PageLecture'
import { Atlas } from './pages/Atlas'
import { PageParcours } from './pages/PageParcours'
import { Formes, FicheForme } from './pages/Formes'
import { CompteurLibre, Compte, Reglages } from './pages/Divers'

const NAV = {
  admin: [['accueil', 'Tableau de bord'], ['cas', 'Cas'], ['formes', 'Apprenants'], ['parcours', 'Parcours'], ['atlas', 'Atlas'], ['compteur', 'Compteur'], ['reglages', 'Réglages']],
  forme: [['accueil', 'Accueil'], ['cas', 'Cas'], ['parcours', 'Parcours'], ['atlas', 'Atlas'], ['compteur', 'Compteur']],
} as const

export function App() {
  const [user, setUser] = useState<User | null | undefined>(undefined)
  const [erreur, setErreur] = useState('')
  const { page, id, action } = useRoute()
  useEffect(() => { initialiser().then(() => setUser(repo.moi()), e => setErreur(String(e?.message ?? e))) }, [])

  if (user === undefined) return <main className="page"><Attente erreur={erreur} /></main>
  if (!user) return <Vitrine entrer={u => { setUser(u); if (!page) aller('accueil') }} />

  const estAdmin = user.role === 'admin'
  const sortir = async () => {
    if (garde.actif && !(await garde.actif())) return
    garde.actif = null
    repo.deconnexion(); setUser(null); aller('')
  }
  const vue = () => {
    switch (page) {
      case 'cas': return !id ? <ListeCas user={user} /> : estAdmin && (id === 'nouveau' || action === 'modifier') ? <EditionCas key={id} id={id === 'nouveau' ? undefined : id} /> : <PageCas key={id} id={id} user={user} />
      case 'lecture': return <PageLecture key={id} id={id} user={user} />
      case 'atlas': return <Atlas user={user} />
      case 'parcours': return <PageParcours user={user} />
      case 'compteur': return <CompteurLibre user={user} />
      case 'compte': return <Compte user={user} maj={setUser} />
      case 'formes': if (estAdmin) return id ? <FicheForme key={id} id={id} /> : <Formes />; break
      case 'reglages': if (estAdmin) return <Reglages />
    }
    return estAdmin ? <AccueilAdmin /> : <AccueilForme user={user} />
  }
  const active = NAV[user.role].some(([p]) => p === page) ? page : page === 'lecture' ? 'cas' : page === 'compte' ? '' : 'accueil'
  return (
    <>
      <header className="entete">
        <a className="marque" href="#accueil"><Cellule t="pnn" taille={34} />Hématologie Formation</a>
        <nav aria-label="Navigation principale">{NAV[user.role].map(([p, nom]) => <a key={p} href={`#${p}`} aria-current={active === p ? 'page' : undefined}>{nom}</a>)}</nav>
        <div className="qui"><a href="#compte">{user.prenom} {user.nom}</a><button className="discret" onClick={sortir}>Quitter</button></div>
      </header>
      <main className="page">{vue()}</main>
    </>
  )
}
