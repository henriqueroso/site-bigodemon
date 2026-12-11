-- Pode rodar quantas vezes quiser: ele cria o que falta e ajusta o que já existe.

create table if not exists eventos (
  id bigint generated always as identity primary key,
  criado_em timestamptz not null default now(),
  jogador_uuid uuid not null,
  jogador text not null,
  tipo text not null,
  pokemon text,
  nivel int,
  shiny boolean not null default false,
  oponente text,
  categoria text,
  insignia text,
  dex int
);
alter table eventos add column if not exists categoria text;
alter table eventos add column if not exists insignia text;
alter table eventos add column if not exists dex int;
create index if not exists eventos_criado_em_idx on eventos (criado_em desc);
create index if not exists eventos_jogador_idx on eventos (jogador_uuid, criado_em desc);

create table if not exists jogadores (
  uuid uuid primary key,
  nome text not null,
  criado_em timestamptz not null default now()
);

-- Todo jogador que gerar um evento passa a existir em "jogadores" automaticamente
create or replace function registrar_jogador() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into jogadores (uuid, nome) values (new.jogador_uuid, new.jogador)
  on conflict (uuid) do update set nome = excluded.nome;
  return new;
end $$;
drop trigger if exists eventos_registra_jogador on eventos;
create trigger eventos_registra_jogador after insert on eventos
  for each row execute function registrar_jogador();

insert into jogadores (uuid, nome)
select distinct on (jogador_uuid) jogador_uuid, jogador from eventos order by jogador_uuid, criado_em desc
on conflict (uuid) do nothing;

-- Players sem Minecraft original (UUID offline) e skin enviada pelo site
alter table jogadores add column if not exists premium boolean not null default true;
alter table jogadores add column if not exists skin_url text;

-- Mesmo UUID que o servidor offline gera para o nick (Java: UUID.nameUUIDFromBytes("OfflinePlayer:" + nick))
create or replace function uuid_offline(nome text) returns uuid
language plpgsql immutable as $$
declare b bytea := decode(md5('OfflinePlayer:' || nome), 'hex');
begin
  b := set_byte(b, 6, (get_byte(b, 6) & 15) | 48);
  b := set_byte(b, 8, (get_byte(b, 8) & 63) | 128);
  return encode(b, 'hex')::uuid;
end $$;

-- Bucket público onde ficam os arquivos de skin (png)
insert into storage.buckets (id, name, public) values ('skins', 'skins', true)
on conflict (id) do nothing;

drop view if exists ranking;
create view ranking with (security_invoker = true) as
select e.jogador_uuid,
  (array_agg(e.jogador order by e.criado_em desc))[1] as jogador,
  max(j.skin_url) as skin_url,
  count(*) filter (where e.tipo = 'captura') as capturas,
  count(*) filter (where e.tipo = 'captura' and e.shiny) as shinies,
  count(*) filter (where e.tipo = 'captura' and e.categoria = 'lendario') as lendarios,
  count(*) filter (where e.tipo = 'captura' and e.categoria = 'ultraente') as ultraentes,
  count(*) filter (where e.tipo = 'captura' and e.categoria = 'mitico') as miticos,
  count(*) filter (where e.tipo = 'vitoria_npc') as vitorias_npc,
  count(*) filter (where e.tipo = 'vitoria_pvp') as vitorias_pvp,
  count(*) filter (where e.tipo = 'vitoria_selvagem') as vitorias_selvagem,
  count(*) filter (where e.tipo = 'vitoria_raid') as vitorias_raid,
  count(*) filter (where e.tipo = 'insignia') as insignias,
  count(distinct e.dex) filter (where e.tipo = 'captura' and e.dex is not null) as especies
from eventos e left join jogadores j on j.uuid = e.jogador_uuid
group by e.jogador_uuid;

-- Permissões: o site e o público só leem; quem escreve é o mod / o servidor do site (chave secret)
alter table eventos enable row level security;
alter table jogadores enable row level security;
drop policy if exists "leitura publica" on eventos;
create policy "leitura publica" on eventos for select to anon using (true);
drop policy if exists "leitura publica" on jogadores;
create policy "leitura publica" on jogadores for select to anon using (true);
grant select on eventos, jogadores, ranking to anon;
grant select, insert on eventos to service_role;
grant select, insert, update, delete on jogadores to service_role;
grant select on ranking to service_role;

-- ---------- Duplas ----------
create table if not exists duplas (
  id bigint generated always as identity primary key,
  criado_em timestamptz not null default now(),
  nome text not null,
  jogador1_uuid uuid not null references jogadores(uuid) on delete cascade,
  jogador2_uuid uuid not null references jogadores(uuid) on delete cascade,
  constraint duplas_jogadores_diferentes check (jogador1_uuid <> jogador2_uuid),
  constraint duplas_jogador1_unico unique (jogador1_uuid),
  constraint duplas_jogador2_unico unique (jogador2_uuid)
);
alter table duplas add column if not exists tipo1 text; -- tipo do jogador 1
alter table duplas add column if not exists tipo2 text; -- tipo do jogador 2
alter table duplas enable row level security;
drop policy if exists "leitura publica" on duplas;
create policy "leitura publica" on duplas for select to anon using (true);
grant select on duplas to anon;
grant select, insert, update, delete on duplas to service_role;

-- Duplas iniciais. Se o player ainda não existir, é criado com UUID offline (sem Minecraft original).
do $$
declare
  par text[];
  pares text[][] := array[['Flowks','Tubarinhoo'],['Brutulun','Ferdovski'],['Hectu','LucasBoyDz7']];
  ids uuid[];
  n text;
  u uuid;
  i int;
begin
  foreach par slice 1 in array pares loop
    ids := '{}';
    foreach n in array par loop
      select uuid into u from jogadores where lower(nome) = lower(n) limit 1;
      if u is null then
        u := uuid_offline(n);
        insert into jogadores (uuid, nome, premium) values (u, n, false) on conflict (uuid) do nothing;
      end if;
      ids := ids || u;
    end loop;
    insert into duplas (nome, jogador1_uuid, jogador2_uuid)
    select par[1] || ' & ' || par[2], ids[1], ids[2]
    where not exists (select 1 from duplas where jogador1_uuid in (ids[1], ids[2]) or jogador2_uuid in (ids[1], ids[2]));
  end loop;
end $$;

-- ---------- Extras da home (pontos, dex do server, mais capturados, recordes) ----------
drop view if exists server_stats;
create view server_stats with (security_invoker = true) as
select count(distinct dex) filter (where tipo = 'captura' and dex is not null) as especies,
  min(criado_em) as primeiro_evento
from eventos;

drop view if exists top_especies;
create view top_especies with (security_invoker = true) as
select pokemon, max(dex) as dex, count(*) as total, count(*) filter (where shiny) as shinies
from eventos where tipo = 'captura' and pokemon is not null
group by pokemon order by total desc limit 12;

drop view if exists capturas_por_dia;
create view capturas_por_dia with (security_invoker = true) as
select jogador_uuid,
  (array_agg(jogador order by criado_em desc))[1] as jogador,
  (criado_em at time zone 'America/Sao_Paulo')::date as dia,
  count(*) as total
from eventos where tipo = 'captura'
group by jogador_uuid, (criado_em at time zone 'America/Sao_Paulo')::date;

grant select on server_stats, top_especies, capturas_por_dia to anon, service_role;

notify pgrst, 'reload schema';
