/** Illustrations schématiques de scattergrammes pour les cas de démo. Ce ne sont pas des tracés d'automate. */
export function alea(graine: number) {
  let s = graine >>> 0
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const normale = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r())
type Nuage = [cx: number, cy: number, sx: number, sy: number, n: number, couleur: string]
const uri = (corps: string) => 'data:image/svg+xml,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="560" viewBox="0 0 320 280"><rect width="320" height="280" fill="#fff"/>${corps}<text x="308" y="16" text-anchor="end" font-family="sans-serif" font-size="9" fill="#777">Illustration simulée</text></svg>`)
const axes = (x: string, y: string) =>
  `<path d="M36 22V240H308" fill="none" stroke="#333"/><text x="172" y="262" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#333">${x}</text><text transform="translate(20 131) rotate(-90)" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#333">${y}</text>`

export function nuages(x: string, y: string, graine: number, groupes: Nuage[]) {
  const r = alea(graine)
  const pts = groupes.map(([cx, cy, sx, sy, n, c]) => {
    let d = ''
    for (let i = 0; i < n; i++) {
      const px = 36 + Math.min(268, Math.max(3, cx * 2.72 + normale(r) * sx * 2.72))
      const py = 240 - Math.min(214, Math.max(3, cy * 2.18 + normale(r) * sy * 2.18))
      d += `M${px.toFixed(0)} ${py.toFixed(0)}h1.6`
    }
    return `<path d="${d}" stroke="${c}" stroke-width="1.6" opacity=".75"/>`
  })
  return uri(pts.join('') + axes(x, y))
}
/** WDF : diffusion latérale (SSC) en abscisse, fluorescence (SFL) en ordonnée. */
export function wdf(graine: number, p: { neut: number; lymph: number; mono: number; eo: number; ig?: number; blastes?: number; reac?: number }) {
  const k = 9
  return nuages('SSC', 'SFL', graine, [
    [12, 8, 5, 3, 60, '#3b4cca'],
    [56, 27, 7, 4, p.neut * k, '#2aa5c9'], [27, 38, 4, 5, p.lymph * k, '#c23fb5'], [36, 62, 5, 6, p.mono * k, '#3f9b45'],
    [76, 20, 5, 3, p.eo * k, '#d9452f'], [60, 48, 7, 7, (p.ig ?? 0) * k, '#1b6f97'],
    [32, 74, 7, 9, (p.blastes ?? 0) * k, '#6b7280'], [31, 60, 6, 10, (p.reac ?? 0) * k, '#8d2b86'],
  ])
}
export function histogramme(x: string, pics: [m: number, s: number, h: number][]) {
  let d = 'M36 240'
  for (let i = 0; i <= 134; i++) {
    const v = i / 1.34
    const y = pics.reduce((t, [m, s, h]) => t + h * Math.exp(-((v - m) ** 2) / (2 * s * s)), 0)
    d += `L${36 + i * 2} ${(240 - Math.min(y, 100) * 2).toFixed(1)}`
  }
  return uri(`<path d="${d}L304 240Z" fill="#e9b6bc" stroke="#a83a52" stroke-width="1.5"/>` + axes(x, 'Fréquence'))
}
