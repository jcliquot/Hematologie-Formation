import { useCallback, useEffect, useRef, useState } from 'react'
import { CELLULES, EBL, TOUTES, totalFormule, touchesDe, type CelId } from '../domain/cellules'
import { comparerXn } from '../domain/comparaisonXn'
import type { Formule, Nfs } from '../domain/types'
import { Cellule } from './Cellule'
import { nb } from './ui'

export interface Comptage { comptes: Formule; nrbc: number }
export const COMPTAGE_VIDE: Comptage = { comptes: {}, nrbc: 0 }

let audio: AudioContext | undefined
function bip(freq: number, ms: number) {
  try {
    audio ??= new AudioContext()
    void audio.resume()
    const o = audio.createOscillator(), g = audio.createGain()
    o.frequency.value = freq
    g.gain.setValueAtTime(0.08, audio.currentTime)
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + ms / 1000)
    o.connect(g).connect(audio.destination)
    o.start(); o.stop(audio.currentTime + ms / 1000)
  } catch { /* son indisponible */ }
}

const signe = (d: number) => (Math.abs(d) < 0.05 ? '0' : (d > 0 ? '+' : '−') + nb(Math.abs(d)))
function FaceXn({ c, xn }: { c: Comptage; xn: Nfs }) {
  const { lignes, formuleXn, sansEquivalent } = comparerXn(c.comptes, c.nrbc, xn)
  return (
    <section className="face-xn">
      <h2>Votre comptage face à l'XN</h2>
      {!formuleXn && <p>L'automate n'a pas rendu de formule leucocytaire pour ce cas{lignes.length ? '. Seules les valeurs ci-dessous sont comparables.' : '.'}</p>}
      {!!lignes.length && <table><thead><tr><th>Paramètre XN</th><th>Microscope</th><th>XN</th><th>Différence</th></tr></thead><tbody>
        {lignes.map(l => <tr key={l.nom}><td><b>{l.nom}</b> <small>{l.detail}</small></td><td>{nb(l.lu)} <small>{l.unite}</small></td><td>{nb(l.xn)} <small>{l.unite}</small></td><td>{signe(l.lu - l.xn)}</td></tr>)}
      </tbody></table>}
      {!!sansEquivalent.length && <p>Comptés au microscope, sans équivalent dans la formule XN : {sansEquivalent.map(id => `${TOUTES.find(t => t.id === id)!.nom.toLowerCase()} (${c.comptes[id]})`).join(', ')}.</p>}
      <p className="doux">Une différence n'est pas forcément une erreur : elle peut venir du nombre de cellules comptées ou d'une limite de l'automate.</p>
    </section>
  )
}

