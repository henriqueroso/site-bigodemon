import Link from 'next/link';
import { SiteShell } from '@/components/SiteShell';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { PokemonDexView } from '@/components/PokemonDexView';
import { isCurrentUserAdmin } from '@/lib/admin';
import { getFullPokemonDexData } from '@/lib/pokedex';
import { getAllPlayers, type RegisteredPlayer } from '@/lib/store';
import { getSupabaseReader } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

const POKEDEX_TOTAL = 1025;

interface CaptureDexRow {
  jogador_uuid: string;
  jogador: string;
  dex: number | null;
  tipo?: string | null;
}

const CAPTURE_TYPES = new Set([
  'captura',
  'capture',
  'shiny_capture',
  'legendary_capture',
  'mythical_capture',
  'ultra_beast_capture',
]);

function PixelPokeballIcon({ title = 'Capturado' }: { title?: string }) {
  return (
    <span
      title={title}
      aria-label={title}
      className="inline-flex items-center justify-center shrink-0"
    >
      <svg
        width="14"
        height="14"
        viewBox="0 0 12 12"
        shapeRendering="crispEdges"
        className="pixelated block"
      >
        <rect x="4" y="0" width="4" height="1" fill="#E8473F" />
        <rect x="2" y="1" width="8" height="1" fill="#E8473F" />
        <rect x="1" y="2" width="10" height="1" fill="#E8473F" />
        <rect x="0" y="3" width="12" height="2" fill="#E8473F" />
        <rect x="0" y="5" width="12" height="1" fill="#0B1A26" />
        <rect x="0" y="6" width="12" height="3" fill="#E6F4F8" />
        <rect x="1" y="9" width="10" height="1" fill="#E6F4F8" />
        <rect x="2" y="10" width="8" height="1" fill="#E6F4F8" />
        <rect x="4" y="11" width="4" height="1" fill="#E6F4F8" />
        <rect x="4" y="5" width="4" height="2" fill="#0B1A26" />
        <rect x="5" y="5" width="2" height="2" fill="#FFFFFF" />
      </svg>
    </span>
  );
}

async function getRegisteredPlayersForDex(
  pokeId: number,
  allPlayers: RegisteredPlayer[]
): Promise<RegisteredPlayer[]> {
  try {
    const { data, error } = await getSupabaseReader()
      .from('eventos')
      .select('jogador_uuid, jogador, dex')
      .in('tipo', ['captura', 'evolucao', 'troca'])
      .eq('dex', pokeId);

    if (error || !Array.isArray(data)) return [];

    const byUuid = new Map(allPlayers.map((p) => [p.minecraft_uuid, p]));
    const seen = new Set<string>();
    const result: RegisteredPlayer[] = [];

    for (const row of data as CaptureDexRow[]) {
      if (!row.jogador_uuid || seen.has(row.jogador_uuid)) continue;
      seen.add(row.jogador_uuid);

      const known = byUuid.get(row.jogador_uuid);
      result.push(
        known ?? {
          minecraft_uuid: row.jogador_uuid,
          username: row.jogador,
          skinUrl: null,
        }
      );
    }

    return result;
  } catch {
    return [];
  }
}

async function getCapturedPlayersForDex(
  pokeId: number,
  allPlayers: RegisteredPlayer[]
): Promise<RegisteredPlayer[]> {
  try {
    const { data, error } = await getSupabaseReader()
      .from('eventos')
      .select('jogador_uuid, jogador, dex, tipo')
      .eq('dex', pokeId);

    if (error || !Array.isArray(data)) return [];

    const byUuid = new Map(allPlayers.map((p) => [p.minecraft_uuid, p]));
    const seen = new Set<string>();
    const result: RegisteredPlayer[] = [];

    for (const row of data as CaptureDexRow[]) {
      if (!row.jogador_uuid || seen.has(row.jogador_uuid)) continue;
      if (row.tipo && !CAPTURE_TYPES.has(row.tipo)) continue;
      seen.add(row.jogador_uuid);

      const known = byUuid.get(row.jogador_uuid);
      result.push(
        known ?? {
          minecraft_uuid: row.jogador_uuid,
          username: row.jogador,
          skinUrl: null,
        }
      );
    }

    return result;
  } catch {
    return [];
  }
}

