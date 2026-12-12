import Link from 'next/link';
import { SiteShell } from '@/components/SiteShell';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { isCurrentUserAdmin } from '@/lib/admin';
import { getFullPokemonDexData, renderTypeBadgeProps } from '@/lib/pokedex';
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

const DAMAGE_CLASS_PT: Record<string, string> = {
  physical: 'Físico',
  special: 'Especial',
  status: 'Status',
};

const VERSION_GROUP_LABEL_PT: Record<string, string> = {
  'scarlet-violet': 'Scarlet & Violet',
  'the-teal-mask': 'Scarlet & Violet (The Teal Mask)',
  'the-indigo-disk': 'Scarlet & Violet (The Indigo Disk)',
  'sword-shield': 'Sword & Shield',
  'legends-arceus': 'Legends: Arceus',
};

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

function formatGenderRatio(genderRate: number | null): string {
  if (genderRate === null) return 'Desconhecido';
  if (genderRate === -1) return 'Sem gênero';
  const femalePct = (genderRate / 8) * 100;
  const malePct = 100 - femalePct;
  return `♂ ${malePct.toFixed(1)}% · ♀ ${femalePct.toFixed(1)}%`;
}

async function getRegisteredPlayersForDex(
  pokeId: number,
  allPlayers: RegisteredPlayer[]
): Promise<RegisteredPlayer[]> {
  try {
    const { data, error } = await getSupabaseReader()
      .from('eventos')
      .select('jogador_uuid, jogador, dex')
      // Registro: captura, evolução ou troca (ter o Pokémon já registra na Bigodedex).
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

  const evYields = dexData.stats.filter((s) => s.effort > 0);
  const refLabel = dexData.referenceVersionGroup
    ? VERSION_GROUP_LABEL_PT[dexData.referenceVersionGroup] ?? dexData.referenceVersionGroup
    : 'Scarlet & Violet';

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
          {/* Cabeçalho principal */}
          <div className="flex flex-col lg:flex-row items-center gap-6 border-b-2 border-[#1F4458] pb-6">
            <div className="flex gap-3 shrink-0">
              <div className="w-32 h-32 bg-[#0D2232] border-2 border-[#2C5A70] flex flex-col items-center justify-center p-1.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${dexData.id}.png`}
                  alt={dexData.label}
                  className="w-24 h-24 object-contain pixelated"
                />
                <span className="font-mono text-[10px] text-[#8FB3C2]">NORMAL</span>
              </div>
              <div className="w-32 h-32 bg-[#0D2232] border-2 border-[#2C5A70] flex flex-col items-center justify-center p-1.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/shiny/${dexData.id}.png`}
                  alt={`${dexData.label} Shiny`}
                  className="w-24 h-24 object-contain pixelated"
                />
                <span className="font-mono text-[10px] text-[#F2C94C]">SHINY</span>
              </div>
            </div>

            <div className="flex-1 text-center lg:text-left space-y-2">
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2">
                <span className="font-pixel text-xs text-[#F2C94C]">
                  #{String(dexData.id).padStart(4, '0')}
                </span>
                {capturedBy.length > 0 && (
                  <PixelPokeballIcon
                    title={`Capturado por: ${capturedBy.map((p) => p.username).join(', ')}`}
                  />
                )}
                {dexData.generation && (
                  <span className="font-mono text-[11px] px-2 py-0.5 bg-[#0D2232] border border-[#2C5A70] text-[#8FB3C2]">
                    {dexData.generation}
                  </span>
                )}
                {dexData.isLegendary && (
                  <span className="font-pixel text-[10px] px-2 py-0.5 bg-[#2D2208] border border-[#F2C94C] text-[#F2C94C]">
                    LENDÁRIO
                  </span>
                )}
                {dexData.isMythical && (
                  <span className="font-pixel text-[10px] px-2 py-0.5 bg-[#261133] border border-[#C084FC] text-[#E9D5FF]">
                    MÍTICO
                  </span>
                )}
                {isAdmin && registeredBy.length === 0 && (
                  <span className="font-pixel text-[10px] px-2 py-0.5 bg-[#102E22] border border-[#5DBE62] text-[#9BE7A8]">
                    MODO ADMIN
                  </span>
                )}
              </div>

              <h1 className="px-title text-2xl sm:text-3xl text-white">{dexData.label}</h1>
              {dexData.genus && <p className="text-sm text-[#A9C7D2]">{dexData.genus}</p>}

              <div className="flex flex-wrap justify-center lg:justify-start gap-2 pt-1">
                {dexData.types.map((t) => {
                  const badge = renderTypeBadgeProps(t);
                  return (
                    <span
                      key={t}
                      className="font-pixel text-[10px] uppercase px-2.5 py-1"
                      style={badge.style}
                    >
                      {badge.label}
                    </span>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-1 gap-2 font-mono text-xs text-[#E6F4F8] bg-[#0D2232] border-2 border-[#2C5A70] p-3.5 shrink-0">
              {dexData.heightMeters && <div>ALTURA: {dexData.heightMeters} m</div>}
              {dexData.weightKg && <div>PESO: {dexData.weightKg} kg</div>}
              {dexData.baseExp != null && <div>EXP BASE: {dexData.baseExp}</div>}
              {dexData.captureRate != null && <div>TAXA CAPTURA: {dexData.captureRate}</div>}
            </div>
          </div>

          {/* Descrição completa em português */}
          {dexData.mainDescription && (
            <div className="bg-[#0D2232] border-2 border-[#2C5A70] p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-pixel text-[10px] text-[#F2C94C] uppercase">
                  DESCRIÇÃO COMPLETA DA POKÉDEX
                </span>
                <a
                  href={dexData.bulbapedia.articleUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-xs text-[#9BE7A8] hover:underline"
                >
                  Ver artigo completo na Bulbapedia ↗
                </a>
              </div>
              <p className="text-sm text-[#E6F4F8] leading-relaxed">{dexData.mainDescription}</p>

              {dexData.flavorEntries.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-2 border-t border-[#1F4458]">
                  {dexData.flavorEntries.map((entry) => (
                    <div
                      key={entry.version}
                      className="bg-[#10283A] border border-[#2C5A70] p-2.5 text-xs space-y-1"
                    >
                      <div className="font-pixel text-[9px] text-[#F2C94C] uppercase">
                        Pokémon {entry.version}
                      </div>
                      <p className="text-[#C9E0E8] leading-relaxed">{entry.text}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Seções vindas da Bulbapedia (Biologia, Origem e Curiosidades) */}
          {(dexData.bulbapedia.biology ||
            dexData.bulbapedia.origin ||
            dexData.bulbapedia.trivia) && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {dexData.bulbapedia.biology && (
                <div className="px-card p-4 space-y-2">
                  <h2 className="font-pixel text-[11px] text-[#F2C94C] uppercase">
                    BIOLOGIA (BULBAPEDIA)
                  </h2>
                  <p className="text-xs text-[#E6F4F8] leading-relaxed">
                    {dexData.bulbapedia.biology}
                  </p>
                </div>
              )}
              {dexData.bulbapedia.origin && (
                <div className="px-card p-4 space-y-2">
                  <h2 className="font-pixel text-[11px] text-[#F2C94C] uppercase">
                    ORIGEM E CONCEITO
                  </h2>
                  <p className="text-xs text-[#E6F4F8] leading-relaxed">
                    {dexData.bulbapedia.origin}
                  </p>
                </div>
              )}
              {dexData.bulbapedia.trivia && (
                <div className="px-card p-4 space-y-2">
                  <h2 className="font-pixel text-[11px] text-[#F2C94C] uppercase">
                    CURIOSIDADES
                  </h2>
                  <p className="text-xs text-[#E6F4F8] leading-relaxed">
                    {dexData.bulbapedia.trivia}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Stats, Habilidades, Efetividade e Treinamento */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="px-card p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-pixel text-xs text-[#F2C94C] uppercase">STATS BASE</h2>
                  <span className="font-mono text-xs text-[#A9C7D2]">
                    TOTAL: {dexData.totalStats}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {dexData.stats.map((s) => {
                    const pct = Math.min(100, Math.round((s.value / 200) * 100));
                    return (
                      <div key={s.name} className="space-y-1">
                        <div className="flex justify-between font-mono text-xs text-[#E6F4F8]">
                          <span>{s.label}</span>
                          <span>{s.value}</span>
                        </div>
                        <div className="h-2.5 bg-[#0D2232] border border-[#2C5A70] overflow-hidden">
                          <div className="h-full bg-[#5DBE62]" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="px-card p-4 space-y-2.5">
                <h2 className="font-pixel text-xs text-[#F2C94C] uppercase">
                  CRIAÇÃO E TREINAMENTO
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-xs text-[#E6F4F8]">
                  <div>
                    <span className="text-[#8FB3C2]">Gênero: </span>
                    {formatGenderRatio(dexData.genderRate)}
                  </div>
                  {dexData.eggGroups.length > 0 && (
                    <div>
                      <span className="text-[#8FB3C2]">Grupos de Ovo: </span>
                      {dexData.eggGroups.join(', ')}
                    </div>
                  )}
                  {dexData.hatchSteps != null && (
                    <div>
                      <span className="text-[#8FB3C2]">Passos p/ chocar: </span>
                      {dexData.hatchSteps.toLocaleString('pt-BR')}
                    </div>
                  )}
                  {dexData.baseHappiness != null && (
                    <div>
                      <span className="text-[#8FB3C2]">Amizade base: </span>
                      {dexData.baseHappiness}
                    </div>
                  )}
                  {dexData.growthRate && (
                    <div className="sm:col-span-2">
                      <span className="text-[#8FB3C2]">Crescimento: </span>
                      {dexData.growthRate}
                    </div>
                  )}
                  {dexData.habitat && (
                    <div>
                      <span className="text-[#8FB3C2]">Habitat: </span>
                      {dexData.habitat}
                    </div>
                  )}
                  {evYields.length > 0 && (
                    <div className="sm:col-span-2">
                      <span className="text-[#8FB3C2]">EVs ao derrotar: </span>
                      {evYields.map((e) => `+${e.effort} ${e.label}`).join(', ')}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="px-card p-4 space-y-3">
                <h2 className="font-pixel text-xs text-[#F2C94C] uppercase">HABILIDADES</h2>
                <div className="space-y-2.5">
                  {dexData.abilities.map((a) => (
                    <div
                      key={a.name}
                      className="bg-[#0D2232] border border-[#2C5A70] p-3 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-white">
                          {a.label}
                        </span>
                        {a.isHidden && (
                          <span className="font-pixel text-[9px] px-1.5 py-0.5 bg-[#2A1215] border border-[#8A3A34] text-[#F0A39C]">
                            OCULTA
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#C9E0E8] leading-relaxed">{a.description}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="px-card p-4 space-y-2.5">
                <h2 className="font-pixel text-xs text-[#F2C94C] uppercase">
                  EFETIVIDADE DE TIPOS (DEFESA)
                </h2>
                <div className="space-y-2 font-mono text-xs">
                  {dexData.effectiveness.weak4x.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[#F0A39C]">4x Dano:</span>
                      {dexData.effectiveness.weak4x.map((t) => {
                        const b = renderTypeBadgeProps(t);
                        return (
                          <span key={t} className="px-1.5 py-0.5 text-[10px]" style={b.style}>
                            {b.label}
                          </span>
                        );
                      })}
                    </div>
                  )}
                  {dexData.effectiveness.weak2x.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[#F2C94C]">2x Dano:</span>
                      {dexData.effectiveness.weak2x.map((t) => {
                        const b = renderTypeBadgeProps(t);
                        return (
                          <span key={t} className="px-1.5 py-0.5 text-[10px]" style={b.style}>
                            {b.label}
                          </span>
                        );
                      })}
                    </div>
                  )}
                  {dexData.effectiveness.resist05x.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[#8FB3C2]">0.5x Dano:</span>
                      {dexData.effectiveness.resist05x.map((t) => {
                        const b = renderTypeBadgeProps(t);
                        return (
                          <span key={t} className="px-1.5 py-0.5 text-[10px]" style={b.style}>
                            {b.label}
                          </span>
                        );
                      })}
                    </div>
                  )}
                  {dexData.effectiveness.resist025x.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[#8FB3C2]">0.25x Dano:</span>
                      {dexData.effectiveness.resist025x.map((t) => {
                        const b = renderTypeBadgeProps(t);
                        return (
                          <span key={t} className="px-1.5 py-0.5 text-[10px]" style={b.style}>
                            {b.label}
                          </span>
                        );
                      })}
                    </div>
                  )}
                  {dexData.effectiveness.immune0x.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[#5DBE62]">0x Imune:</span>
                      {dexData.effectiveness.immune0x.map((t) => {
                        const b = renderTypeBadgeProps(t);
                        return (
                          <span key={t} className="px-1.5 py-0.5 text-[10px]" style={b.style}>
                            {b.label}
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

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
            </div>
          </div>

          {/* Linha evolutiva */}
          {dexData.evolutionChain.length > 1 && (
            <div className="px-card p-4 space-y-3">
              <h2 className="font-pixel text-xs text-[#F2C94C] uppercase">LINHA EVOLUTIVA</h2>
              <div className="flex flex-wrap items-center gap-3">
                {dexData.evolutionChain.map((evo) => (
                  <Link
                    key={evo.id}
                    href={`/dex/${evo.id}`}
                    className={`flex items-center gap-2.5 px-3 py-2 border-2 no-underline text-white ${
                      evo.id === pokeId
                        ? 'bg-[#173A50] border-[#F2C94C]'
                        : 'bg-[#0D2232] border-[#2C5A70] hover:border-[#F2C94C]'
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={evo.sprite}
                      alt={evo.label}
                      className="w-12 h-12 object-contain pixelated"
                    />
                    <div className="text-left">
                      <div className="font-mono text-[11px] text-[#8FB3C2]">
                        #{String(evo.id).padStart(4, '0')}
                      </div>
                      <div className="font-pixel text-xs">{evo.label}</div>
                      {evo.conditionText && (
                        <div className="font-mono text-[10px] text-[#F2C94C] mt-0.5">
                          {evo.conditionText}
                        </div>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Formas alternativas / Mega / Regionais */}
          {dexData.varieties.length > 1 && (
            <div className="px-card p-4 space-y-3">
              <h2 className="font-pixel text-xs text-[#F2C94C] uppercase">
                FORMAS E VARIAÇÕES
              </h2>
              <div className="flex flex-wrap gap-3">
                {dexData.varieties.map((v) => (
                  <div
                    key={v.name}
                    className="flex items-center gap-2.5 px-3 py-2 bg-[#0D2232] border border-[#2C5A70]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={v.sprite}
                      alt={v.label}
                      className="w-11 h-11 object-contain pixelated"
                    />
                    <div>
                      <div className="font-mono text-xs text-white font-semibold">{v.label}</div>
                      <div className="font-mono text-[10px] text-[#8FB3C2]">
                        {v.isDefault ? 'Forma padrão' : 'Forma alternativa'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Golpes aprendidos */}
          {dexData.levelUpMoves.length > 0 && (
            <div className="px-card p-4 space-y-3">
              <h2 className="font-pixel text-xs text-[#F2C94C] uppercase">
                GOLPES POR NÍVEL ({dexData.levelUpMoves.length}) • {refLabel}
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left font-mono text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#2C5A70] text-[#8FB3C2]">
                      <th className="py-2 pr-3">NÍVEL</th>
                      <th className="py-2 pr-3">GOLPE</th>
                      <th className="py-2 pr-3">TIPO</th>
                      <th className="py-2 pr-3">CATEGORIA</th>
                      <th className="py-2 pr-3">PODER</th>
                      <th className="py-2">PRECISÃO</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dexData.levelUpMoves.map((m, i) => {
                      const badge = m.type ? renderTypeBadgeProps(m.type) : null;
                      return (
                        <tr
                          key={`${m.name}-${m.level}-${i}`}
                          className="border-b border-[#1F4458]/60 text-[#E6F4F8]"
                        >
                          <td className="py-2 pr-3 text-[#F2C94C]">
                            {m.level > 0 ? `Nv. ${m.level}` : 'Inicial'}
                          </td>
                          <td className="py-2 pr-3 font-semibold text-white">{m.label}</td>
                          <td className="py-2 pr-3">
                            {badge ? (
                              <span
                                className="font-pixel text-[9px] uppercase px-1.5 py-0.5"
                                style={badge.style}
                              >
                                {badge.label}
                              </span>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="py-2 pr-3">
                            {m.damageClass ? DAMAGE_CLASS_PT[m.damageClass] ?? m.damageClass : '—'}
                          </td>
                          <td className="py-2 pr-3">{m.power ?? '—'}</td>
                          <td className="py-2">{m.accuracy != null ? `${m.accuracy}%` : '—'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {(dexData.machineMoves.length > 0 || dexData.eggMoves.length > 0) && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {dexData.machineMoves.length > 0 && (
                <div className="px-card p-4 space-y-2.5">
                  <h2 className="font-pixel text-xs text-[#F2C94C] uppercase">
                    GOLPES POR TM / HM ({dexData.machineMoves.length}) • {refLabel}
                  </h2>
                  <div className="flex flex-wrap gap-1.5">
                    {dexData.machineMoves.map((m) => (
                      <span
                        key={m.name}
                        className="font-mono text-[11px] px-2 py-1 bg-[#0D2232] border border-[#2C5A70] text-[#E6F4F8]"
                      >
                        {m.label}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {dexData.eggMoves.length > 0 && (
                <div className="px-card p-4 space-y-2.5">
                  <h2 className="font-pixel text-xs text-[#F2C94C] uppercase">
                    EGG MOVES ({dexData.eggMoves.length}) • {refLabel}
                  </h2>
                  <div className="flex flex-wrap gap-1.5">
                    {dexData.eggMoves.map((m) => (
                      <span
                        key={m.name}
                        className="font-mono text-[11px] px-2 py-1 bg-[#0D2232] border border-[#2C5A70] text-[#E6F4F8]"
                      >
                        {m.label}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </main>
    </SiteShell>
  );
}