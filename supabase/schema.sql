-- Hématologie Formation : schéma pour Supabase (PostgreSQL + Auth).
-- À exécuter une fois dans l'éditeur SQL d'un projet neuf.
-- Règle centrale : un apprenant ne peut lire un corrigé qu'après avoir rendu sa lecture.

create table public.profils (
  id uuid primary key references auth.users on delete restrict,
  prenom text not null, nom text not null, email text not null unique,
  role text not null default 'forme' check (role in ('admin', 'forme')),
  profil text not null default '', groupe text not null default '',
  actif boolean not null default true, touches jsonb, cree_le timestamptz not null default now()
);
create table public.cas (
  id uuid primary key default gen_random_uuid(),
  lame text not null, titre text not null,
  niveau text not null check (niveau in ('Débutant', 'Intermédiaire', 'Avancé')),
  sexe text not null check (sexe in ('F', 'H')), age int not null check (age >= 0),
  age_unite text not null default 'ans' check (age_unite in ('ans', 'mois', 'jours')),
  contexte text not null default '', cible int not null default 100 check (cible > 0),
  nfs jsonb not null default '{}', flags jsonb not null default '[]', graphs jsonb not null default '[]',
  statut text not null default 'brouillon' check (statut in ('brouillon', 'publie', 'archive')),
  cree_le timestamptz not null default now(), maj_le timestamptz not null default now()
);
create unique index cas_lame_unique on public.cas (lower(trim(lame)));
create table public.corriges (
  cas_id uuid primary key references public.cas on delete cascade,
  diagnostic text not null default '', formule jsonb not null default '{}', nrbc numeric not null default 0,
  morpho jsonb not null default '[]', conclusion text not null default '', points_cles text not null default '',
  biologiste boolean not null default false, -- lame à montrer au biologiste
  photos jsonb not null default '[]'
);
create table public.lectures (
  id uuid primary key default gen_random_uuid(),
  cas_id uuid not null references public.cas on delete restrict,
  user_id uuid not null default auth.uid() references public.profils on delete restrict,
  statut text not null default 'en_cours' check (statut in ('en_cours', 'rendu')),
  comptes jsonb not null default '{}', nrbc int not null default 0 check (nrbc >= 0),
  morpho jsonb not null default '[]', conclusion text not null default '',
  biologiste boolean not null default false,
  debut timestamptz not null default now(), rendu timestamptz,
  corrige jsonb, avis jsonb, avis_lu boolean not null default false
);
create unique index une_lecture_en_cours on public.lectures (cas_id, user_id) where statut = 'en_cours';
create index lectures_user on public.lectures (user_id);
create table public.parcours (
  id uuid primary key default gen_random_uuid(),
  titre text not null, description text not null default '', cas_ids uuid[] not null default '{}',
  limite date,
  user_ids uuid[] not null default '{}', groupes text[] not null default '{}'
);
create table public.attestations (
  id uuid primary key default gen_random_uuid(),
  parcours_id uuid not null references public.parcours on delete restrict,
  user_id uuid not null references public.profils on delete restrict,
  le timestamptz not null default now(), par text not null, unique (parcours_id, user_id)
);
create table public.fiches (
  id uuid primary key default gen_random_uuid(),
  nom text not null, categorie text not null check (categorie in ('Leucocytes', 'Hématies', 'Plaquettes')),
  dessin text not null default 'autre', resume text not null default '',
  criteres jsonb not null default '[]', pieges text not null default '', photos jsonb not null default '[]'
);
create table public.reglages (cle text primary key, valeur jsonb not null);

