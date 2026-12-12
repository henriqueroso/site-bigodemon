'use client';

import Link from 'next/link';
import { useMemo, useState, type ReactNode } from 'react';
import { renderTypeBadgeProps, type getFullPokemonDexData } from '@/lib/pokedex';

type FullDexData = NonNullable<Awaited<ReturnType<typeof getFullPokemonDexData>>>;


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

function formatGenderRatio(genderRate: number | null): string {
  if (genderRate === null) return 'Desconhecido';
  if (genderRate === -1) return 'Sem gênero';
  const femalePct = (genderRate / 8) * 100;
  return `♂ ${(100 - femalePct).toFixed(1)}% · ♀ ${femalePct.toFixed(1)}%`;
}

type ViewFields = Pick<
  FullDexData,
  | 'types' | 'stats' | 'totalStats' | 'abilities' | 'effectiveness' | 'heightMeters' | 'weightKg'
  | 'baseExp' | 'referenceVersionGroup' | 'levelUpMoves' | 'machineMoves' | 'eggMoves'
>;

interface RegionalOption {
  fullLabel: string;
  biology?: string;
  origin?: string;
  form?: FullDexData['regionalForms'][number];
  id: string;
  label: string;
  spriteNormal: string;
  spriteShiny: string;
  types?: string[];
  description?: string;
  nameOrigin?: string;
  trivia?: string;
}

/** "\t" no começo da linha = subitem do item anterior. */
function triviaItems(raw: string): { text: string; subs: string[] }[] {
  const out: { text: string; subs: string[] }[] = [];
  for (const linha of raw.split('\n')) {
    if (!linha.trim()) continue;
    if (linha.startsWith('\t') && out.length > 0) out[out.length - 1].subs.push(linha.trim());
    else out.push({ text: linha.trim(), subs: [] });
  }
  return out;
}