export default async function PokemonDexDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: rawId } = await params;
  const pokeId = Number(rawId);

  const [dexData, isAdmin] = await Promise.all([
    getFullPokemonDexData(pokeId),
    isCurrentUserAdmin(),
  ]);

  if (!dexData) {
    return (
      <SiteShell active="dex" liveLabel="BIGODEDEX">
        <main className="max-w-[1000px] mx-auto px-5 sm:px-9 pt-11 pb-14">
          <section className="px-panel p-6 space-y-4 text-center">
            <h1 className="px-title text-xl text-white">Pokémon inválido</h1>
            <p className="text-sm text-[#A9C7D2]">
              Informe um número de #0001 a #{POKEDEX_TOTAL}.
            </p>
            <Link href="/?tab=dex" className="px-btn px-btn-gold inline-flex">
              Voltar para a Bigodedex
            </Link>
          </section>
        </main>
      </SiteShell>
    );
  }

  const players = await getAllPlayers();
  const [registeredBy, capturedBy] = await Promise.all([
    getRegisteredPlayersForDex(pokeId, players),
    getCapturedPlayersForDex(pokeId, players),
  ]);

  if (registeredBy.length === 0 && !isAdmin) {
    return (
      <SiteShell active="dex" liveLabel="BIGODEDEX">
        <main className="max-w-[1000px] mx-auto px-5 sm:px-9 pt-11 pb-14">
          <section className="px-panel p-6 sm:p-8 space-y-5 text-center">
            <span className="font-pixel text-[11px] text-[#F2C94C] uppercase">
              #{String(pokeId).padStart(4, '0')} • BLOQUEADO
            </span>
            <h1 className="px-title text-xl sm:text-2xl text-white">
              Este Pokémon ainda não foi registrado na Bigodedex
            </h1>
            <p className="text-sm text-[#A9C7D2] max-w-xl mx-auto">
              A página da Pokédex só libera quando pelo menos um treinador registra este Pokémon.
            </p>
            <div>
              <Link href="/?tab=dex" className="px-btn px-btn-gold inline-flex">
                ← Voltar para a Bigodedex
              </Link>
            </div>
          </section>
        </main>
      </SiteShell>
    );
  }

  const capturedBadge =
    capturedBy.length > 0 ? (
      <PixelPokeballIcon
        title={`Capturado por: ${capturedBy.map((p) => p.username).join(', ')}`}
      />
    ) : null;

  const registeredSlot = (
      <div className="px-card p-4 space-y-2.5">
        <h2 className="font-pixel text-xs text-[#F2C94C] uppercase">
          REGISTRADO POR ({registeredBy.length})
        </h2>
        {registeredBy.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {registeredBy.map((p) => (
              <Link
                key={p.minecraft_uuid}
                href={`/player/${p.minecraft_uuid}`}
                className="inline-flex items-center gap-2 bg-[#0D2232] border border-[#2C5A70] px-2.5 py-1.5 text-xs text-white no-underline hover:border-[#F2C94C]"
              >
                <PlayerAvatar
                  username={p.username}
                  skinUrl={p.skinUrl}
                  size={20}
                  className="w-5 h-5 rounded-none!"
                />
                <span>{p.username}</span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[#8FB3C2]">
            Ainda não registrado por jogadores (acesso liberado via conta de administrador).
          </p>
        )}
      </div>
  );

  const capturedSlot = (
      <div className="px-card p-4 space-y-2.5">
        <div className="flex items-center gap-2">
          <PixelPokeballIcon title="Capturado" />
          <h2 className="font-pixel text-xs text-[#F2C94C] uppercase">
            CAPTURADO POR ({capturedBy.length})
          </h2>
        </div>
        {capturedBy.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {capturedBy.map((p) => (
              <Link
                key={p.minecraft_uuid}
                href={`/player/${p.minecraft_uuid}`}
                className="inline-flex items-center gap-2 bg-[#0D2232] border border-[#2C5A70] px-2.5 py-1.5 text-xs text-white no-underline hover:border-[#F2C94C]"
              >
                <PlayerAvatar
                  username={p.username}
                  skinUrl={p.skinUrl}
                  size={20}
                  className="w-5 h-5 rounded-none!"
                />
                <span>{p.username}</span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[#8FB3C2]">
            Nenhum treinador capturou este Pokémon ainda.
          </p>
        )}
      </div>
  );

  return (
    <SiteShell active="dex" liveLabel="BIGODEDEX">
      <main className="max-w-[1160px] mx-auto px-5 sm:px-9 pt-11 pb-14 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/?tab=dex" className="px-btn min-h-9! px-3! text-xs! inline-flex">
            ← Voltar para a Bigodedex
          </Link>
          <div className="flex items-center gap-2">
            {pokeId > 1 && (
              <Link href={`/dex/${pokeId - 1}`} className="px-btn min-h-9! px-3! text-xs! inline-flex">
                ← #{String(pokeId - 1).padStart(4, '0')}
              </Link>
            )}
            {pokeId < POKEDEX_TOTAL && (
              <Link href={`/dex/${pokeId + 1}`} className="px-btn min-h-9! px-3! text-xs! inline-flex">
                #{String(pokeId + 1).padStart(4, '0')} →
              </Link>
            )}
          </div>
        </div>

        <section className="px-panel p-5 sm:p-7 space-y-6">
          <PokemonDexView
            dexData={dexData}
            capturedBadge={capturedBadge}
            registeredSlot={registeredSlot}
            capturedSlot={capturedSlot}
          />
        </section>
      </main>
    </SiteShell>
  );
}