-- ---------- Aides (security definer : évitent les règles récursives) ----------
create function public.est_actif() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.profils where id = auth.uid() and actif) $$;
create function public.est_admin() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.profils where id = auth.uid() and actif and role = 'admin') $$;
create function public.a_ouvert(c uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select public.est_actif() and exists (select 1 from public.lectures where cas_id = c and user_id = auth.uid()) $$;
create function public.a_rendu(c uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select public.est_actif() and exists (select 1 from public.lectures where cas_id = c and user_id = auth.uid() and statut = 'rendu') $$;
create function public.est_publie(c uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.cas where id = c and statut = 'publie') $$;
create function public.mon_groupe() returns text language sql stable security definer set search_path = '' as
$$ select groupe from public.profils where id = auth.uid() and actif $$;

-- ---------- Règles d'accès ----------
alter table public.profils enable row level security;
alter table public.cas enable row level security;
alter table public.corriges enable row level security;
alter table public.lectures enable row level security;
alter table public.parcours enable row level security;
alter table public.attestations enable row level security;
alter table public.fiches enable row level security;
alter table public.reglages enable row level security;

create policy admin_tout on public.profils to authenticated using (public.est_admin()) with check (public.est_admin());
create policy admin_tout on public.cas to authenticated using (public.est_admin()) with check (public.est_admin());
create policy admin_tout on public.corriges to authenticated using (public.est_admin()) with check (public.est_admin());
create policy admin_tout on public.parcours to authenticated using (public.est_admin()) with check (public.est_admin());
create policy admin_tout on public.attestations to authenticated using (public.est_admin()) with check (public.est_admin());
create policy admin_tout on public.fiches to authenticated using (public.est_admin()) with check (public.est_admin());
create policy admin_tout on public.reglages to authenticated using (public.est_admin()) with check (public.est_admin());

create policy soi on public.profils for select to authenticated using (id = auth.uid());
create policy lire on public.cas for select to authenticated using (public.est_actif() and (statut = 'publie' or public.a_ouvert(id)));
create policy apres_rendu on public.corriges for select to authenticated using (public.a_rendu(cas_id));
create policy inscrit on public.parcours for select to authenticated
  using (public.est_actif() and (auth.uid() = any (user_ids) or (public.mon_groupe() <> '' and public.mon_groupe() = any (groupes))));
create policy les_miennes on public.attestations for select to authenticated using (public.est_actif() and user_id = auth.uid());
create policy lire on public.fiches for select to authenticated using (public.est_actif());
create policy lire on public.reglages for select to authenticated using (public.est_actif());

create policy lire on public.lectures for select to authenticated
  using (public.est_admin() or (public.est_actif() and user_id = auth.uid()));
create policy commencer on public.lectures for insert to authenticated
  with check (public.est_actif() and user_id = auth.uid() and public.est_publie(cas_id)
    and statut = 'en_cours' and rendu is null and corrige is null and avis is null);
create policy modifier on public.lectures for update to authenticated
  using (public.est_actif() and user_id = auth.uid() and statut = 'en_cours')
  with check (user_id = auth.uid() and statut = 'en_cours' and rendu is null and corrige is null and avis is null);
-- L'apprenant ne peut écrire que le contenu de sa lecture ; ni la date de début, ni le cas.
revoke insert, update, delete on public.lectures from authenticated, anon;
grant insert (cas_id, user_id) on public.lectures to authenticated;
grant update (comptes, nrbc, morpho, conclusion, biologiste) on public.lectures to authenticated;

-- ---------- Actions ----------
create function public.rendre_lecture(l uuid) returns public.lectures language plpgsql security definer set search_path = '' as $$
declare r public.lectures;
begin
  if not public.est_actif() then raise exception 'Compte inactif'; end if;
  update public.lectures x set statut = 'rendu', rendu = now(),
    corrige = (select to_jsonb(c) - 'photos' - 'cas_id' from public.corriges c where c.cas_id = x.cas_id)
  where x.id = l and x.user_id = auth.uid() and x.statut = 'en_cours'
    and exists (select 1 from public.corriges c where c.cas_id = x.cas_id)
    -- Au moins une cellule comptée : une lecture vide ne doit pas ouvrir le corrigé.
    and exists (select 1 from jsonb_each_text(x.comptes) e where e.value ~ '^[1-9][0-9]*$')
  returning x.* into r;
  if r.id is null then raise exception 'Lecture introuvable, vide ou déjà rendue'; end if;
  return r;
end $$;
create function public.donner_avis(l uuid, verdict text, commentaire text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.est_admin() then raise exception 'Réservé à l''administrateur'; end if;
  if verdict is null or verdict not in ('valide', 'a_refaire') then raise exception 'Verdict inconnu'; end if;
  update public.lectures set avis_lu = false, avis = jsonb_build_object('verdict', verdict, 'commentaire', coalesce(commentaire, ''),
    'par', (select prenom || ' ' || nom from public.profils where id = auth.uid()), 'le', now())
  where id = l and statut = 'rendu';
  if not found then raise exception 'Lecture introuvable ou non rendue'; end if;
end $$;
create function public.marquer_lu(l uuid) returns void language sql security definer set search_path = '' as
$$ update public.lectures set avis_lu = true where id = l and user_id = auth.uid() and avis is not null $$;
create function public.enregistrer_touches(t jsonb) returns void language sql security definer set search_path = '' as
$$ update public.profils set touches = t where id = auth.uid() and actif $$;

revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