export function PokemonDexView({
  dexData,
  capturedBadge,
  registeredSlot,
  capturedSlot,
}: {
  dexData: FullDexData;
  capturedBadge: ReactNode;
  registeredSlot: ReactNode;
  capturedSlot: ReactNode;
}) {
  const regionalOptions = useMemo<RegionalOption[]>(() => {
    const baseNormal = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${dexData.id}.png`;
    const baseShiny = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/shiny/${dexData.id}.png`;

    const options: RegionalOption[] = [
      {
        id: 'default',
        label: 'Forma Padrão',
        fullLabel: 'Forma Padrão',
        biology: dexData.bulbapedia.biology ?? undefined,
        origin: dexData.bulbapedia.origin ?? undefined,
        spriteNormal: baseNormal,
        spriteShiny: baseShiny,
        types: dexData.types,
        description: dexData.mainDescription,
        nameOrigin: dexData.bulbapedia.nameOrigin ?? undefined,
        trivia: dexData.bulbapedia.trivia ?? undefined,
      },
    ];

    const varias = dexData.regionalForms.length > 1;
    for (const f of dexData.regionalForms) {
      const sufixo = f.name.startsWith(`${dexData.name}-`)
        ? f.name.slice(dexData.name.length + 1).split('-').map((p) => p[0].toUpperCase() + p.slice(1)).join(' ')
        : f.label;
      options.push({
        id: f.name,
        label: varias ? `Forma Regional (${sufixo})` : 'Forma Regional',
        fullLabel: /-(alola|galar|hisui|paldea)$/.test(f.name)
          ? `${dexData.label} de ${{ alola: 'Alola', galar: 'Galar', hisui: 'Hisui', paldea: 'Paldea' }[f.name.split('-').pop() as 'alola']}`
          : f.label,
        biology: dexData.bulbapedia.biology ?? undefined,
        origin: dexData.bulbapedia.origin ?? undefined,
        spriteNormal: f.spriteNormal,
        spriteShiny: f.spriteShiny,
        types: f.types,
        description: dexData.mainDescription,
        nameOrigin: dexData.bulbapedia.nameOrigin ?? undefined,
        trivia: dexData.bulbapedia.trivia ?? undefined,
        form: f,
      });
    }

    return options;
  }, [dexData]);

  const [selectedId, setSelectedId] = useState<string>('default');
  const current =
    regionalOptions.find((opt) => opt.id === selectedId) ?? regionalOptions[0];

  const view: ViewFields = current.form ?? dexData;
  const evYields = view.stats.filter((s) => s.effort > 0);
  const refLabel = view.referenceVersionGroup
    ? VERSION_GROUP_LABEL_PT[view.referenceVersionGroup] ?? view.referenceVersionGroup
    : 'Scarlet & Violet';

  const hasRegionalForms = regionalOptions.length > 1;

  return (
    <>
    <div className="space-y-6">
      {hasRegionalForms && (
        <div className="bg-[#0D2232] border-2 border-[#2C5A70] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <span className="font-pixel text-[11px] text-[#F2C94C] uppercase">
            FORMA REGIONAL DISPONÍVEL
          </span>
          <div className="flex flex-wrap gap-2">
            {regionalOptions.map((opt) => {
              const active = opt.id === current.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedId(opt.id)}
                  className={`font-pixel text-[10px] px-3 py-1.5 border-2 cursor-pointer transition ${
                    active
                      ? 'bg-[#F2C94C] text-[#0B1A26] border-[#F2C94C]'
                      : 'bg-[#10283A] text-[#E6F4F8] border-[#2C5A70] hover:border-[#5FC3DC]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Cabeçalho principal */}
      <div className="flex flex-col lg:flex-row items-center gap-6 border-b-2 border-[#1F4458] pb-6">
        <div className="flex gap-3 shrink-0">
          <div className="w-32 h-32 bg-[#0D2232] border-2 border-[#2C5A70] flex flex-col items-center justify-center p-1.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={current.spriteNormal}
              alt={`${dexData.label} - ${current.fullLabel}`}
              className="w-24 h-24 object-contain pixelated"
            />
            <span className="font-mono text-[10px] text-[#8FB3C2]">NORMAL</span>
          </div>
          <div className="w-32 h-32 bg-[#0D2232] border-2 border-[#2C5A70] flex flex-col items-center justify-center p-1.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={current.spriteShiny}
              alt={`${dexData.label} Shiny - ${current.fullLabel}`}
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
            {capturedBadge}
            <span className="font-mono text-[11px] px-2 py-0.5 bg-[#0D2232] border border-[#2C5A70] text-[#9BE7A8]">
              {current.label}
            </span>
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
          </div>

          <h1 className="px-title text-2xl sm:text-3xl text-white">
            {current.id === 'default' ? dexData.label : current.fullLabel}
          </h1>
          {dexData.genus && <p className="text-sm text-[#A9C7D2]">{dexData.genus}</p>}

          <div className="flex flex-wrap justify-center lg:justify-start gap-2 pt-1">
            {(current.types ?? dexData.types).map((t) => {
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
          {view.heightMeters && <div>ALTURA: {view.heightMeters} m</div>}
          {view.weightKg && <div>PESO: {view.weightKg} kg</div>}
          {view.baseExp != null && <div>EXP BASE: {view.baseExp}</div>}
          {dexData.captureRate != null && <div>TAXA CAPTURA: {dexData.captureRate}</div>}
        </div>
      </div>

      {/* Descrição geral + Origem do nome + Curiosidades (sem descrições por jogo) */}
      <div className="bg-[#0D2232] border-2 border-[#2C5A70] p-4 sm:p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-pixel text-[10px] text-[#F2C94C] uppercase">
            DESCRIÇÃO DA POKÉDEX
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

        {current.description && (
          <p className="text-sm text-[#E6F4F8] leading-relaxed">{current.description}</p>
        )}

        {current.biology && (
        <div className="border-t border-[#1F4458] pt-3.5 space-y-1.5">
          <div className="font-pixel text-[10px] text-[#F2C94C] uppercase">
            BIOLOGIA
          </div>
          <p className="text-xs sm:text-sm text-[#C9E0E8] leading-relaxed">{current.biology}</p>
        </div>
        )}

        {current.origin && (
        <div className="border-t border-[#1F4458] pt-3.5 space-y-1.5">
          <div className="font-pixel text-[10px] text-[#F2C94C] uppercase">
            ORIGEM
          </div>
          <p className="text-xs sm:text-sm text-[#C9E0E8] leading-relaxed">{current.origin}</p>
        </div>
        )}

        <div className="border-t border-[#1F4458] pt-3.5 space-y-1.5">
          <div className="font-pixel text-[10px] text-[#F2C94C] uppercase">
            ORIGEM DO NOME
          </div>
          <p className="text-xs sm:text-sm text-[#C9E0E8] leading-relaxed">{current.nameOrigin ?? 'Origem do nome não detalhada na fonte atual.'}</p>
        </div>

        {current.trivia && (
          <div className="border-t border-[#1F4458] pt-3.5 space-y-1.5">
            <div className="font-pixel text-[10px] text-[#F2C94C] uppercase">
              CURIOSIDADES
            </div>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-[#C9E0E8] leading-relaxed">
              {triviaItems(current.trivia).map((item, i) => (
                <li key={i}>
                  {item.text}
                  {item.subs.length > 0 && (
                    <ul className="list-[circle] pl-5 mt-1.5 space-y-1">
                      {item.subs.map((s, j) => (
                        <li key={j}>{s}</li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="px-card p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-pixel text-xs text-[#F2C94C] uppercase">STATS BASE</h2>
                  <span className="font-mono text-xs text-[#A9C7D2]">
                    TOTAL: {view.totalStats}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {view.stats.map((s) => {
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
                  {view.abilities.map((a) => (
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
                  {view.effectiveness.weak4x.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[#F0A39C]">4x Dano:</span>
                      {view.effectiveness.weak4x.map((t) => {
                        const b = renderTypeBadgeProps(t);
                        return (
                          <span key={t} className="px-1.5 py-0.5 text-[10px]" style={b.style}>
                            {b.label}
                          </span>
                        );
                      })}
                    </div>
                  )}
                  {view.effectiveness.weak2x.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[#F2C94C]">2x Dano:</span>
                      {view.effectiveness.weak2x.map((t) => {
                        const b = renderTypeBadgeProps(t);
                        return (
                          <span key={t} className="px-1.5 py-0.5 text-[10px]" style={b.style}>
                            {b.label}
                          </span>
                        );
                      })}
                    </div>
                  )}
                  {view.effectiveness.resist05x.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[#8FB3C2]">0.5x Dano:</span>
                      {view.effectiveness.resist05x.map((t) => {
                        const b = renderTypeBadgeProps(t);
                        return (
                          <span key={t} className="px-1.5 py-0.5 text-[10px]" style={b.style}>
                            {b.label}
                          </span>
                        );
                      })}
                    </div>
                  )}
                  {view.effectiveness.resist025x.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[#8FB3C2]">0.25x Dano:</span>
                      {view.effectiveness.resist025x.map((t) => {
                        const b = renderTypeBadgeProps(t);
                        return (
                          <span key={t} className="px-1.5 py-0.5 text-[10px]" style={b.style}>
                            {b.label}
                          </span>
                        );
                      })}
                    </div>
                  )}
                  {view.effectiveness.immune0x.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[#5DBE62]">0x Imune:</span>
                      {view.effectiveness.immune0x.map((t) => {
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

{registeredSlot}
{capturedSlot}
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
                      evo.id === dexData.id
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
          {view.levelUpMoves.length > 0 && (
            <div className="px-card p-4 space-y-3">
              <h2 className="font-pixel text-xs text-[#F2C94C] uppercase">
                GOLPES POR NÍVEL ({view.levelUpMoves.length}) • {refLabel}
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
                    {view.levelUpMoves.map((m, i) => {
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

          {(view.machineMoves.length > 0 || view.eggMoves.length > 0) && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {view.machineMoves.length > 0 && (
                <div className="px-card p-4 space-y-2.5">
                  <h2 className="font-pixel text-xs text-[#F2C94C] uppercase">
                    GOLPES POR TM / HM ({view.machineMoves.length}) • {refLabel}
                  </h2>
                  <div className="flex flex-wrap gap-1.5">
                    {view.machineMoves.map((m) => (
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

              {view.eggMoves.length > 0 && (
                <div className="px-card p-4 space-y-2.5">
                  <h2 className="font-pixel text-xs text-[#F2C94C] uppercase">
                    EGG MOVES ({view.eggMoves.length}) • {refLabel}
                  </h2>
                  <div className="flex flex-wrap gap-1.5">
                    {view.eggMoves.map((m) => (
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
    </>
  );
}
