/** Cellules dessinées selon les teintes de la coloration MGG, dans un repère centré de rayon ~50. */
import type { ReactNode } from 'react'
import { alea } from '../data/scatter'

const N = '#4b2a83', NF = '#34195f', NC = '#7a56b3' // noyau, dense, clair
const pts = (graine: number, n: number, r: number, taille: number, couleur: string, exclu?: (x: number, y: number) => boolean) => {
  const a = alea(graine)
  const out: ReactNode[] = []
  for (let i = 0; out.length < n && i < n * 8; i++) {
    const t = a() * 2 * Math.PI, d = Math.sqrt(a()) * r
    const x = Math.cos(t) * d, y = Math.sin(t) * d
    if (!exclu?.(x, y)) out.push(<circle key={i} cx={x.toFixed(1)} cy={y.toFixed(1)} r={taille * (0.8 + a() * 0.4)} fill={couleur} />)
  }
  return out
}
const lobes = (l: [number, number, number, number][]) => <>
  <path d={'M' + l.map(([x, y]) => `${x} ${y}`).join('L')} fill="none" stroke={N} strokeWidth="6" strokeLinejoin="round" />
  {l.map(([x, y, a, b], i) => <ellipse key={i} cx={x} cy={y} rx={a} ry={b} fill={N} />)}
  {l.map(([x, y, a, b], i) => <ellipse key={'c' + i} cx={x - a * 0.25} cy={y - b * 0.25} rx={a * 0.35} ry={b * 0.3} fill={NC} opacity=".6" />)}
</>
const rond = (r: number, c: string) => <circle r={r} fill={c} />
const mottes = (graine: number, r: number, cx = 0, cy = 0) => <g transform={`translate(${cx} ${cy})`} opacity=".7">{pts(graine, 9, r * 0.8, r * 0.17, NF)}</g>

const DESSINS: Record<string, ReactNode> = {
  gr: <><circle r="38" fill="#dd8d8f" /><circle r="17" fill="#efbcb9" /><circle r="10" fill="#f5cfca" /></>,
  pnn: <>{rond(46, '#f3cfd2')}{pts(3, 46, 42, 1.3, '#cf9aa8')}{lobes([[-20, -14, 14, 12], [4, -22, 13, 11], [20, 0, 12, 14], [2, 20, 14, 11]])}</>,
  eo: <>{rond(46, '#f4d5cf')}{pts(5, 95, 42, 3.4, '#e0653a')}{lobes([[-16, -10, 17, 15], [18, 8, 16, 16]])}</>,
  baso: <>{rond(44, '#ecd3e2')}<ellipse cx="-8" cy="-4" rx="22" ry="18" fill={NC} /><ellipse cx="12" cy="8" rx="18" ry="17" fill={NC} />{pts(7, 60, 40, 4, '#2f1450')}</>,
  lympho: <>{rond(34, '#a9c4ea')}<ellipse cx="-2" cy="-1" rx="28" ry="27" fill={N} />{mottes(9, 26)}</>,
  mono: <><path d="M-48 4C-50-26-26-50 4-49 34-49 52-26 49 4 50 32 28 49-2 48-30 50-46 32-48 4Z" fill="#b7bfdc" /><path d="M-28-20C-14-40 22-38 32-16 40 6 30 26 18 24 6 22 14 2 0 0-12-2-14 20-24 14-36 6-36-8-28-20Z" fill="#6a49a4" /><path d="M-20-16C-8-28 14-28 24-12M20 0c4 8 2 12 0 16" fill="none" stroke={NC} strokeWidth="4" strokeLinecap="round" /><circle cx="-18" cy="32" r="4" fill="#e4e6f4" /><circle cx="4" cy="36" r="3" fill="#e4e6f4" /><circle cx="-34" cy="22" r="3" fill="#e4e6f4" /></>,
  meta: <>{rond(45, '#f2cfd6')}{pts(11, 40, 41, 1.6, '#b9789c')}<path d="M-26-20C-10-36 24-30 28-6 32 16 16 30 6 24-2 18 12 2-2-2-14-4-20 8-28 2-36-4-34-14-26-20Z" fill={N} /></>,
  myelo: <>{rond(46, '#efcbd8')}{pts(13, 60, 42, 1.9, '#a7648f')}<ellipse cx="-10" cy="-5" rx="27" ry="25" fill="#5d3a96" />{mottes(14, 22, -10, -5)}</>,
  promyelo: <>{rond(48, '#a9b5e2')}<circle cx="22" cy="12" r="12" fill="#d9d3ee" /><circle cx="-8" cy="-4" r="31" fill="#6c4aa8" /><circle cx="-16" cy="-12" r="6" fill="#a58fd0" />{pts(15, 75, 45, 2.1, '#8c1d5e')}</>,
  blaste: <>{rond(44, '#8fa9e0')}<circle cx="-2" cy="-2" r="37" fill="#7d5cb8" /><circle cx="-13" cy="-11" r="7" fill="#b3a0da" /><circle cx="11" cy="7" r="6" fill="#b3a0da" /></>,
  lymphoR: <><path d="M-50-4C-46-34-20-48 8-46 36-50 48-24 46 2 52 28 26 46 2 44-24 52-52 26-50-4Z" fill="#86a8df" /><path d="M-40-2C-36-28-16-38 8-36 28-38 38-18 37 2 40 20 20 35 0 34-20 40-42 20-40-2Z" fill="#b6cdf0" /><ellipse cx="-6" cy="-4" rx="26" ry="22" fill="#5a3792" transform="rotate(-20)" />{mottes(17, 21, -6, -4)}</>,
  lymphoA: <>{rond(38, '#a9c4ea')}<path d="M-30-8C-28-28-6-34 0-28 4-22 2-8 5-8 9-8 4-28 14-26 32-22 34 6 24 20 12 34-10 32-20 24-30 16-32 4-30-8Z" fill={N} /></>,
  plasmo: <><ellipse rx="48" ry="38" fill="#4f74c4" /><ellipse cx="6" cy="0" rx="16" ry="18" fill="#b9c8ec" /><circle cx="-20" cy="-2" r="23" fill={N} />{[0, 60, 120, 180, 240, 300].map(a => <circle key={a} cx={-20 + 15 * Math.cos(a / 57.3)} cy={-2 + 15 * Math.sin(a / 57.3)} r="5" fill={NF} />)}</>,
  autre: <>{rond(42, '#ded6e6')}<path d="M-13-10C-13-28 14-28 14-10 14 2 0 2 0 14" fill="none" stroke="#5b4a70" strokeWidth="7" strokeLinecap="round" /><circle cy="27" r="4.5" fill="#5b4a70" /></>,
  ebl: <>{rond(32, '#d9a3ae')}<circle cx="-3" cy="-2" r="17" fill="#26103f" /></>,
  schizo: <path d="M-38 16C-40-14-18-36 10-34 30-32 40-18 42-2L30 10 18-4C6-8-4 2-8 18L-22 26Z" fill="#d97f84" strokeLinejoin="round" />,
  drepano: <path d="M-46 18C-24-34 24-34 46 18 22-8-22-8-46 18Z" fill="#cf7078" />,
  sphero: <>{rond(28, '#cc6a72')}<circle cx="-7" cy="-8" r="9" fill="#d88388" /></>,
  cible: <>{rond(40, '#dd8d8f')}{rond(28, '#f3cbc7')}{rond(13, '#d87f84')}</>,
  plaq: <><path d="M-12-4C-10-14 8-14 12-4 16 6 4 13-4 11-12 10-14 4-12-4Z" fill="#c9b3dc" />{pts(21, 9, 8, 1.7, '#7d4a9c')}</>,
  plaqG: <><path d="M-36-6C-34-32-4-40 20-32 42-22 42 10 28 28 8 42-20 36-32 22-40 12-38 2-36-6Z" fill="#cfbce0" />{pts(23, 60, 26, 2.3, '#7d4a9c')}</>,
}
DESSINS.agregat = <>{[[-22, -14], [0, -22], [20, -12], [-12, 6], [10, 4], [26, 12], [-2, 24], [-28, 16], [16, 26]].map(([x, y], i) => <g key={i} transform={`translate(${x} ${y}) rotate(${i * 40})`}>{DESSINS.plaq}</g>)}</>

