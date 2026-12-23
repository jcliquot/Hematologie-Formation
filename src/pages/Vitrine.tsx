import { useState } from 'react'
import { repo } from '../data/repo'
import type { User } from '../domain/types'
import { corriger } from '../domain/correction'
import { Cellule, Champ } from '../components/Cellule'
import { FormuleComparee } from '../components/Correction'
import { Champ2 } from '../components/ui'

const EXEMPLE = corriger(
  { comptes: { pnn: 44, meta: 13, myelo: 20, promyelo: 4, blaste: 2, lympho: 9, mono: 2, eo: 4, baso: 2 }, nrbc: 0, morpho: [] },
  { formule: { pnn: 47, meta: 12, myelo: 21, promyelo: 3, blaste: 2, lympho: 3, mono: 2, eo: 4, baso: 6 }, nrbc: 0, morpho: [] })
const ETAPES = [
  ['Prendre la lame', 'Chaque cas porte le numéro de la lame à sortir de la boîte.'],
  ['Lire le dossier', 'Contexte clinique, numération, alarmes et graphiques de l’automate XN.'],
  ['Compter au microscope', 'Les yeux restent dans l’oculaire : chaque cellule a sa touche de clavier.'],
  ['Comparer et progresser', 'Correction immédiate, puis validation par le responsable de formation.'],
]
const RANG = [['pnn', 'Neutrophile'], ['eo', 'Éosinophile'], ['baso', 'Basophile'], ['mono', 'Monocyte'], ['lymphoR', 'Lymphocyte réactionnel'], ['promyelo', 'Promyélocyte'], ['blaste', 'Blaste'], ['ebl', 'Érythroblaste']]

export function Vitrine({ entrer }: { entrer: (u: User) => void }) {
  const [email, setEmail] = useState('')
  const [mdp, setMdp] = useState('')
  const [erreur, setErreur] = useState('')
  const [attente, setAttente] = useState(false)
  const connecter = async (e: string, m: string) => {
    setAttente(true); setErreur('')
    try { entrer(await repo.connexion(e, m)) } catch (x) { setErreur(x instanceof Error ? x.message : String(x)) } finally { setAttente(false) }
  }
  return (
    <div className="vitrine">
      <header className="entete"><span className="marque"><Cellule t="pnn" taille={34} />Hématologie Formation</span></header>
      <main>
        <section className="heros">
          <div>
            <h1>Apprendre à lire un frottis sanguin, lame en main</h1>
            <p>Des cas cliniques reliés aux lames du laboratoire, un compteur au clavier et une correction détaillée de chaque lecture.</p>
            <form onSubmit={e => { e.preventDefault(); void connecter(email, mdp) }}>
              <h2>Se connecter</h2>
              <Champ2 label="Identifiant"><input id="identifiant" autoComplete="username" autoCapitalize="none" required value={email} onChange={e => setEmail(e.target.value)} /></Champ2>
              <Champ2 label="Mot de passe"><input id="mdp" type="password" autoComplete="current-password" required value={mdp} onChange={e => setMdp(e.target.value)} /></Champ2>
              {erreur && <p className="alerte" role="alert">{erreur}</p>}
              <button disabled={attente}>Entrer</button>
              <div className="demo"><p>Version de démonstration, accès directs :</p>
                <button type="button" className="second" disabled={attente} onClick={() => connecter('admin', 'demo')}>Administrateur</button>
                <button type="button" className="second" disabled={attente} onClick={() => connecter('camille', 'demo')}>Apprenant</button></div>
            </form>
          </div>
          <Champ />
        </section>
        <section className="etapes"><h2>Une séance, du tiroir à la correction</h2><ol>{ETAPES.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol></section>
        <section className="extrait">
          <div><h2>Un écart, ou le hasard du comptage ?</h2>
            <p>Sur 100 cellules, compter 44 neutrophiles au lieu de 47 n'est pas une erreur. La correction tient compte de cette variation : elle n'indique un écart que si votre pourcentage sort des limites de confiance à 95 %.</p>
            <p>Un blaste manqué, lui, est toujours signalé.</p><p className="doux">Exemple fictif : myélémie, 100 cellules comptées.</p></div>
          <FormuleComparee r={EXEMPLE} />
        </section>
        <section className="rang"><h2>Un atlas à portée de main</h2><ul>{RANG.map(([t, n]) => <li key={t}><Cellule t={t} taille={92} /><span>{n}</span></li>)}</ul></section>
      </main>
      <footer>Site de formation interne. Les cas de démonstration sont fictifs et ne servent pas au diagnostic. Les comptes sont créés par le responsable de formation.</footer>
    </div>
  )
}
