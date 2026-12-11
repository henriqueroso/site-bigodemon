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

drop view if exists ranking;
create view ranking with (security_invoker = true) as
select jogador_uuid,
  (array_agg(jogador order by criado_em desc))[1] as jogador,
  count(*) filter (where tipo = 'captura') as capturas,
  count(*) filter (where tipo = 'captura' and shiny) as shinies,
  count(*) filter (where tipo = 'captura' and categoria = 'lendario') as lendarios,
  count(*) filter (where tipo = 'captura' and categoria = 'ultraente') as ultraentes,
  count(*) filter (where tipo = 'captura' and categoria = 'mitico') as miticos,
  count(*) filter (where tipo = 'vitoria_npc') as vitorias_npc,
  count(*) filter (where tipo = 'vitoria_pvp') as vitorias_pvp,
  count(*) filter (where tipo = 'vitoria_selvagem') as vitorias_selvagem,
  count(*) filter (where tipo = 'vitoria_raid') as vitorias_raid,
  count(*) filter (where tipo = 'insignia') as insignias
from eventos group by jogador_uuid;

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