export const Forme = ({ t, x = 0, y = 0, k = 1, rot = 0 }: { t: string; x?: number; y?: number; k?: number; rot?: number }) =>
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${k})`}>{DESSINS[t] ?? DESSINS.autre}</g>

export const Cellule = ({ t, taille = 40 }: { t: string; taille?: number }) =>
  <svg width={taille} height={taille} viewBox="-52 -52 104 104" aria-hidden="true" className="cellule"><Forme t={t} /></svg>

/** Champ de microscope de la page d'accueil. */
const LEUCOS: [t: string, x: number, y: number, nom: string, k?: number][] = [
  ['pnn', 235, 215, 'Neutrophile'], ['lympho', 455, 150, 'Lymphocyte', 1.05], ['mono', 420, 400, 'Monocyte', 1.15], ['eo', 175, 445, 'Éosinophile', 1.05],
]
const FOND = (() => {
  const a = alea(42), l: { x: number; y: number; rot: number; t: string }[] = []
  for (let i = 0; i < 6000 && l.length < 78; i++) {
    const x = a() * 620 - 10, y = a() * 620 - 10
    if (Math.hypot(x - 300, y - 300) > 335) continue
    if (LEUCOS.some(([, u, v]) => Math.hypot(x - u, y - v) < 88 || (Math.abs(x - u) < 100 && Math.abs(y - v - 72) < 32)) || l.some(c => Math.hypot(x - c.x, y - c.y) < 56)) continue
    l.push({ x, y, rot: a() * 360, t: l.length % 13 === 7 ? 'plaq' : 'gr' })
  }
  return l
})()
export const Champ = () => (
  <svg viewBox="0 0 600 600" className="champ" role="img" aria-label="Champ de frottis sanguin coloré au MGG : hématies, plaquettes et quatre leucocytes nommés">
    <defs><clipPath id="oculaire"><circle cx="300" cy="300" r="298" /></clipPath></defs>
    <g clipPath="url(#oculaire)">
      <rect width="600" height="600" fill="#fbeee6" />
      {FOND.map((c, i) => <Forme key={i} {...c} k={c.t === 'plaq' ? 0.75 : 0.72} />)}
      {LEUCOS.map(([t, x, y, nom, k = 1.1]) => <g key={t}><Forme t={t} x={x} y={y} k={k} /><text x={x} y={y + 78} textAnchor="middle" fontSize="19" fontWeight="600" fill="#2a1540" stroke="#fbeee6" strokeWidth="5" paintOrder="stroke">{nom}</text></g>)}
    </g>
  </svg>
)
