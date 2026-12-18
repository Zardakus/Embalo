-- Esquema inicial do Embalo na nuvem (issue #10).
-- Espelha o banco local (src/db/migracoes.ts). Os ids de trilhas, itens e sessões
-- são UUIDs gerados no aparelho, para a sincronização (#11) ser idempotente.
-- Toda tabela tem RLS: cada usuário só enxerga e altera as próprias linhas.

-- Perfil ------------------------------------------------------------------

create table public.perfis (
  user_id uuid primary key references auth.users (id) on delete cascade,
  meta_semanal_dias smallint not null default 3 check (meta_semanal_dias between 1 and 7),
  entitlement text not null default 'gratis' check (entitlement in ('gratis', 'vitalicio')),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- O perfil nasce com a conta; o app nunca o cria nem o apaga.
create function public.criar_perfil()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.perfis (user_id) values (new.id);
  return new;
end;
$$;

create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function public.criar_perfil();

create function public.marcar_atualizacao()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.atualizado_em = now();
  return new;
end;
$$;

create trigger perfis_atualizado_em
  before update on public.perfis
  for each row execute function public.marcar_atualizacao();

-- Histórico da meta semanal -----------------------------------------------

create table public.historico_meta_semanal (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  semana_inicio date not null,
  meta_dias smallint not null check (meta_dias between 1 and 7),
  primary key (user_id, semana_inicio)
);

-- Trilhas e itens -----------------------------------------------------------

create table public.trilhas (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome text not null check (length(trim(nome)) > 0),
  frequencia_semanal smallint not null default 3 check (frequencia_semanal between 1 and 7),
  meta_minutos smallint check (meta_minutos between 5 and 120),
  status text not null default 'ativa' check (status in ('ativa', 'arquivada')),
  criada_em timestamptz not null,
  -- Alvo das chaves compostas: itens e sessões só apontam para trilhas do mesmo usuário.
  unique (id, user_id)
);

create index trilhas_user_id on public.trilhas (user_id);

create table public.itens (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  trilha_id uuid not null,
  titulo text not null check (length(trim(titulo)) > 0),
  posicao integer not null,
  concluido_manual boolean,
  criado_em timestamptz not null,
  unique (id, user_id),
  foreign key (trilha_id, user_id) references public.trilhas (id, user_id) on delete cascade
);

create index itens_user_id on public.itens (user_id);
create index itens_trilha_posicao on public.itens (trilha_id, posicao);

-- Sessões -----------------------------------------------------------------

create table public.sessoes (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  trilha_id uuid not null,
  item_id uuid,
  inicio timestamptz not null,
  fim timestamptz,
  duracao_seg integer check (duracao_seg >= 0),
  concluiu_item boolean not null default false,
  -- Dia de estudo (vira às 4h, no fuso do aparelho), calculado no app.
  dia_estudo date not null,
  ultima_interacao timestamptz,
  criada_em timestamptz not null,
  check (fim is null or fim >= inicio),
  foreign key (trilha_id, user_id) references public.trilhas (id, user_id),
  -- Apagar o item mantém a sessão no histórico, só sem o item.
  foreign key (item_id, user_id) references public.itens (id, user_id) on delete set null (item_id)
);

create index sessoes_user_dia on public.sessoes (user_id, dia_estudo);
create index sessoes_trilha_id on public.sessoes (trilha_id);
create index sessoes_item_id on public.sessoes (item_id);

-- Lembretes ---------------------------------------------------------------

create table public.lembretes (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  ativo boolean not null default false,
  -- Horários "HH:MM" entre 05:00 e 23:59 (o dia de estudo vira às 4h).
  horario_padrao text not null check (horario_padrao ~ '^(0[5-9]|1[0-9]|2[0-3]):[0-5][0-9]$'),
  -- Sete horários, de segunda a domingo, ou nulo para usar o padrão todo dia.
  horarios_por_dia text[] check (
    horarios_por_dia is null
    or (
      cardinality(horarios_por_dia) = 7
      and array_to_string(horarios_por_dia, ',') ~ '^((0[5-9]|1[0-9]|2[0-3]):[0-5][0-9],){6}(0[5-9]|1[0-9]|2[0-3]):[0-5][0-9]$'
    )
  ),
  ultima_chance_ativa boolean not null default false,
  ultima_chance_horario text not null check (ultima_chance_horario ~ '^(0[5-9]|1[0-9]|2[0-3]):[0-5][0-9]$')
);

-- Row Level Security ------------------------------------------------------

alter table public.perfis enable row level security;
alter table public.historico_meta_semanal enable row level security;
alter table public.trilhas enable row level security;
alter table public.itens enable row level security;
alter table public.sessoes enable row level security;
alter table public.lembretes enable row level security;

-- Perfil: o usuário lê o seu e só muda a meta semanal. O entitlement só muda
-- pelo servidor (compra, depois do MVP).
revoke insert, update, delete on public.perfis from anon, authenticated;
grant update (meta_semanal_dias) on public.perfis to authenticated;

create policy "perfil: ler o próprio" on public.perfis
  for select to authenticated using (user_id = (select auth.uid()));
create policy "perfil: atualizar o próprio" on public.perfis
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Demais tabelas: o dono faz tudo com as próprias linhas.
do $$
declare
  tabela text;
begin
  foreach tabela in array array['historico_meta_semanal', 'trilhas', 'itens', 'sessoes', 'lembretes']
  loop
    execute format(
      'create policy "dono: ler" on public.%I for select to authenticated using (user_id = (select auth.uid()))',
      tabela
    );
    execute format(
      'create policy "dono: inserir" on public.%I for insert to authenticated with check (user_id = (select auth.uid()))',
      tabela
    );
    execute format(
      'create policy "dono: atualizar" on public.%I for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))',
      tabela
    );
    execute format(
      'create policy "dono: apagar" on public.%I for delete to authenticated using (user_id = (select auth.uid()))',
      tabela
    );
  end loop;
end;
$$;

-- Permissões explícitas (projetos novos podem não expor tabelas novas por padrão).
-- Visitantes sem login não acessam nada.
revoke all on public.historico_meta_semanal, public.trilhas, public.itens, public.sessoes, public.lembretes from anon;
revoke all on public.perfis from anon;
grant select, insert, update, delete
  on public.historico_meta_semanal, public.trilhas, public.itens, public.sessoes, public.lembretes
  to authenticated;
grant select on public.perfis to authenticated;
