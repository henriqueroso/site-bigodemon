import Link from 'next/link';
import { SiteShell } from '@/components/SiteShell';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { getAllPlayers, type RegisteredPlayer } from '@/lib/store';
import { typeInfo } from '@/lib/tipos';

const TOTAL_DEX = 1025;

interface PokeApiStat {
  base_stat: number;
  stat: { name: string };
}

interface PokeApiTypeSlot {
  slot: number;
  type: { name: string };
}

interface PokeApiAbilitySlot {
  is_hidden: boolean;
  ability: { name: string };
}

interface PokeApiFlavorEntry {
  flavor_text: string;
  language: { name: string };
}

interface PokeApiGenusEntry {
  genus: string;
  language: { name: string };
}

function extractPlayerDexIds(player: RegisteredPlayer): Set<number> {
  const ids = new Set<number>();
  const raw = player as unknown as Record<string, unknown>;
  const candidates = [raw.dex, raw.pokedex, raw.caught, raw.captured, raw.pokemons, raw.pokemonIds];

  for (const list of candidates) {
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      if (typeof item === 'number' && Number.isFinite(item)) {
        if (item >= 1 && item <= TOTAL_DEX) ids.add(item);
      } else if (typeof item === 'string') {
        const parsed = Number(item.replace('#', ''));
        if (Number.isFinite(parsed) && parsed >= 1 && parsed <= TOTAL_DEX) ids.add(parsed);
      } else if (item && typeof item === 'object') {
        const obj = item as Record<string, unknown>;
        const num = Number(obj.id ?? obj.dexId ?? obj.nationalId ?? obj.number);
        if (Number.isFinite(num) && num >= 1 && num <= TOTAL_DEX) ids.add(num);
      }
    }
  }

  return ids;
}

function formatName(slug: string) {
  return slug
    .split('-')
    .map((p) => (p ? p[0].toUpperCase() + p.slice(1) : ''))
    .join(' ');
}

function cleanFlavorText(text: string) {
  return text.replace(/[\n\f\r\u00ad]+/g, ' ').replace(/\s+/g, ' ').trim();
}

