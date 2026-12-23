import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Img, Lecture } from '../domain/types'
import { reussie } from '../domain/correction'

/** Dans un cadre d'aperçu, impression et téléchargement sont bloqués par le navigateur. */
export const ENCADRE = (() => { try { return window.self !== window.top } catch { return true } })()

export function useDonnees<T>(charger: () => Promise<T>, deps: unknown[]) {
  const [etat, setEtat] = useState<{ v?: T; erreur?: string }>({})
  const [tour, setTour] = useState(0)
  useEffect(() => {
    let vivant = true
    charger().then(v => vivant && setEtat({ v }), e => vivant && setEtat({ erreur: String(e?.message ?? e) }))
    return () => { vivant = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tour])
  return { ...etat, recharger: useCallback(() => setTour(t => t + 1), []) }
}
export const Attente = ({ erreur }: { erreur?: string }) => erreur ? <p className="alerte" role="alert">{erreur}</p> : <p className="doux">Chargement…</p>

// ---------- Dialogues ----------
export function Dialogue({ titre, fermer, children, large }: { titre: string; fermer: () => void; children: ReactNode; large?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal() }, [])
  return (
    <dialog ref={ref} className={large ? 'large' : ''} aria-label={titre} onCancel={e => { if (e.target === e.currentTarget) { e.preventDefault(); fermer() } }}>
      <header><h2>{titre}</h2><button className="discret" type="button" onClick={fermer}>Fermer</button></header>
      {children}
    </dialog>
  )
}
type Demande = { titre: string; texte: string; ok: string }
interface Outils { confirmer: (d: Demande) => Promise<boolean>; dire: (t: string, erreur?: boolean) => void; essayer: (f: () => Promise<unknown>, succes?: string) => Promise<boolean> }
const Ctx = createContext<Outils>(null!)
export const useOutils = () => useContext(Ctx)
export function FournirOutils({ children }: { children: ReactNode }) {
  const [d, setD] = useState<(Demande & { rep: (b: boolean) => void }) | null>(null)
  const [msg, setMsg] = useState<{ t: string; erreur: boolean; n: number } | null>(null)
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(null), msg.erreur ? 8000 : 3500); return () => clearTimeout(t) }, [msg])
  const dire = useCallback((t: string, erreur = false) => setMsg({ t, erreur, n: Date.now() }), [])
  const [outils] = useState<Outils>(() => ({
    dire,
    confirmer: q => new Promise(rep => setD({ ...q, rep })),
    essayer: async (f, succes) => {
      try { await f(); if (succes) dire(succes); return true } catch (e) { dire(e instanceof Error ? e.message : String(e), true); return false }
    },
  }))
  const rep = (b: boolean) => { d?.rep(b); setD(null) }
  return (
    <Ctx.Provider value={outils}>
      {children}
      {d && <Dialogue titre={d.titre} fermer={() => rep(false)}><p>{d.texte}</p><div className="actions"><button onClick={() => rep(true)}>{d.ok}</button><button className="second" onClick={() => rep(false)}>Annuler</button></div></Dialogue>}
      <div role="status" aria-live="polite">{msg && <p key={msg.n} className={'toast' + (msg.erreur ? ' erreur' : '')}>{msg.t}</p>}</div>
    </Ctx.Provider>
  )
}

// ---------- Champs ----------
export const Champ2 = ({ label, aide, children }: { label: string; aide?: string; children: ReactNode }) =>
  <label className="champ-f"><span>{label}</span>{children}{aide && <small>{aide}</small>}</label>