export function Compteur({ valeur, set, cible, gb, xn, perso }: {
  valeur: Comptage; set: (c: Comptage) => void; cible: number; gb?: number; xn?: Nfs; perso?: Record<string, string>
}) {
  const total = totalFormule(valeur.comptes)
  const [limite, setLimite] = useState(() => Math.max(cible, Math.ceil(total / 100) * 100))
  const [son, setSon] = useState(true)
  const [dernier, setDernier] = useState('')
  const histo = useRef<string[]>([])
  const [nHisto, setNHisto] = useState(0)
  // Référence toujours à jour : deux frappes très rapprochées ne se perdent pas.
  const cour = useRef(valeur)
  useEffect(() => { cour.current = valeur }, [valeur])
  const poser = useCallback((c: Comptage) => { cour.current = c; set(c) }, [set])

  const changer = useCallback((id: string, pas: 1 | -1) => {
    const c = cour.current
    const t = totalFormule(c.comptes)
    if (id === 'ebl') {
      if (c.nrbc + pas < 0) return false
      poser({ ...c, nrbc: c.nrbc + pas })
      if (pas > 0 && son) bip(330, 60)
    } else {
      const k = (c.comptes[id as CelId] ?? 0) + pas
      if (k < 0 || (pas > 0 && t >= limite)) return false
      poser({ ...c, comptes: { ...c.comptes, [id]: k } })
      if (pas > 0 && son) { if (t + 1 >= limite) { bip(880, 500) } else bip(620, 40) }
    }
    return true
  }, [limite, poser, son])
  const ajouter = useCallback((id: string) => { if (changer(id, 1)) { histo.current.push(id); setNHisto(histo.current.length); setDernier(id) } }, [changer])
  const annuler = useCallback(() => { const id = histo.current.pop(); setNHisto(histo.current.length); if (id) { changer(id, -1); setDernier('') } }, [changer])
  const moins = (id: string) => { if (changer(id, -1)) { const i = histo.current.lastIndexOf(id); if (i >= 0) histo.current.splice(i, 1); setNHisto(histo.current.length) } }
  const vider = () => { histo.current = []; setNHisto(0); setLimite(cible); setDernier(''); poser(COMPTAGE_VIDE) }

  const touches = touchesDe(perso)
  const racine = useRef<HTMLElement>(null)
  useEffect(() => {
    const parTouche = new Map(Object.entries(touchesDe(perso)).map(([id, t]) => [t, id]))
    const f = (e: KeyboardEvent) => {
      const cible = e.target as HTMLElement
      if (e.ctrlKey || e.metaKey || e.altKey || cible.closest?.('input, textarea, select')) return
      const dlg = document.querySelector('dialog[open]')
      if (dlg && !dlg.contains(racine.current)) return
      if (e.key === 'Backspace') { e.preventDefault(); annuler(); return }
      const id = parTouche.get(e.key.toLowerCase())
      if (id && !e.repeat) { e.preventDefault(); ajouter(id) }
    }
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  }, [ajouter, annuler, perso])

  const fini = total >= limite
  return (
    <section className="compteur" ref={racine} aria-label="Compteur de cellules">
      <div className="cadran">
        <p className="grand"><b>{total}</b><span> / {limite}</span></p>
        <div className="barre"><i style={{ width: `${Math.min(100, (total / limite) * 100)}%` }} /></div>
        <p className="doux" aria-live="polite">{fini ? (xn ? "Comptage terminé. Comparaison avec l'XN sous les cellules." : 'Comptage terminé.') : dernier ? `Dernière cellule : ${TOUTES.find(c => c.id === dernier)?.nom}` : 'Tapez une touche ou cliquez une cellule. Retour arrière pour annuler.'}</p>
        <div className="actions">
          {fini && <button type="button" className="second" onClick={() => setLimite(limite + 100)}>Continuer jusqu'à {limite + 100}</button>}
          <button type="button" className="second" onClick={annuler} disabled={!nHisto}>Annuler la dernière</button>
          <button type="button" className="discret" onClick={() => setSon(!son)} aria-pressed={son}>Son : {son ? 'oui' : 'non'}</button>
          <button type="button" className="discret" onClick={vider} disabled={!total && !valeur.nrbc}>Remettre à zéro</button>
        </div>
      </div>
      <div className="touches">
        {[...CELLULES, EBL].map(c => {
          const k = c.id === 'ebl' ? valeur.nrbc : valeur.comptes[c.id as CelId] ?? 0
          const pct = total ? (k / total) * 100 : 0
          return (
            <div key={c.id} className={'touche' + (dernier === c.id ? ' vive' : '') + (c.id === 'ebl' ? ' hors' : '')}>
              <button type="button" onClick={() => ajouter(c.id)} disabled={fini} aria-label={`Ajouter : ${c.nom} (${k})`}>
                <kbd>{touches[c.id].toUpperCase()}</kbd><Cellule t={c.id} taille={46} />
                <span className="nom">{c.court}</span><b>{k}</b>
                <small>{c.id === 'ebl' ? `${nb(pct)} / 100 GB` : `${nb(pct)} %${gb && k ? ` · ${nb((pct * gb) / 100, 2)} G/L` : ''}`}</small>
              </button>
              <button type="button" className="moins" onClick={() => moins(c.id)} disabled={!k} aria-label={`Retirer : ${c.nom}`}>−</button>
            </div>
          )
        })}
      </div>
      {fini && xn && <FaceXn c={valeur} xn={xn} />}
    </section>
  )
}
