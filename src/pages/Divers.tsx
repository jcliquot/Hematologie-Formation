import { useEffect, useState } from 'react'
import { repo } from '../data/repo'
import { persistant } from '../data/store'
import type { Normes, User } from '../domain/types'
import { TOUTES, touchesDe } from '../domain/cellules'
import { NORMES_DEFAUT, PARAMS, type ParamId } from '../domain/xn'
import { Compteur, COMPTAGE_VIDE } from '../components/Compteur'
import { Cellule } from '../components/Cellule'
import { Attente, Champ2, Exporter, Nombre, useDonnees, useOutils } from '../components/ui'

export function CompteurLibre({ user }: { user: User }) {
  const [c, setC] = useState(COMPTAGE_VIDE)
  const [cible, setCible] = useState(100)
  const [gb, setGb] = useState<number>()
  return <><h1>Compteur libre</h1><p>Pour s'entraîner hors d'un cas. Rien n'est enregistré.</p>
    <div className="filtres"><Champ2 label="Cellules à compter"><select id="libre-cible" value={cible} onChange={e => setCible(+e.target.value)}><option>100</option><option>200</option><option>500</option></select></Champ2><Champ2 label="Leucocytes (G/L), pour les valeurs absolues"><Nombre id="libre-gb" v={gb} set={setGb} /></Champ2></div>
    <Compteur key={cible} valeur={c} set={setC} cible={cible} gb={gb} perso={user.touches} /></>
}

export function Compte({ user, maj }: { user: User; maj: (u: User) => void }) {
  const [t, setT] = useState(() => touchesDe(user.touches))
  const [a, setA] = useState(''), [n, setN] = useState('')
  const { essayer } = useOutils()
  const doubles = TOUTES.filter(c => t[c.id] && TOUTES.some(d => d.id !== c.id && t[d.id] === t[c.id]))
  const vides = TOUTES.some(c => !t[c.id])
  return <><h1>Mon compte</h1><p>{user.prenom} {user.nom} · {user.role === 'admin' ? 'Administrateur' : user.profil}{user.groupe && ` · ${user.groupe}`}</p>
    <section><h2>Touches du compteur</h2><p>Cliquez dans une case puis tapez la touche voulue. Les chiffres du pavé numérique sont acceptés.</p>
      <div className="grille serree">{TOUTES.map(c => <label key={c.id} className="champ-f cel"><span><Cellule t={c.id} taille={26} />{c.nom}</span><input id={`t-${c.id}`} className="une" value={t[c.id].toUpperCase()} aria-invalid={doubles.includes(c)} onChange={e => { const k = e.target.value.trim().slice(-1).toLowerCase(); setT({ ...t, [c.id]: k }) }} /></label>)}</div>
      {!!doubles.length && <p className="alerte">La même touche est utilisée pour : {doubles.map(c => c.nom.toLowerCase()).join(', ')}.</p>}
      <div className="actions"><button disabled={!!doubles.length || vides} onClick={() => essayer(async () => maj(await repo.enregistrerTouches(t)), 'Touches enregistrées.')}>Enregistrer les touches</button><button className="second" onClick={() => setT(touchesDe())}>Touches d'origine</button></div></section>
    <section><h2>Mot de passe</h2><form className="etroit" onSubmit={async e => { e.preventDefault(); if (await essayer(() => repo.changerMdp(a, n), 'Mot de passe modifié.')) { setA(''); setN('') } }}>
      <Champ2 label="Mot de passe actuel"><input id="mdp-a" type="password" autoComplete="current-password" required value={a} onChange={e => setA(e.target.value)} /></Champ2><Champ2 label="Nouveau mot de passe" aide="8 caractères au minimum"><input id="mdp-n" type="password" autoComplete="new-password" minLength={8} required value={n} onChange={e => setN(e.target.value)} /></Champ2><button>Changer le mot de passe</button></form></section></>
}

export function Reglages() {
  const { v, erreur } = useDonnees(() => repo.normes(), [])
  const [n, setN] = useState<Normes>()
  useEffect(() => { if (v) setN(v) }, [v])
  const { essayer, confirmer, dire } = useOutils()
  if (!n) return <Attente erreur={erreur} />
  const borne = (id: ParamId, s: 'F' | 'H', i: 0 | 1, x: number | undefined) => setN(o => { const p = structuredClone(o![id]!); p[s][i] = x ?? 0; return { ...o, [id]: p } })
  return <><h1>Réglages</h1>
    <section><h2>Valeurs usuelles de l'adulte</h2><p>Elles servent à signaler les valeurs hautes et basses dans les dossiers. Remplacez-les par celles de votre laboratoire.</p>
      <div className="defile"><table className="normes"><thead><tr><th>Paramètre</th><th colSpan={2}>Femme (min, max)</th><th colSpan={2}>Homme (min, max)</th></tr></thead><tbody>{PARAMS.filter(([id]) => n[id]).map(([id, nom, u]) => <tr key={id}><td>{nom} <small>{u}</small></td>{(['F', 'H'] as const).flatMap(s => ([0, 1] as const).map(i => <td key={s + i}><Nombre id={`n-${id}-${s}${i}`} aria-label={`${nom}, ${s === 'F' ? 'femme' : 'homme'}, ${i ? 'maximum' : 'minimum'}`} v={n[id]![s][i]} set={x => borne(id, s, i, x)} /></td>))}</tr>)}</tbody></table></div>
      <div className="actions"><button onClick={() => essayer(async () => { for (const [id, nom] of PARAMS) for (const s of ['F', 'H'] as const) if (n[id] && n[id][s][0] >= n[id][s][1]) throw new Error(`${nom} : le minimum doit être inférieur au maximum.`); await repo.enregistrerNormes(n) }, 'Valeurs enregistrées.')}>Enregistrer les valeurs</button><button className="second" onClick={() => setN(NORMES_DEFAUT)}>Valeurs d'origine</button></div></section>
    <section><h2>Sauvegarde des contenus</h2><p>{persistant ? "Dans cette version de démonstration, tout est conservé dans ce navigateur, sur cet ordinateur. Rien n'est partagé avec les autres postes." : "Ce navigateur bloque l'enregistrement : tout sera perdu à la fermeture de la page."} Exportez régulièrement vos cas : ils pourront être repris sur le site hébergé.</p>
      <div className="actions"><Exporter nom="sauvegarde-hematologie.json" libelle="Exporter la sauvegarde" contenu={() => repo.exporter()} />
        <label className="bouton second" htmlFor="import">Importer des cas</label><input id="import" className="cache" type="file" accept=".json,application/json" onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f || !(await confirmer({ titre: 'Importer cette sauvegarde ?', texte: 'Les cas, parcours et fiches du fichier seront ajoutés. Ceux qui existent déjà seront remplacés par la version du fichier.', ok: 'Importer' }))) return; await essayer(async () => { const k = await repo.importer(await f.text()).catch(x => { throw x instanceof SyntaxError ? new Error('Ce fichier est illisible.') : x }); dire(`${k} cas importé${k > 1 ? 's' : ''}.`) }) }} />
        <button className="discret" onClick={async () => { if (await confirmer({ titre: 'Réinitialiser la démonstration ?', texte: 'Tous les cas, comptes et résultats enregistrés dans ce navigateur seront effacés et remplacés par les exemples.', ok: 'Tout effacer' })) await essayer(() => repo.reinitialiser()) }}>Réinitialiser la démonstration</button></div></section></>
}
