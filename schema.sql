-- ============================================================================
-- Self-Hostable Supabase Schema Export (Schema Only - Zero Table Data)
-- ============================================================================
-- Paste and run this file in a fresh Supabase project's SQL Editor to recreate
-- all tables, constraints, indexes, views, functions, triggers, RLS policies,
-- and column-level grants.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Extensions & Private Schema
-- ----------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";

CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 2. Sequences
-- ----------------------------------------------------------------------------
CREATE SEQUENCE IF NOT EXISTS public.user_stats_id_seq;

-- ----------------------------------------------------------------------------
-- 3. Tables (Ordered by Foreign Key Dependencies)
-- ----------------------------------------------------------------------------

-- Tier 1: Core user & organization tables
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid NOT NULL,
  username text NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT profiles_pkey PRIMARY KEY (id),
  CONSTRAINT profiles_username_key UNIQUE (username),
  CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.organizations (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT organizations_pkey PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS public.user_settings (
  user_id uuid NOT NULL,
  settings jsonb NOT NULL DEFAULT '{"account": {"marketingEmails": false, "emailNotifications": true}, "appearance": {"theme": "system", "accent": "blue", "fontSize": "medium", "reducedMotion": false}, "accessibility": {"highContrast": false, "screenReader": false}, "publicProfile": {"isVisible": true, "showAvatar": true, "showDisplayName": true}}'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT user_settings_pkey PRIMARY KEY (user_id),
  CONSTRAINT settings_must_be_object CHECK (jsonb_typeof(settings) = 'object'::text),
  CONSTRAINT user_settings_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.user_stats (
  id bigint NOT NULL DEFAULT nextval('public.user_stats_id_seq'::regclass),
  user_id uuid,
  stat_name text NOT NULL,
  stat_value integer NOT NULL DEFAULT 0,
  CONSTRAINT user_stats_pkey PRIMARY KEY (id),
  CONSTRAINT user_stats_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

ALTER SEQUENCE public.user_stats_id_seq OWNED BY public.user_stats.id;

-- Tier 2: Organization members, audit logs, and projects
CREATE TABLE IF NOT EXISTS public.organization_members (
  organization_id uuid NOT NULL,
  user_id uuid NOT NULL,
  role text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT organization_members_pkey PRIMARY KEY (organization_id, user_id),
  CONSTRAINT organization_members_role_check CHECK (role = ANY (ARRAY['founder'::text, 'owner'::text, 'admin'::text, 'developer'::text, 'member'::text])),
  CONSTRAINT organization_members_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE,
  CONSTRAINT organization_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  organization_id uuid,
  actor_user_id uuid,
  action text NOT NULL,
  target_type text NOT NULL,
  target_id text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT audit_logs_pkey PRIMARY KEY (id),
  CONSTRAINT audit_logs_actor_user_id_fkey FOREIGN KEY (actor_user_id) REFERENCES auth.users(id),
  CONSTRAINT audit_logs_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id)
);

CREATE TABLE IF NOT EXISTS public.projects (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL,
  slug text NOT NULL,
  name text NOT NULL,
  client_id text,
  client_secret_hash text,
  redirect_uris text[] NOT NULL DEFAULT '{}'::text[],
  enabled boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  description text NOT NULL DEFAULT ''::text,
  project_type text NOT NULL DEFAULT 'oss'::text,
  repo_url text,
  approval_status text NOT NULL DEFAULT 'approved'::text,
  deleted_at timestamp with time zone,
  deleted_by uuid,
  image_url text,
  CONSTRAINT games_pkey PRIMARY KEY (id),
  CONSTRAINT games_client_id_key UNIQUE (client_id),
  CONSTRAINT games_slug_key UNIQUE (slug),
  CONSTRAINT projects_approval_status_check CHECK (approval_status = ANY (ARRAY['pending'::text, 'approved'::text, 'rejected'::text])),
  CONSTRAINT games_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id),
  CONSTRAINT projects_deleted_by_fkey FOREIGN KEY (deleted_by) REFERENCES public.profiles(id) ON DELETE SET NULL
);

-- Tier 3: Docs, forum threads, subscriptions, and notifications
CREATE TABLE IF NOT EXISTS public.project_docs (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  slug text NOT NULL,
  title text NOT NULL,
  summary text NOT NULL DEFAULT ''::text,
  section text NOT NULL DEFAULT 'Getting Started'::text,
  content text NOT NULL DEFAULT ''::text,
  sort_order integer NOT NULL DEFAULT 0,
  published boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT product_docs_pkey PRIMARY KEY (id),
  CONSTRAINT product_docs_game_id_slug_key UNIQUE (project_id, slug),
  CONSTRAINT product_docs_game_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.forum_threads (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid,
  author_id uuid NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  category text NOT NULL DEFAULT 'support'::text,
  status text NOT NULL DEFAULT 'open'::text,
  is_pinned boolean NOT NULL DEFAULT false,
  upvotes_count integer NOT NULL DEFAULT 0,
  replies_count integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  deleted_at timestamp with time zone,
  deleted_by uuid,
  CONSTRAINT forum_threads_pkey PRIMARY KEY (id),
  CONSTRAINT forum_threads_category_check CHECK (category = ANY (ARRAY['support'::text, 'bug'::text, 'feature'::text, 'discussion'::text, 'announcement'::text])),
  CONSTRAINT forum_threads_status_check CHECK (status = ANY (ARRAY['open'::text, 'solved'::text, 'closed'::text])),
  CONSTRAINT forum_threads_author_id_fkey FOREIGN KEY (author_id) REFERENCES public.profiles(id) ON DELETE CASCADE,
  CONSTRAINT forum_threads_deleted_by_fkey FOREIGN KEY (deleted_by) REFERENCES public.profiles(id) ON DELETE SET NULL,
  CONSTRAINT forum_threads_game_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS public.topic_subscriptions (
  user_id uuid NOT NULL,
  project_id uuid NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT topic_subscriptions_pkey PRIMARY KEY (user_id, project_id),
  CONSTRAINT topic_subscriptions_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE,
  CONSTRAINT topic_subscriptions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.user_notifications (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  organization_id uuid,
  project_id uuid,
  type text NOT NULL DEFAULT 'system'::text,
  title text NOT NULL,
  body text NOT NULL DEFAULT ''::text,
  link text,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT user_notifications_pkey PRIMARY KEY (id),
  CONSTRAINT user_notifications_type_check CHECK (type = ANY (ARRAY['announcement'::text, 'project_created'::text, 'doc_published'::text, 'system'::text])),
  CONSTRAINT user_notifications_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE SET NULL,
  CONSTRAINT user_notifications_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE SET NULL,
  CONSTRAINT user_notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE
);

-- Tier 4: Forum replies
CREATE TABLE IF NOT EXISTS public.forum_replies (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  thread_id uuid NOT NULL,
  parent_id uuid,
  author_id uuid NOT NULL,
  body text NOT NULL,
  is_solution boolean NOT NULL DEFAULT false,
  upvotes_count integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT forum_replies_pkey PRIMARY KEY (id),
  CONSTRAINT forum_replies_author_id_fkey FOREIGN KEY (author_id) REFERENCES public.profiles(id) ON DELETE CASCADE,
  CONSTRAINT forum_replies_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES public.forum_replies(id) ON DELETE CASCADE,
  CONSTRAINT forum_replies_thread_id_fkey FOREIGN KEY (thread_id) REFERENCES public.forum_threads(id) ON DELETE CASCADE
);

-- Tier 5: Forum votes
CREATE TABLE IF NOT EXISTS public.forum_votes (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  thread_id uuid,
  reply_id uuid,
  value smallint NOT NULL DEFAULT 1,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT forum_votes_pkey PRIMARY KEY (id),
  CONSTRAINT forum_votes_user_reply_unique UNIQUE (user_id, reply_id),
  CONSTRAINT forum_votes_user_thread_unique UNIQUE (user_id, thread_id),
  CONSTRAINT forum_votes_target_check CHECK (((thread_id IS NOT NULL) AND (reply_id IS NULL)) OR ((thread_id IS NULL) AND (reply_id IS NOT NULL))),
  CONSTRAINT forum_votes_value_check CHECK (value = ANY (ARRAY[1, '-1'::integer])),
  CONSTRAINT forum_votes_reply_id_fkey FOREIGN KEY (reply_id) REFERENCES public.forum_replies(id) ON DELETE CASCADE,
  CONSTRAINT forum_votes_thread_id_fkey FOREIGN KEY (thread_id) REFERENCES public.forum_threads(id) ON DELETE CASCADE,
  CONSTRAINT forum_votes_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE
);

-- ----------------------------------------------------------------------------
-- 4. Indexes
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_forum_replies_thread_id
  ON public.forum_replies USING btree (thread_id, created_at);

CREATE INDEX IF NOT EXISTS idx_forum_threads_created_at
  ON public.forum_threads USING btree (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_forum_threads_project_id
  ON public.forum_threads USING btree (project_id);

CREATE INDEX IF NOT EXISTS idx_forum_threads_upvotes
  ON public.forum_threads USING btree (upvotes_count DESC);

CREATE INDEX IF NOT EXISTS idx_project_docs_project_order
  ON public.project_docs USING btree (project_id, sort_order, created_at);

CREATE INDEX IF NOT EXISTS idx_topic_subscriptions_project
  ON public.topic_subscriptions USING btree (project_id);

CREATE INDEX IF NOT EXISTS idx_user_notifications_user_created
  ON public.user_notifications USING btree (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_user_notifications_user_unread
  ON public.user_notifications USING btree (user_id, is_read)
  WHERE (is_read = false);

-- ----------------------------------------------------------------------------
-- 5. Views
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.project_public_info
WITH (security_invoker = true) AS
SELECT
  p.id,
  p.organization_id,
  o.name AS organization_name,
  p.slug,
  p.name,
  p.client_id,
  p.redirect_uris,
  p.enabled,
  p.created_at,
  p.description,
  p.project_type,
  p.repo_url,
  p.image_url
FROM public.projects p
LEFT JOIN public.organizations o ON o.id = p.organization_id
WHERE p.enabled = true
  AND p.approval_status = 'approved'::text
  AND p.deleted_at IS NULL;

-- ----------------------------------------------------------------------------
-- 6. Private Helper Functions (Referenced by RLS Policies)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION private.is_org_member(p_org_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  select exists (
    select 1
    from public.organization_members om
    where om.organization_id = p_org_id
      and om.user_id = auth.uid()
  );
$function$;

CREATE OR REPLACE FUNCTION private.has_org_role(p_org_id uuid, p_roles text[])
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  select exists (
    select 1
    from public.organization_members om
    where om.organization_id = p_org_id
      and om.user_id = auth.uid()
      and lower(om.role) = any(p_roles)
  );
$function$;

REVOKE ALL ON FUNCTION private.is_org_member(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.is_org_member(uuid) TO authenticated, service_role;

REVOKE ALL ON FUNCTION private.has_org_role(uuid, text[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.has_org_role(uuid, text[]) TO authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 7. Public Functions & RPCs
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_porosive_member(
  p_roles text[] DEFAULT ARRAY['founder'::text, 'owner'::text, 'admin'::text, 'developer'::text, 'member'::text]
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  select exists (
    select 1
    from public.organization_members om
    join public.organizations o on o.id = om.organization_id
    where om.user_id = auth.uid()
      and lower(o.name) = 'porosive'
      and lower(om.role) = any(p_roles)
  );
$function$;

CREATE OR REPLACE FUNCTION public.is_porosive_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  select public.is_porosive_member(array['founder', 'owner', 'admin']);
$function$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  insert into public.profiles (id, username)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', '')
  );
  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION public.create_default_user_settings()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
begin
  insert into public.user_settings (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION public.set_user_setting(
  section_name text,
  setting_name text,
  setting_value jsonb
)
RETURNS void
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  if section_name not in (
    'appearance',
    'accessibility',
    'account',
    'publicProfile'
  ) then
    raise exception 'Invalid settings section';
  end if;

  update public.user_settings
  set
    settings = jsonb_set(
      settings,
      array[section_name, setting_name],
      setting_value,
      true
    ),
    updated_at = now()
  where user_id = auth.uid();

  if not found then
    raise exception 'User settings row not found';
  end if;
end;
$function$;

CREATE OR REPLACE FUNCTION public.soft_delete_forum_thread()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
begin
  if old.deleted_at is null then
    update public.forum_threads
      set deleted_at = now(),
          deleted_by = auth.uid()
      where id = old.id;
    return null;
  end if;
  return old;
end;
$function$;

CREATE OR REPLACE FUNCTION public.sync_forum_votes_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
declare
  v_delta integer;
  v_thread_id uuid;
  v_reply_id uuid;
begin
  if tg_op = 'INSERT' then
    v_delta := new.value;
    v_thread_id := new.thread_id;
    v_reply_id := new.reply_id;
  elsif tg_op = 'DELETE' then
    v_delta := -old.value;
    v_thread_id := old.thread_id;
    v_reply_id := old.reply_id;
  elsif tg_op = 'UPDATE' then
    v_delta := new.value - old.value;
    v_thread_id := new.thread_id;
    v_reply_id := new.reply_id;
  end if;

  if v_thread_id is not null then
    update public.forum_threads
      set upvotes_count = upvotes_count + v_delta
      where id = v_thread_id;
  elsif v_reply_id is not null then
    update public.forum_replies
      set upvotes_count = upvotes_count + v_delta
      where id = v_reply_id;
  end if;

  return coalesce(new, old);
end;
$function$;

CREATE OR REPLACE FUNCTION public.sync_thread_replies_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
begin
  if tg_op = 'INSERT' then
    update public.forum_threads
      set replies_count = replies_count + 1,
          updated_at = now()
      where id = new.thread_id;
    return new;
  elsif tg_op = 'DELETE' then
    update public.forum_threads
      set replies_count = greatest(0, replies_count - 1)
      where id = old.thread_id;
    return old;
  end if;
  return null;
end;
$function$;

CREATE OR REPLACE FUNCTION public.handle_project_docs_audit_and_notify()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
declare
  v_org_id uuid;
  v_proj_name text;
  v_proj_slug text;
  v_action text;
  v_doc_id uuid;
  v_doc_title text;
  v_doc_slug text;
  v_should_notify boolean := false;
begin
  if tg_op = 'DELETE' then
    select organization_id, name, slug into v_org_id, v_proj_name, v_proj_slug from public.projects where id = old.project_id;
    v_action := 'doc.deleted';
    v_doc_id := old.id;
    v_doc_title := old.title;
    v_doc_slug := old.slug;
  else
    select organization_id, name, slug into v_org_id, v_proj_name, v_proj_slug from public.projects where id = new.project_id;
    v_doc_id := new.id;
    v_doc_title := new.title;
    v_doc_slug := new.slug;
    if tg_op = 'INSERT' then
      v_action := case when new.published then 'doc.published' else 'doc.created' end;
      v_should_notify := new.published;
    else
      v_action := case when new.published and not old.published then 'doc.published' else 'doc.updated' end;
      v_should_notify := new.published and not old.published;
    end if;
  end if;

  if v_org_id is not null then
    insert into public.audit_logs (organization_id, actor_user_id, action, target_type, target_id, metadata)
    values (v_org_id, auth.uid(), v_action, 'project_doc', v_doc_id::text, jsonb_build_object('project_slug', v_proj_slug, 'doc_slug', v_doc_slug, 'title', v_doc_title));
  end if;

  if v_should_notify and v_org_id is not null then
    insert into public.user_notifications (user_id, organization_id, project_id, type, title, body, link)
    select distinct
      recipient_id,
      v_org_id,
      new.project_id,
      'doc_published',
      v_proj_name || ' docs: ' || v_doc_title,
      coalesce(nullif(trim(new.summary), ''), 'New documentation article published.'),
      '/help/' || v_proj_slug || '?article=' || v_doc_slug
    from (
      select ts.user_id as recipient_id from public.topic_subscriptions ts where ts.project_id = new.project_id
      union
      select om.user_id as recipient_id from public.organization_members om where om.organization_id = v_org_id
    ) recipients
    where recipient_id is distinct from auth.uid();
  end if;

  return coalesce(new, old);
end;
$function$;

CREATE OR REPLACE FUNCTION public.admin_create_organization(
  p_name text,
  p_founder_username text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
declare
  v_founder_id uuid;
  v_org_id uuid;
  v_clean_name text := trim(p_name);
begin
  if not public.is_porosive_admin() then
    raise exception 'Only POROSIVE admins or founders can create organizations' using errcode = '42501';
  end if;
  if v_clean_name = '' then
    raise exception 'Organization name is required';
  end if;
  select id into v_founder_id
  from public.profiles
  where lower(username) = lower(trim(p_founder_username))
  limit 1;
  if v_founder_id is null then
    raise exception 'Founder username not found in profiles';
  end if;
  insert into public.organizations (name)
  values (v_clean_name)
  returning id into v_org_id;
  insert into public.organization_members (organization_id, user_id, role)
  values (v_org_id, v_founder_id, 'founder');
  insert into public.audit_logs (organization_id, actor_user_id, action, target_type, target_id, metadata)
  values (v_org_id, auth.uid(), 'organization.created', 'organization', v_org_id::text, jsonb_build_object('name', v_clean_name, 'founder_id', v_founder_id));
  return v_org_id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.admin_list_all_projects()
RETURNS TABLE(
  id uuid,
  organization_id uuid,
  organization_name text,
  slug text,
  name text,
  description text,
  project_type text,
  repo_url text,
  image_url text,
  enabled boolean,
  approval_status text,
  deleted_at timestamp with time zone,
  deleted_by_username text,
  created_at timestamp with time zone
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
begin
  if not public.is_porosive_member() then
    raise exception 'POROSIVE membership required' using errcode = '42501';
  end if;
  return query
  select
    p.id,
    p.organization_id,
    o.name as organization_name,
    p.slug,
    p.name,
    p.description,
    p.project_type,
    p.repo_url,
    p.image_url,
    p.enabled,
    p.approval_status,
    p.deleted_at,
    dp.username as deleted_by_username,
    p.created_at
  from public.projects p
  left join public.organizations o on o.id = p.organization_id
  left join public.profiles dp on dp.id = p.deleted_by
  order by
    case when p.approval_status = 'pending' and p.deleted_at is null then 0 else 1 end,
    p.created_at desc;
end;
$function$;

CREATE OR REPLACE FUNCTION public.admin_list_audit_logs(p_limit integer DEFAULT 250)
RETURNS TABLE(
  id uuid,
  organization_id uuid,
  organization_name text,
  actor_user_id uuid,
  actor_username text,
  action text,
  target_type text,
  target_id text,
  metadata jsonb,
  created_at timestamp with time zone
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
begin
  if not public.is_porosive_member() then
    raise exception 'POROSIVE membership required' using errcode = '42501';
  end if;
  return query
  select
    a.id,
    a.organization_id,
    o.name as organization_name,
    a.actor_user_id,
    coalesce(nullif(trim(p.username), ''), 'system') as actor_username,
    a.action,
    a.target_type,
    a.target_id,
    a.metadata,
    a.created_at
  from public.audit_logs a
  left join public.organizations o on o.id = a.organization_id
  left join public.profiles p on p.id = a.actor_user_id
  order by a.created_at desc
  limit greatest(1, least(coalesce(p_limit, 250), 1000));
end;
$function$;

CREATE OR REPLACE FUNCTION public.admin_list_deleted_threads()
RETURNS TABLE(
  id uuid,
  project_id uuid,
  project_name text,
  author_id uuid,
  author_username text,
  title text,
  body text,
  category text,
  status text,
  replies_count integer,
  upvotes_count integer,
  created_at timestamp with time zone,
  deleted_at timestamp with time zone,
  deleted_by_username text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
begin
  if not public.is_porosive_member() then
    raise exception 'POROSIVE membership required' using errcode = '42501';
  end if;
  return query
  select
    t.id,
    t.project_id,
    p.name as project_name,
    t.author_id,
    coalesce(nullif(trim(ap.username), ''), 'member') as author_username,
    t.title,
    t.body,
    t.category,
    t.status,
    t.replies_count,
    t.upvotes_count,
    t.created_at,
    t.deleted_at,
    coalesce(nullif(trim(dp.username), ''), 'unknown') as deleted_by_username
  from public.forum_threads t
  left join public.projects p on p.id = t.project_id
  left join public.profiles ap on ap.id = t.author_id
  left join public.profiles dp on dp.id = t.deleted_by
  where t.deleted_at is not null
  order by t.deleted_at desc;
end;
$function$;

CREATE OR REPLACE FUNCTION public.admin_list_organizations()
RETURNS TABLE(
  id uuid,
  name text,
  created_at timestamp with time zone,
  members_count bigint,
  projects_count bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
begin
  if not public.is_porosive_member() then
    raise exception 'POROSIVE membership required' using errcode = '42501';
  end if;
  return query
  select
    o.id,
    o.name,
    o.created_at,
    (select count(*) from public.organization_members om where om.organization_id = o.id) as members_count,
    (select count(*) from public.projects p where p.organization_id = o.id and p.deleted_at is null) as projects_count
  from public.organizations o
  order by o.created_at desc;
end;
$function$;

CREATE OR REPLACE FUNCTION public.admin_set_project_approval(
  p_project_id uuid,
  p_status text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
declare
  v_org_id uuid;
begin
  if not public.is_porosive_admin() then
    raise exception 'POROSIVE admin or founder role required' using errcode = '42501';
  end if;
  if p_status not in ('approved', 'rejected', 'pending') then
    raise exception 'Invalid approval status';
  end if;
  update public.projects
    set approval_status = p_status,
        enabled = case when p_status = 'approved' then true else enabled end
    where id = p_project_id
    returning organization_id into v_org_id;
  if v_org_id is null then
    raise exception 'Project not found';
  end if;
  insert into public.audit_logs (organization_id, actor_user_id, action, target_type, target_id, metadata)
  values (v_org_id, auth.uid(), 'project.approval.' || p_status, 'project', p_project_id::text, jsonb_build_object('status', p_status));
end;
$function$;

CREATE OR REPLACE FUNCTION public.admin_toggle_project_deleted(
  p_project_id uuid,
  p_delete boolean
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
declare
  v_org_id uuid;
begin
  if not public.is_porosive_member() then
    raise exception 'POROSIVE membership required' using errcode = '42501';
  end if;
  update public.projects
    set deleted_at = case when p_delete then now() else null end,
        deleted_by = case when p_delete then auth.uid() else null end
    where id = p_project_id
    returning organization_id into v_org_id;
  if v_org_id is null then
    raise exception 'Project not found';
  end if;
  insert into public.audit_logs (organization_id, actor_user_id, action, target_type, target_id, metadata)
  values (v_org_id, auth.uid(), case when p_delete then 'project.deleted' else 'project.restored' end, 'project', p_project_id::text, '{}'::jsonb);
end;
$function$;

CREATE OR REPLACE FUNCTION public.admin_toggle_thread_deleted(
  p_thread_id uuid,
  p_delete boolean
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
declare
  v_org_id uuid;
  v_title text;
begin
  if not public.is_porosive_member() then
    raise exception 'POROSIVE membership required' using errcode = '42501';
  end if;
  select p.organization_id, t.title
  into v_org_id, v_title
  from public.forum_threads t
  left join public.projects p on p.id = t.project_id
  where t.id = p_thread_id;
  if v_org_id is null then
    select id into v_org_id from public.organizations where lower(name) = 'porosive' limit 1;
  end if;
  update public.forum_threads
    set deleted_at = case when p_delete then now() else null end,
        deleted_by = case when p_delete then auth.uid() else null end
    where id = p_thread_id;
  insert into public.audit_logs (organization_id, actor_user_id, action, target_type, target_id, metadata)
  values (v_org_id, auth.uid(), case when p_delete then 'thread.deleted' else 'thread.restored' end, 'forum_thread', p_thread_id::text, jsonb_build_object('title', coalesce(v_title, '')));
end;
$function$;

CREATE OR REPLACE FUNCTION public.org_add_member(
  p_org_id uuid,
  p_username text,
  p_role text DEFAULT 'member'::text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
declare
  v_target_user_id uuid;
  v_role text := lower(trim(p_role));
begin
  if not exists (
    select 1 from public.organization_members om
    where om.organization_id = p_org_id
      and om.user_id = auth.uid()
      and lower(om.role) in ('founder', 'owner')
  ) then
    raise exception 'Only the organization founder can add members' using errcode = '42501';
  end if;
  if v_role not in ('admin', 'developer', 'member') then
    raise exception 'Invalid member role';
  end if;
  select id into v_target_user_id
  from public.profiles
  where lower(username) = lower(trim(p_username))
  limit 1;
  if v_target_user_id is null then
    raise exception 'User not found';
  end if;
  insert into public.organization_members (organization_id, user_id, role)
  values (p_org_id, v_target_user_id, v_role)
  on conflict (organization_id, user_id) do update set role = excluded.role;
  insert into public.audit_logs (organization_id, actor_user_id, action, target_type, target_id, metadata)
  values (p_org_id, auth.uid(), 'organization.member_added', 'user', v_target_user_id::text, jsonb_build_object('role', v_role));
end;
$function$;

CREATE OR REPLACE FUNCTION public.org_list_audit_logs(
  p_org_id uuid,
  p_limit integer DEFAULT 150
)
RETURNS TABLE(
  id uuid,
  organization_id uuid,
  organization_name text,
  actor_user_id uuid,
  actor_username text,
  action text,
  target_type text,
  target_id text,
  metadata jsonb,
  created_at timestamp with time zone
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
begin
  if not exists (
    select 1 from public.organization_members om
    where om.organization_id = p_org_id
      and om.user_id = auth.uid()
  ) then
    raise exception 'Organization membership required' using errcode = '42501';
  end if;
  return query
  select
    a.id,
    a.organization_id,
    o.name as organization_name,
    a.actor_user_id,
    coalesce(nullif(trim(p.username), ''), 'system') as actor_username,
    a.action,
    a.target_type,
    a.target_id,
    a.metadata,
    a.created_at
  from public.audit_logs a
  left join public.organizations o on o.id = a.organization_id
  left join public.profiles p on p.id = a.actor_user_id
  where a.organization_id = p_org_id
  order by a.created_at desc
  limit greatest(1, least(coalesce(p_limit, 150), 500));
end;
$function$;

CREATE OR REPLACE FUNCTION public.org_post_announcement(
  p_project_id uuid,
  p_title text,
  p_body text,
  p_is_pinned boolean DEFAULT true
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
declare
  v_org_id uuid;
  v_proj_name text;
  v_proj_slug text;
  v_thread_id uuid;
begin
  select organization_id, name, slug
  into v_org_id, v_proj_name, v_proj_slug
  from public.projects
  where id = p_project_id
    and approval_status = 'approved'
    and deleted_at is null;
  if v_org_id is null then
    raise exception 'Approved project not found';
  end if;
  if not (
    exists (
      select 1 from public.organization_members om
      where om.organization_id = v_org_id
        and om.user_id = auth.uid()
        and lower(om.role) in ('founder', 'owner', 'admin')
    )
    or public.is_porosive_admin()
  ) then
    raise exception 'Only organization founders or admins can post official announcements for this topic' using errcode = '42501';
  end if;
  if trim(p_title) = '' or trim(p_body) = '' then
    raise exception 'Title and body are required';
  end if;

  insert into public.forum_threads (project_id, author_id, title, body, category, status, is_pinned)
  values (p_project_id, auth.uid(), trim(p_title), trim(p_body), 'announcement', 'open', coalesce(p_is_pinned, true))
  returning id into v_thread_id;

  insert into public.audit_logs (organization_id, actor_user_id, action, target_type, target_id, metadata)
  values (v_org_id, auth.uid(), 'announcement.posted', 'forum_thread', v_thread_id::text, jsonb_build_object('project_id', p_project_id, 'project_slug', v_proj_slug, 'title', trim(p_title)));

  -- Notify all subscribed users + org members (deduplicated, excluding author)
  insert into public.user_notifications (user_id, organization_id, project_id, type, title, body, link)
  select distinct
    recipient_id,
    v_org_id,
    p_project_id,
    'announcement',
    v_proj_name || ': ' || trim(p_title),
    left(trim(p_body), 160),
    '/thread/' || v_thread_id::text
  from (
    select ts.user_id as recipient_id from public.topic_subscriptions ts where ts.project_id = p_project_id
    union
    select om.user_id as recipient_id from public.organization_members om where om.organization_id = v_org_id
  ) recipients
  where recipient_id <> auth.uid();

  return v_thread_id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.org_register_project(
  p_org_id uuid,
  p_name text,
  p_slug text,
  p_description text DEFAULT ''::text,
  p_project_type text DEFAULT 'oss'::text,
  p_repo_url text DEFAULT NULL::text,
  p_image_url text DEFAULT NULL::text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
declare
  v_project_id uuid;
  v_org_name text;
  v_clean_slug text := lower(regexp_replace(trim(p_slug), '[^a-z0-9-]+', '-', 'g'));
  v_status text;
begin
  if not exists (
    select 1 from public.organization_members om
    where om.organization_id = p_org_id
      and om.user_id = auth.uid()
      and lower(om.role) in ('founder', 'owner', 'admin')
  ) then
    raise exception 'Only organization founders or admins can register projects' using errcode = '42501';
  end if;
  if trim(p_name) = '' or v_clean_slug = '' then
    raise exception 'Project name and slug are required';
  end if;
  select name into v_org_name from public.organizations where id = p_org_id;
  v_status := case when public.is_porosive_admin() then 'approved' else 'pending' end;
  insert into public.projects (
    organization_id,
    slug,
    name,
    client_id,
    client_secret_hash,
    redirect_uris,
    enabled,
    description,
    project_type,
    repo_url,
    image_url,
    approval_status
  )
  values (
    p_org_id,
    v_clean_slug,
    trim(p_name),
    'prj_' || replace(gen_random_uuid()::text, '-', ''),
    'unassigned',
    '{}'::text[],
    true,
    coalesce(trim(p_description), ''),
    coalesce(nullif(trim(p_project_type), ''), 'oss'),
    nullif(trim(coalesce(p_repo_url, '')), ''),
    nullif(trim(coalesce(p_image_url, '')), ''),
    v_status
  )
  returning id into v_project_id;

  insert into public.audit_logs (organization_id, actor_user_id, action, target_type, target_id, metadata)
  values (p_org_id, auth.uid(), 'project.registered', 'project', v_project_id::text, jsonb_build_object('name', trim(p_name), 'slug', v_clean_slug, 'approval_status', v_status));

  insert into public.user_notifications (user_id, organization_id, project_id, type, title, body, link)
  select
    om.user_id,
    p_org_id,
    v_project_id,
    'project_created',
    coalesce(v_org_name, 'Organization') || ' registered ' || trim(p_name),
    case when v_status = 'approved' then 'Project is live on Help Portal.' else 'Project submitted for POROSIVE approval.' end,
    '/studio'
  from public.organization_members om
  where om.organization_id = p_org_id
    and om.user_id <> auth.uid();

  return v_project_id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.org_remove_member(
  p_org_id uuid,
  p_user_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
begin
  if not exists (
    select 1 from public.organization_members om
    where om.organization_id = p_org_id
      and om.user_id = auth.uid()
      and lower(om.role) in ('founder', 'owner')
  ) then
    raise exception 'Only the organization founder can remove members' using errcode = '42501';
  end if;
  if p_user_id = auth.uid() then
    raise exception 'Founder cannot remove themselves';
  end if;
  delete from public.organization_members
  where organization_id = p_org_id and user_id = p_user_id;
  insert into public.audit_logs (organization_id, actor_user_id, action, target_type, target_id, metadata)
  values (p_org_id, auth.uid(), 'organization.member_removed', 'user', p_user_id::text, '{}'::jsonb);
end;
$function$;

CREATE OR REPLACE FUNCTION public.org_soft_delete_project(p_project_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
declare
  v_org_id uuid;
  v_name text;
begin
  select organization_id, name into v_org_id, v_name from public.projects where id = p_project_id;
  if v_org_id is null then
    raise exception 'Project not found';
  end if;
  if not exists (
    select 1 from public.organization_members om
    where om.organization_id = v_org_id
      and om.user_id = auth.uid()
      and lower(om.role) in ('founder', 'owner', 'admin')
  ) then
    raise exception 'Insufficient permissions' using errcode = '42501';
  end if;
  update public.projects
    set deleted_at = now(),
        deleted_by = auth.uid()
    where id = p_project_id;
  insert into public.audit_logs (organization_id, actor_user_id, action, target_type, target_id, metadata)
  values (v_org_id, auth.uid(), 'project.deleted', 'project', p_project_id::text, jsonb_build_object('name', v_name));
end;
$function$;

CREATE OR REPLACE FUNCTION public.org_update_project(
  p_project_id uuid,
  p_name text,
  p_description text DEFAULT ''::text,
  p_project_type text DEFAULT 'oss'::text,
  p_repo_url text DEFAULT NULL::text,
  p_image_url text DEFAULT NULL::text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
declare
  v_org_id uuid;
begin
  select organization_id into v_org_id from public.projects where id = p_project_id;
  if v_org_id is null then
    raise exception 'Project not found';
  end if;
  if not (
    exists (
      select 1 from public.organization_members om
      where om.organization_id = v_org_id
        and om.user_id = auth.uid()
        and lower(om.role) in ('founder', 'owner', 'admin')
    )
    or public.is_porosive_admin()
  ) then
    raise exception 'Insufficient permissions to edit project' using errcode = '42501';
  end if;
  if trim(p_name) = '' then
    raise exception 'Project name is required';
  end if;
  update public.projects
    set name = trim(p_name),
        description = coalesce(trim(p_description), ''),
        project_type = coalesce(nullif(trim(p_project_type), ''), project_type),
        repo_url = nullif(trim(coalesce(p_repo_url, '')), ''),
        image_url = nullif(trim(coalesce(p_image_url, '')), '')
    where id = p_project_id;
  insert into public.audit_logs (organization_id, actor_user_id, action, target_type, target_id, metadata)
  values (v_org_id, auth.uid(), 'project.updated', 'project', p_project_id::text, jsonb_build_object('name', trim(p_name), 'image_url', nullif(trim(coalesce(p_image_url, '')), '')));
end;
$function$;

-- Function execution permissions
REVOKE ALL ON FUNCTION public.create_default_user_settings() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_default_user_settings() TO service_role;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO service_role;

REVOKE ALL ON FUNCTION public.handle_project_docs_audit_and_notify() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.handle_project_docs_audit_and_notify() TO service_role;

REVOKE ALL ON FUNCTION public.soft_delete_forum_thread() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.soft_delete_forum_thread() TO service_role;

REVOKE ALL ON FUNCTION public.sync_forum_votes_count() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.sync_forum_votes_count() TO service_role;

REVOKE ALL ON FUNCTION public.sync_thread_replies_count() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.sync_thread_replies_count() TO service_role;

REVOKE ALL ON FUNCTION public.admin_create_organization(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_create_organization(text, text) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.admin_list_all_projects() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_list_all_projects() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.admin_list_audit_logs(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_list_audit_logs(integer) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.admin_list_deleted_threads() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_list_deleted_threads() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.admin_list_organizations() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_list_organizations() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.admin_set_project_approval(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_set_project_approval(uuid, text) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.admin_toggle_project_deleted(uuid, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_toggle_project_deleted(uuid, boolean) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.admin_toggle_thread_deleted(uuid, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_toggle_thread_deleted(uuid, boolean) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.org_add_member(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.org_add_member(uuid, text, text) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.org_list_audit_logs(uuid, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.org_list_audit_logs(uuid, integer) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.org_post_announcement(uuid, text, text, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.org_post_announcement(uuid, text, text, boolean) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.org_register_project(uuid, text, text, text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.org_register_project(uuid, text, text, text, text, text, text) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.org_remove_member(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.org_remove_member(uuid, uuid) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.org_soft_delete_project(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.org_soft_delete_project(uuid) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.org_update_project(uuid, text, text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.org_update_project(uuid, text, text, text, text, text) TO authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.is_porosive_member(text[]) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_porosive_admin() TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.set_user_setting(text, text, jsonb) TO anon, authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 8. Triggers
-- ----------------------------------------------------------------------------
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

DROP TRIGGER IF EXISTS on_auth_user_created_settings ON auth.users;
CREATE TRIGGER on_auth_user_created_settings
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.create_default_user_settings();

DROP TRIGGER IF EXISTS trg_sync_thread_replies_count ON public.forum_replies;
CREATE TRIGGER trg_sync_thread_replies_count
  AFTER INSERT OR DELETE ON public.forum_replies
  FOR EACH ROW EXECUTE FUNCTION public.sync_thread_replies_count();

DROP TRIGGER IF EXISTS trg_soft_delete_forum_thread ON public.forum_threads;
CREATE TRIGGER trg_soft_delete_forum_thread
  BEFORE DELETE ON public.forum_threads
  FOR EACH ROW EXECUTE FUNCTION public.soft_delete_forum_thread();

DROP TRIGGER IF EXISTS trg_sync_forum_votes_count ON public.forum_votes;
CREATE TRIGGER trg_sync_forum_votes_count
  AFTER INSERT OR DELETE OR UPDATE ON public.forum_votes
  FOR EACH ROW EXECUTE FUNCTION public.sync_forum_votes_count();

DROP TRIGGER IF EXISTS trg_project_docs_audit_and_notify ON public.project_docs;
CREATE TRIGGER trg_project_docs_audit_and_notify
  AFTER INSERT OR DELETE OR UPDATE ON public.project_docs
  FOR EACH ROW EXECUTE FUNCTION public.handle_project_docs_audit_and_notify();

-- ----------------------------------------------------------------------------
-- 9. Row Level Security (RLS) & Policies
-- ----------------------------------------------------------------------------
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.forum_replies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.forum_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.forum_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_docs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.topic_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_stats ENABLE ROW LEVEL SECURITY;

-- audit_logs
DROP POLICY IF EXISTS "audit_logs_select_org" ON public.audit_logs;
CREATE POLICY "audit_logs_select_org" ON public.audit_logs
  AS PERMISSIVE FOR SELECT TO authenticated
  USING ((organization_id IS NOT NULL) AND (SELECT private.is_org_member(audit_logs.organization_id)));

-- forum_replies
DROP POLICY IF EXISTS "forum_replies_select_public" ON public.forum_replies;
CREATE POLICY "forum_replies_select_public" ON public.forum_replies
  AS PERMISSIVE FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "forum_replies_insert_auth" ON public.forum_replies;
CREATE POLICY "forum_replies_insert_auth" ON public.forum_replies
  AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK (author_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "forum_replies_update_owner_or_thread_author" ON public.forum_replies;
CREATE POLICY "forum_replies_update_owner_or_thread_author" ON public.forum_replies
  AS PERMISSIVE FOR UPDATE TO authenticated
  USING (
    (author_id = (SELECT auth.uid()))
    OR EXISTS (
      SELECT 1 FROM public.forum_threads t
      WHERE t.id = forum_replies.thread_id AND t.author_id = (SELECT auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM public.organization_members om
      WHERE om.user_id = (SELECT auth.uid())
        AND om.role = ANY (ARRAY['owner'::text, 'admin'::text, 'developer'::text])
    )
  );

DROP POLICY IF EXISTS "forum_replies_delete_owner_or_staff" ON public.forum_replies;
CREATE POLICY "forum_replies_delete_owner_or_staff" ON public.forum_replies
  AS PERMISSIVE FOR DELETE TO authenticated
  USING (
    (author_id = (SELECT auth.uid()))
    OR EXISTS (
      SELECT 1 FROM public.organization_members om
      WHERE om.user_id = (SELECT auth.uid())
        AND om.role = ANY (ARRAY['owner'::text, 'admin'::text, 'developer'::text])
    )
  );

-- forum_threads
DROP POLICY IF EXISTS "forum_threads_select_public" ON public.forum_threads;
CREATE POLICY "forum_threads_select_public" ON public.forum_threads
  AS PERMISSIVE FOR SELECT TO anon, authenticated
  USING (deleted_at IS NULL);

DROP POLICY IF EXISTS "forum_threads_insert_auth" ON public.forum_threads;
CREATE POLICY "forum_threads_insert_auth" ON public.forum_threads
  AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK (author_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "forum_threads_update_owner_or_staff" ON public.forum_threads;
CREATE POLICY "forum_threads_update_owner_or_staff" ON public.forum_threads
  AS PERMISSIVE FOR UPDATE TO authenticated
  USING (
    (author_id = (SELECT auth.uid()))
    OR EXISTS (
      SELECT 1 FROM public.organization_members om
      WHERE om.user_id = (SELECT auth.uid())
        AND om.role = ANY (ARRAY['owner'::text, 'admin'::text, 'developer'::text])
    )
  )
  WITH CHECK (
    (author_id = (SELECT auth.uid()))
    OR EXISTS (
      SELECT 1 FROM public.organization_members om
      WHERE om.user_id = (SELECT auth.uid())
        AND om.role = ANY (ARRAY['owner'::text, 'admin'::text, 'developer'::text])
    )
  );

DROP POLICY IF EXISTS "forum_threads_delete_owner_or_staff" ON public.forum_threads;
CREATE POLICY "forum_threads_delete_owner_or_staff" ON public.forum_threads
  AS PERMISSIVE FOR DELETE TO authenticated
  USING (
    (author_id = (SELECT auth.uid()))
    OR EXISTS (
      SELECT 1 FROM public.organization_members om
      WHERE om.user_id = (SELECT auth.uid())
        AND om.role = ANY (ARRAY['owner'::text, 'admin'::text, 'developer'::text])
    )
  );

-- forum_votes
DROP POLICY IF EXISTS "forum_votes_select_own" ON public.forum_votes;
CREATE POLICY "forum_votes_select_own" ON public.forum_votes
  AS PERMISSIVE FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "forum_votes_insert_own" ON public.forum_votes;
CREATE POLICY "forum_votes_insert_own" ON public.forum_votes
  AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "forum_votes_update_own" ON public.forum_votes;
CREATE POLICY "forum_votes_update_own" ON public.forum_votes
  AS PERMISSIVE FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "forum_votes_delete_own" ON public.forum_votes;
CREATE POLICY "forum_votes_delete_own" ON public.forum_votes
  AS PERMISSIVE FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- organization_members
DROP POLICY IF EXISTS "organization_members_select_member" ON public.organization_members;
CREATE POLICY "organization_members_select_member" ON public.organization_members
  AS PERMISSIVE FOR SELECT TO authenticated
  USING ((SELECT private.is_org_member(organization_members.organization_id)));

DROP POLICY IF EXISTS "organization_members_insert_admin" ON public.organization_members;
CREATE POLICY "organization_members_insert_admin" ON public.organization_members
  AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.has_org_role(organization_members.organization_id, ARRAY['owner'::text, 'admin'::text])));

DROP POLICY IF EXISTS "organization_members_update_admin" ON public.organization_members;
CREATE POLICY "organization_members_update_admin" ON public.organization_members
  AS PERMISSIVE FOR UPDATE TO authenticated
  USING ((SELECT private.has_org_role(organization_members.organization_id, ARRAY['owner'::text, 'admin'::text])))
  WITH CHECK ((SELECT private.has_org_role(organization_members.organization_id, ARRAY['owner'::text, 'admin'::text])));

DROP POLICY IF EXISTS "organization_members_delete_admin" ON public.organization_members;
CREATE POLICY "organization_members_delete_admin" ON public.organization_members
  AS PERMISSIVE FOR DELETE TO authenticated
  USING ((SELECT private.has_org_role(organization_members.organization_id, ARRAY['owner'::text, 'admin'::text])));

-- organizations
DROP POLICY IF EXISTS "organizations_select_public" ON public.organizations;
CREATE POLICY "organizations_select_public" ON public.organizations
  AS PERMISSIVE FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "organizations_select_member" ON public.organizations;
CREATE POLICY "organizations_select_member" ON public.organizations
  AS PERMISSIVE FOR SELECT TO authenticated
  USING ((SELECT private.is_org_member(organizations.id)));

DROP POLICY IF EXISTS "organizations_insert_authenticated" ON public.organizations;
CREATE POLICY "organizations_insert_authenticated" ON public.organizations
  AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) IS NOT NULL);

DROP POLICY IF EXISTS "organizations_update_admin" ON public.organizations;
CREATE POLICY "organizations_update_admin" ON public.organizations
  AS PERMISSIVE FOR UPDATE TO authenticated
  USING ((SELECT private.has_org_role(organizations.id, ARRAY['owner'::text, 'admin'::text])))
  WITH CHECK ((SELECT private.has_org_role(organizations.id, ARRAY['owner'::text, 'admin'::text])));

-- profiles
DROP POLICY IF EXISTS "profiles_select_public" ON public.profiles;
CREATE POLICY "profiles_select_public" ON public.profiles
  AS PERMISSIVE FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Users can read own profile" ON public.profiles;
CREATE POLICY "Users can read own profile" ON public.profiles
  AS PERMISSIVE FOR SELECT TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles
  AS PERMISSIVE FOR UPDATE TO authenticated
  USING (auth.uid() = id);

-- project_docs
DROP POLICY IF EXISTS "project_docs_select_public" ON public.project_docs;
CREATE POLICY "project_docs_select_public" ON public.project_docs
  AS PERMISSIVE FOR SELECT TO anon, authenticated
  USING (published = true);

DROP POLICY IF EXISTS "project_docs_manage_org" ON public.project_docs;
CREATE POLICY "project_docs_manage_org" ON public.project_docs
  AS PERMISSIVE FOR ALL TO authenticated
  USING (
    public.is_porosive_member()
    OR EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_docs.project_id
        AND p.approval_status = 'approved'::text
        AND p.deleted_at IS NULL
        AND (SELECT private.has_org_role(p.organization_id, ARRAY['founder'::text, 'owner'::text, 'admin'::text, 'developer'::text]))
    )
  )
  WITH CHECK (
    public.is_porosive_member()
    OR EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_docs.project_id
        AND p.approval_status = 'approved'::text
        AND p.deleted_at IS NULL
        AND (SELECT private.has_org_role(p.organization_id, ARRAY['founder'::text, 'owner'::text, 'admin'::text, 'developer'::text]))
    )
  );

-- projects
DROP POLICY IF EXISTS "projects_select_public_enabled" ON public.projects;
CREATE POLICY "projects_select_public_enabled" ON public.projects
  AS PERMISSIVE FOR SELECT TO anon, authenticated
  USING ((enabled = true) AND (approval_status = 'approved'::text) AND (deleted_at IS NULL));

DROP POLICY IF EXISTS "projects_select_member" ON public.projects;
CREATE POLICY "projects_select_member" ON public.projects
  AS PERMISSIVE FOR SELECT TO authenticated
  USING ((SELECT private.is_org_member(projects.organization_id)));

DROP POLICY IF EXISTS "projects_insert_admin" ON public.projects;
CREATE POLICY "projects_insert_admin" ON public.projects
  AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.has_org_role(projects.organization_id, ARRAY['owner'::text, 'admin'::text])));

DROP POLICY IF EXISTS "projects_update_admin" ON public.projects;
CREATE POLICY "projects_update_admin" ON public.projects
  AS PERMISSIVE FOR UPDATE TO authenticated
  USING ((SELECT private.has_org_role(projects.organization_id, ARRAY['owner'::text, 'admin'::text])))
  WITH CHECK ((SELECT private.has_org_role(projects.organization_id, ARRAY['owner'::text, 'admin'::text])));

DROP POLICY IF EXISTS "projects_delete_admin" ON public.projects;
CREATE POLICY "projects_delete_admin" ON public.projects
  AS PERMISSIVE FOR DELETE TO authenticated
  USING ((SELECT private.has_org_role(projects.organization_id, ARRAY['owner'::text, 'admin'::text])));

-- topic_subscriptions
DROP POLICY IF EXISTS "topic_subscriptions_select_own" ON public.topic_subscriptions;
CREATE POLICY "topic_subscriptions_select_own" ON public.topic_subscriptions
  AS PERMISSIVE FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "topic_subscriptions_insert_own" ON public.topic_subscriptions;
CREATE POLICY "topic_subscriptions_insert_own" ON public.topic_subscriptions
  AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "topic_subscriptions_delete_own" ON public.topic_subscriptions;
CREATE POLICY "topic_subscriptions_delete_own" ON public.topic_subscriptions
  AS PERMISSIVE FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- user_notifications
DROP POLICY IF EXISTS "user_notifications_select_own" ON public.user_notifications;
CREATE POLICY "user_notifications_select_own" ON public.user_notifications
  AS PERMISSIVE FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "user_notifications_update_own" ON public.user_notifications;
CREATE POLICY "user_notifications_update_own" ON public.user_notifications
  AS PERMISSIVE FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "user_notifications_delete_own" ON public.user_notifications;
CREATE POLICY "user_notifications_delete_own" ON public.user_notifications
  AS PERMISSIVE FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- user_settings
DROP POLICY IF EXISTS "Users can read their own settings" ON public.user_settings;
CREATE POLICY "Users can read their own settings" ON public.user_settings
  AS PERMISSIVE FOR SELECT TO public
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own settings" ON public.user_settings;
CREATE POLICY "Users can insert their own settings" ON public.user_settings
  AS PERMISSIVE FOR INSERT TO public
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own settings" ON public.user_settings;
CREATE POLICY "Users can update their own settings" ON public.user_settings
  AS PERMISSIVE FOR UPDATE TO public
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own settings" ON public.user_settings;
CREATE POLICY "Users can delete their own settings" ON public.user_settings
  AS PERMISSIVE FOR DELETE TO public
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_settings_select_own" ON public.user_settings;
CREATE POLICY "user_settings_select_own" ON public.user_settings
  AS PERMISSIVE FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "user_settings_insert_own" ON public.user_settings;
CREATE POLICY "user_settings_insert_own" ON public.user_settings
  AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "user_settings_update_own" ON public.user_settings;
CREATE POLICY "user_settings_update_own" ON public.user_settings
  AS PERMISSIVE FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- user_stats
DROP POLICY IF EXISTS "Users can read own stats" ON public.user_stats;
CREATE POLICY "Users can read own stats" ON public.user_stats
  AS PERMISSIVE FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_stats_select_own" ON public.user_stats;
CREATE POLICY "user_stats_select_own" ON public.user_stats
  AS PERMISSIVE FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "user_stats_insert_own" ON public.user_stats;
CREATE POLICY "user_stats_insert_own" ON public.user_stats
  AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "user_stats_update_own" ON public.user_stats;
CREATE POLICY "user_stats_update_own" ON public.user_stats
  AS PERMISSIVE FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "user_stats_delete_own" ON public.user_stats;
CREATE POLICY "user_stats_delete_own" ON public.user_stats
  AS PERMISSIVE FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- ----------------------------------------------------------------------------
-- 10. Table, View, Sequence & Column-Level Grants
-- ----------------------------------------------------------------------------
GRANT USAGE, SELECT ON SEQUENCE public.user_stats_id_seq TO authenticated, service_role;

GRANT SELECT ON TABLE public.project_public_info TO anon, authenticated, service_role;

-- Protect projects.client_secret_hash from anon/authenticated while allowing
-- security_invoker queries on public.project_public_info
REVOKE SELECT ON TABLE public.projects FROM anon, authenticated;
GRANT SELECT (
  id,
  organization_id,
  slug,
  name,
  client_id,
  redirect_uris,
  enabled,
  created_at,
  description,
  project_type,
  repo_url,
  approval_status,
  deleted_at,
  deleted_by,
  image_url
) ON TABLE public.projects TO anon, authenticated;

REVOKE SELECT ON TABLE public.organizations FROM anon, authenticated;
GRANT SELECT (id, name, created_at) ON TABLE public.organizations TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 11. Optional First-Time Self-Host Bootstrap (Uncomment After First Sign-Up)
-- ----------------------------------------------------------------------------
-- After creating your first account through the app, run the snippet below
-- (replacing YOUR_USERNAME) to bootstrap the root POROSIVE organization and
-- grant yourself founder access to /admin and /studio:
--
-- WITH new_org AS (
--   INSERT INTO public.organizations (name) VALUES ('POROSIVE') RETURNING id
-- )
-- INSERT INTO public.organization_members (organization_id, user_id, role)
-- SELECT new_org.id, p.id, 'founder'
-- FROM new_org, public.profiles p
-- WHERE lower(p.username) = lower('YOUR_USERNAME');