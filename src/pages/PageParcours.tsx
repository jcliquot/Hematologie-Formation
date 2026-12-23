import { useState } from 'react'
import { repo, concerne, uid } from '../data/repo'
import type { Attestation, Parcours, User } from '../domain/types'
import { acquis } from '../domain/stats'
import { Attente, Barre, Champ2, date, Dialogue, ENCADRE, Nombre, useDonnees, useOutils } from '../components/ui'

export function PageParcours({ user }: { user: User }) {
  const estAdmin = user.role === 'admin'
  const { v, erreur, recharger } = useDonnees(async () => ({
    parcours: await repo.parcours(), cas: await repo.casListe(), lectures: await repo.lectures(), attestations: await repo.attestations(), users: estAdmin ? await repo.users() : [user],
  }), [user.id])
  const [edit, setEdit] = useState<Parcours | null>(null)
  const [att, setAtt] = useState<{ a: Attestation; p: Parcours; u: User } | null>(null)
  const { essayer, confirmer } = useOutils()
  if (!v) return <Attente erreur={erreur} />
  const groupes = [...new Set(v.users.map(u => u.groupe).filter(Boolean))].sort()
  const bascule = (l: string[], x: string) => (l.includes(x) ? l.filter(y => y !== x) : [...l, x])
  return (
    <>
      <div className="titre"><h1>Parcours</h1>{estAdmin && <button onClick={() => setEdit({ id: uid(), titre: '', description: '', casIds: [], seuil: 70, limite: '', userIds: [], groupes: [] })}>Créer un parcours</button>}</div>
      {!v.parcours.length && <p className="doux">{estAdmin ? 'Regroupez des cas en parcours pour suivre une habilitation.' : 'Aucun parcours ne vous est attribué pour le moment.'}</p>}
      {v.parcours.map(p => {
        const retard = p.limite && p.limite < new Date().toLocaleDateString('sv-SE')
        const inscrits = v.users.filter(u => u.actif && concerne(p, u))
        return <section key={p.id} className="parcours"><div className="titre"><div><h2>{p.titre}</h2><p>{p.description}</p><p className="doux">Score demandé : {p.seuil} sur chaque cas, sans erreur critique.{p.limite && <> À terminer avant le {date(p.limite)}{retard && ' (date dépassée)'}.</>}</p></div>
          {estAdmin && <div className="actions"><button className="second" onClick={() => setEdit(p)}>Modifier</button><button className="discret" onClick={async () => { if (await confirmer({ titre: 'Supprimer ce parcours ?', texte: `« ${p.titre} » sera retiré. Les cas et les lectures sont conservés.`, ok: 'Supprimer le parcours' })) { await essayer(() => repo.supprimerParcours(p.id), 'Parcours supprimé.'); recharger() } }}>Supprimer</button></div>}</div>
          {estAdmin ? (inscrits.length ? <table className="tableau"><thead><tr><th>Formé</th><th>Cas réussis</th><th>Attestation</th></tr></thead><tbody>{inscrits.map(u => {
            const n = acquis(p, v.lectures, u.id).length, a = v.attestations.find(x => x.parcoursId === p.id && x.userId === u.id)
            return <tr key={u.id}><td data-l="Formé"><a href={`#formes-${u.id}`}>{u.prenom} {u.nom}</a></td><td data-l="Cas réussis"><div className="avance"><Barre v={n} max={p.casIds.length} nom="Cas réussis" />{n}/{p.casIds.length}</div></td><td data-l="Attestation">
              {a ? <><button className="discret" onClick={() => setAtt({ a, p, u })}>Délivrée le {date(a.le)}</button><button className="discret" onClick={async () => { if (await confirmer({ titre: "Retirer l'attestation ?", texte: `${u.prenom} ${u.nom} n'aura plus accès à cette attestation.`, ok: "Retirer l'attestation" })) { await essayer(() => repo.retirerAttestation(a.id)); recharger() } }}>Retirer</button></>
                : p.casIds.length > 0 && n === p.casIds.length ? <button onClick={async () => { await essayer(() => repo.delivrer(p.id, u.id), 'Attestation délivrée.'); recharger() }}>Délivrer</button> : <span className="doux">Parcours en cours</span>}</td></tr>
          })}</tbody></table> : <p className="doux">Aucun formé inscrit.</p>)
            : <><ul className="liste">{p.casIds.map(id => { const c = v.cas.find(x => x.id === id), ok = acquis(p, v.lectures, user.id).includes(id); return c && <li key={id}><a href={`#cas-${id}`}><span><b>{c.titre}</b><small>Lame {c.lame} · {c.niveau}</small></span><span className={'etat ' + (ok ? 'bon' : '')}>{ok ? '✓ Réussi' : 'À réussir'}</span></a></li> })}</ul>
              {v.attestations.filter(a => a.parcoursId === p.id).map(a => <button key={a.id} onClick={() => setAtt({ a, p, u: user })}>Voir mon attestation</button>)}</>}
        </section>
      })}
      {edit && <Dialogue titre={edit.titre || 'Nouveau parcours'} fermer={() => setEdit(null)} large><form onSubmit={async e => { e.preventDefault(); if (await essayer(async () => { if (!edit.casIds.length) throw new Error('Choisissez au moins un cas.'); await repo.enregistrerParcours(edit) }, 'Parcours enregistré.')) { setEdit(null); recharger() } }}>
        <Champ2 label="Titre"><input id="pa-titre" required value={edit.titre} onChange={e => setEdit({ ...edit, titre: e.target.value })} /></Champ2>
        <Champ2 label="Description"><textarea id="pa-desc" rows={2} value={edit.description} onChange={e => setEdit({ ...edit, description: e.target.value })} /></Champ2>
        <div className="grille"><Champ2 label="Score minimal sur 100"><Nombre id="pa-seuil" v={edit.seuil} set={n => setEdit({ ...edit, seuil: Math.min(100, n ?? 0) })} /></Champ2><Champ2 label="Date limite (facultatif)"><input id="pa-limite" type="date" value={edit.limite} onChange={e => setEdit({ ...edit, limite: e.target.value })} /></Champ2></div>
        <div className="choix"><fieldset><legend>Cas publiés</legend>{v.cas.filter(c => c.statut === 'publie' || edit.casIds.includes(c.id)).map(c => <label key={c.id} className="case"><input type="checkbox" checked={edit.casIds.includes(c.id)} onChange={() => setEdit({ ...edit, casIds: bascule(edit.casIds, c.id) })} /><span>{c.lame} · {c.titre}</span></label>)}</fieldset>
          <fieldset><legend>Groupes inscrits</legend>{groupes.map(g => <label key={g} className="case"><input type="checkbox" checked={edit.groupes.includes(g)} onChange={() => setEdit({ ...edit, groupes: bascule(edit.groupes, g) })} /><span>{g}</span></label>)}{!groupes.length && <p className="doux">Aucun groupe.</p>}</fieldset>
          <fieldset><legend>Formés inscrits en plus</legend>{v.users.filter(u => u.role === 'forme' && u.actif).map(u => <label key={u.id} className="case"><input type="checkbox" checked={edit.userIds.includes(u.id)} onChange={() => setEdit({ ...edit, userIds: bascule(edit.userIds, u.id) })} /><span>{u.prenom} {u.nom}</span></label>)}</fieldset></div>
        <div className="actions"><button>Enregistrer le parcours</button></div></form></Dialogue>}
      {att && <Dialogue titre="Attestation" fermer={() => setAtt(null)} large><div className="attestation"><p>Attestation de formation interne</p><h3>{att.u.prenom} {att.u.nom}</h3><p>{att.u.profil}</p><p>a terminé le parcours</p><h4>{att.p.titre}</h4><p>{att.p.casIds.length} lames lues, score d'au moins {att.p.seuil} sur 100 ou validation du responsable pour chacune.</p><footer><span>Délivrée le {date(att.a.le)}</span><span>{att.a.par}<br />Responsable de la formation</span></footer></div>
        <div className="actions">{ENCADRE ? <p className="doux">L'impression sera disponible sur le site hébergé.</p> : <button onClick={() => window.print()}>Imprimer ou enregistrer en PDF</button>}</div></Dialogue>}
    </>
  )
}