export function Nombre({ v, set, ...p }: { v: number | undefined; set: (n: number | undefined) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
  const [t, setT] = useState(v?.toString().replace('.', ',') ?? '')
  const lire = (s: string) => { const n = parseFloat(s.replace(',', '.')); return Number.isFinite(n) && n >= 0 ? n : undefined }
  useEffect(() => { setT(a => (lire(a) === v ? a : v?.toString().replace('.', ',') ?? '')) }, [v])
  return <input {...p} type="text" inputMode="decimal" value={t} onChange={e => { const s = e.target.value.replace(/[^\d.,]/g, ''); setT(s); set(lire(s)) }} />
}

// ---------- Formats ----------
export const date = (s?: string) => (s ? new Date(s.length === 10 ? s + 'T12:00' : s).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : '')
export const nb = (n: number, d = 1) => n.toLocaleString('fr-FR', { maximumFractionDigits: d })
export const duree = (l: Lecture) => { const m = Math.round((+new Date(l.rendu!) - +new Date(l.debut)) / 60000); return m > 600 ? '' : m < 1 ? "moins d'une minute" : `${m} min` }

export function Statut({ l, seuil }: { l: Lecture; seuil?: number }) {
  if (l.statut === 'en_cours') return <span className="etat">En cours</span>
  if (l.avis) return l.avis.verdict === 'valide' ? <span className="etat bon">✓ Validé</span> : <span className="etat mauvais">↻ À refaire</span>
  return reussie(l, seuil) ? <span className="etat bon">✓ Réussi</span> : <span className="etat moyen">! À revoir</span>
}
export const Barre = ({ v, max, nom }: { v: number; max: number; nom: string }) =>
  <div className="barre" role="img" aria-label={`${nom} : ${v} sur ${max}`}><i style={{ width: `${max ? (v / max) * 100 : 0}%` }} /></div>

// ---------- Images ----------
export function Galerie({ images }: { images: Img[] }) {
  const [vue, setVue] = useState<Img | null>(null)
  if (!images.length) return null
  return (
    <div className="galerie">
      {images.map(i => <figure key={i.id}><button type="button" onClick={() => setVue(i)} aria-label={`Agrandir : ${i.legende || i.type}`}><img src={i.src} alt={i.legende || i.type} /></button><figcaption>{i.legende || i.type}</figcaption></figure>)}
      {vue && <Dialogue titre={vue.legende || vue.type} fermer={() => setVue(null)} large><img className="plein" src={vue.src} alt={vue.legende || vue.type} /></Dialogue>}
    </div>
  )
}
/** Réduit l'image et la réencode, ce qui supprime aussi ses métadonnées (nom, date, GPS). */
async function preparer(f: File): Promise<string> {
  const url = URL.createObjectURL(f)
  try {
    const im = new Image()
    im.src = url
    await im.decode()
    const k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight))
    const c = document.createElement('canvas')
    c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k)
    const g = c.getContext('2d')!
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height)
    g.drawImage(im, 0, 0, c.width, c.height)
    return c.toDataURL('image/jpeg', 0.88)
  } finally { URL.revokeObjectURL(url) }
}
export function EditeurImages({ id, images, set, types, libelle }: { id: string; images: Img[]; set: (f: (i: Img[]) => Img[]) => void; types?: string[]; libelle: string }) {
  const { dire } = useOutils()
  const ajouter = async (fichiers: File[]) => {
    for (const f of fichiers) {
      if (!f.type.startsWith('image/')) { dire(`« ${f.name} » n'est pas une image.`, true); continue }
      try {
        const src = await preparer(f)
        set(l => [...l, { id: Math.random().toString(36).slice(2), type: types?.[0] ?? 'Photo', legende: '', src }])
      } catch { dire(`« ${f.name} » est illisible par le navigateur. Utilisez une image PNG ou JPEG.`, true) }
    }
  }
  const maj = (i: Img, p: Partial<Img>) => set(l => l.map(x => (x.id === i.id ? { ...x, ...p } : x)))
  return (
    <div className="depot" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); void ajouter([...e.dataTransfer.files]) }}>
      {images.map((i, n) => (
        <div key={i.id} className="vignette">
          <img src={i.src} alt="" />
          <div>
            {types && <select aria-label={`Type du graphique ${n + 1}`} value={i.type} onChange={e => maj(i, { type: e.target.value })}>{types.map(t => <option key={t}>{t}</option>)}</select>}
            <input aria-label={`Légende de l'image ${n + 1}`} placeholder="Légende (facultatif)" value={i.legende} onChange={e => maj(i, { legende: e.target.value })} />
            <button type="button" className="discret" onClick={() => set(l => l.filter(x => x.id !== i.id))}>Retirer</button>
          </div>
        </div>
      ))}
      <label className="bouton second" htmlFor={id}>{libelle}</label>
      <input id={id} type="file" accept="image/*" multiple className="cache" onChange={e => { void ajouter([...(e.target.files ?? [])]); e.target.value = '' }} />
      <small>Glissez aussi vos fichiers ici. Aucun nom, date de naissance ou numéro de dossier ne doit apparaître sur l'image.</small>
    </div>
  )
}

/** Propose un contenu au téléchargement, ou à la copie quand le téléchargement est bloqué. */
export function Exporter({ nom, contenu, libelle }: { nom: string; contenu: () => Promise<string> | string; libelle: string }) {
  const { essayer } = useOutils()
  const go = () => essayer(async () => {
    const t = await contenu()
    if (ENCADRE) return navigator.clipboard.writeText(t)
    const url = URL.createObjectURL(new Blob([t], { type: 'text/plain;charset=utf-8' }))
    const a = document.createElement('a'); a.href = url; a.download = nom; a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }, ENCADRE ? 'Copié dans le presse-papiers.' : 'Fichier exporté.')
  return <button type="button" className="second" onClick={go}>{ENCADRE ? libelle.replace('Exporter', 'Copier') : libelle}</button>
}