export default async function PokemonDexDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: rawId } = await params;
  const pokeId = Number(rawId);

  if (!Number.isInteger(pokeId) || pokeId < 1 || pokeId > TOTAL_DEX) {
    return (
      <SiteShell active="dex" liveLabel="BIGODEDEX">
        <main className="max-w-[1000px] mx-auto px-5 sm:px-9 pt-11 pb-14">
          <section className="px-panel p-6 space-y-4 text-center">
            <h1 className="px-title text-xl text-white">Pokémon inválido</h1>
            <p className="text-sm text-[#A9C7D2]">Informe um número de #0001 a #1025.</p>
            <Link href="/?tab=dex" className="px-btn px-btn-gold inline-flex">
              Voltar para a Bigodedex
            </Link>
          </section>
        </main>
      </SiteShell>
    );
  }

  const players = await getAllPlayers();
  const registeredBy = players.filter((p) => extractPlayerDexIds(p).has(pokeId));

  if (registeredBy.length === 0) {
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

  const [pokeRes, speciesRes] = await Promise.all([
    fetch(`https://pokeapi.co/api/v2/pokemon/${pokeId}`, { next: { revalidate: 86400 } }),
    fetch(`https://pokeapi.co/api/v2/pokemon-species/${pokeId}`, { next: { revalidate: 86400 } }),
  ]);

  const pokeData = pokeRes.ok ? await pokeRes.json() : null;
  const speciesData = speciesRes.ok ? await speciesRes.json() : null;

  const name = pokeData?.name ? formatName(pokeData.name) : `Pokémon #${pokeId}`;
  const spriteUrl =
    pokeData?.sprites?.front_default ||
    `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${pokeId}.png`;

  const types: string[] = Array.isArray(pokeData?.types)
    ? pokeData.types
        .slice()
        .sort((a: PokeApiTypeSlot, b: PokeApiTypeSlot) => a.slot - b.slot)
        .map((t: PokeApiTypeSlot) => t.type.name)
    : [];

  const stats: PokeApiStat[] = Array.isArray(pokeData?.stats) ? pokeData.stats : [];
  const abilities: PokeApiAbilitySlot[] = Array.isArray(pokeData?.abilities) ? pokeData.abilities : [];

  const genusEntry: PokeApiGenusEntry | undefined = Array.isArray(speciesData?.genera)
    ? speciesData.genera.find((g: PokeApiGenusEntry) => g.language?.name === 'en')
    : undefined;

  const flavorEntry: PokeApiFlavorEntry | undefined = Array.isArray(speciesData?.flavor_text_entries)
    ? [...speciesData.flavor_text_entries]
        .reverse()
        .find((f: PokeApiFlavorEntry) => f.language?.name === 'en')
    : undefined;

  const heightMeters = typeof pokeData?.height === 'number' ? (pokeData.height / 10).toFixed(1) : null;
  const weightKg = typeof pokeData?.weight === 'number' ? (pokeData.weight / 10).toFixed(1) : null;

  return (
    <SiteShell active="dex" liveLabel="BIGODEDEX">
      <main className="max-w-[1100px] mx-auto px-5 sm:px-9 pt-11 pb-14 space-y-6">
        <div>
          <Link href="/?tab=dex" className="px-btn min-h-9! px-3! text-xs! inline-flex">
            ← Voltar para a Bigodedex
          </Link>
        </div>

        <section className="px-panel p-5 sm:p-7 space-y-6">
          <div className="flex flex-col sm:flex-row items-center gap-6 border-b-2 border-[#1F4458] pb-6">
            <div className="w-32 h-32 bg-[#0D2232] border-2 border-[#2C5A70] flex items-center justify-center shrink-0">
              <img
                src={spriteUrl}
                alt={name}
                className="w-24 h-24 object-contain pixelated"
              />
            </div>

            <div className="flex-1 text-center sm:text-left space-y-2">
              <span className="font-pixel text-xs text-[#F2C94C]">
                #{String(pokeId).padStart(4, '0')}
              </span>
              <h1 className="px-title text-2xl sm:text-3xl text-white">{name}</h1>
              {genusEntry?.genus && (
                <p className="text-sm text-[#A9C7D2]">{genusEntry.genus}</p>
              )}

              <div className="flex flex-wrap justify-center sm:justify-start gap-2 pt-1">
                {types.map((t) => {
                  const info = typeInfo(t);
                  return (
                    <span
                      key={t}
                      className="font-pixel text-[10px] uppercase px-2.5 py-1"
                      style={
                        info
                          ? { background: info.bg, color: info.fg }
                          : { background: '#0D2232', color: '#E6F4F8', border: '1px solid #2C5A70' }
                      }
                    >
                      {info ? `${info.icon} ${info.name}` : t}
                    </span>
                  );
                })}
              </div>
            </div>

            <div className="flex sm:flex-col gap-3 font-mono text-xs text-[#E6F4F8] bg-[#0D2232] border-2 border-[#2C5A70] p-3.5 shrink-0">
              {heightMeters && <div>ALTURA: {heightMeters} m</div>}
              {weightKg && <div>PESO: {weightKg} kg</div>}
            </div>
          </div>

          {flavorEntry?.flavor_text && (
            <div className="bg-[#0D2232] border-2 border-[#2C5A70] p-4 space-y-1">
              <div className="font-pixel text-[10px] text-[#F2C94C] uppercase">
                ENTRADA DA POKÉDEX
              </div>
              <p className="text-sm text-[#E6F4F8] leading-relaxed">
                {cleanFlavorText(flavorEntry.flavor_text)}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="px-card p-4 space-y-3">
              <h2 className="font-pixel text-xs text-[#F2C94C] uppercase">STATS BASE</h2>
              <div className="space-y-2.5">
                {stats.map((s) => {
                  const pct = Math.min(100, Math.round((s.base_stat / 200) * 100));
                  return (
                    <div key={s.stat.name} className="space-y-1">
                      <div className="flex justify-between font-mono text-xs text-[#E6F4F8]">
                        <span>{formatName(s.stat.name)}</span>
                        <span>{s.base_stat}</span>
                      </div>
                      <div className="h-2.5 bg-[#0D2232] border border-[#2C5A70] overflow-hidden">
                        <div
                          className="h-full bg-[#5DBE62]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-4">
              <div className="px-card p-4 space-y-2.5">
                <h2 className="font-pixel text-xs text-[#F2C94C] uppercase">HABILIDADES</h2>
                <div className="flex flex-wrap gap-2">
                  {abilities.map((a) => (
                    <span
                      key={a.ability.name}
                      className="font-mono text-xs px-2.5 py-1 bg-[#0D2232] border border-[#2C5A70] text-[#E6F4F8]"
                    >
                      {formatName(a.ability.name)}
                      {a.is_hidden ? ' (Oculta)' : ''}
                    </span>
                  ))}
                </div>
              </div>

              <div className="px-card p-4 space-y-2.5">
                <h2 className="font-pixel text-xs text-[#F2C94C] uppercase">
                  REGISTRADO POR ({registeredBy.length})
                </h2>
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
              </div>
            </div>
          </div>
        </section>
      </main>
    </SiteShell>
  );
}