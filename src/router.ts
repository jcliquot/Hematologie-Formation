import { useEffect, useState } from 'react'

/** Routes de la forme #page ou #page-id ou #page-id-action. */
const lire = () => { const [page = '', id = '', action = ''] = location.hash.slice(1).split('-'); return { page, id, action } }
export const aller = (r: string) => { location.hash = r }

/** Une page avec des modifications non enregistrées pose ce garde ; il doit renvoyer true pour laisser partir. */
export const garde: { actif: (() => Promise<boolean>) | null } = { actif: null }

export function useRoute() {
  const [route, setRoute] = useState(lire)
  useEffect(() => {
    let hash = location.hash
    const f = async () => {
      const cible = location.hash
      if (cible === hash) return
      if (garde.actif) {
        history.replaceState(null, '', hash || '#')
        if (!(await garde.actif())) return
        garde.actif = null
        history.replaceState(null, '', cible)
      }
      hash = cible
      setRoute(lire())
      window.scrollTo(0, 0)
    }
    addEventListener('hashchange', f)
    return () => removeEventListener('hashchange', f)
  }, [])
  return route
}
