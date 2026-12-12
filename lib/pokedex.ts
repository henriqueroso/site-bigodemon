import { typeInfo } from '@/lib/tipos';

const POKEDEX_TOTAL = 1025;

export interface PokemonStatEntry {
  name: string;
  label: string;
  value: number;
  effort: number;
}

export interface PokemonAbilityEntry {
  name: string;
  label: string;
  isHidden: boolean;
  description: string;
}

export interface PokemonMoveEntry {
  name: string;
  label: string;
  method: 'level-up' | 'machine' | 'egg' | 'tutor' | 'other';
  level: number;
  type: string | null;
  damageClass: string | null;
  power: number | null;
  accuracy: number | null;
}

export interface PokemonVarietyEntry {
  id: number;
  name: string;
  label: string;
  isDefault: boolean;
  sprite: string;
}

export interface EvolutionNode {
  id: number;
  name: string;
  label: string;
  sprite: string;
  conditionText: string | null;
}

export interface TypeEffectiveness {
  weak4x: string[];
  weak2x: string[];
  resist05x: string[];
  resist025x: string[];
  immune0x: string[];
}

export interface DexFlavorVersion {
  version: string;
  text: string;
}

export interface BulbapediaSections {
  articleUrl: string;
  biology: string | null;
  origin: string | null;
  nameOrigin: string | null;
  trivia: string | null; // itens separados por \n
}

export interface RegionalFormData {
  id: number;
  name: string;
  label: string;
  spriteNormal: string;
  spriteShiny: string;
  heightMeters: string | null;
  weightKg: string | null;
  baseExp: number | null;
  types: string[];
  stats: PokemonStatEntry[];
  totalStats: number;
  abilities: PokemonAbilityEntry[];
  effectiveness: TypeEffectiveness;
  referenceVersionGroup: string | null;
  levelUpMoves: PokemonMoveEntry[];
  machineMoves: PokemonMoveEntry[];
  eggMoves: PokemonMoveEntry[];
}

export interface FullPokemonDexData {
  id: number;
  name: string;
  label: string;
  genus: string;
  mainDescription: string;
  flavorEntries: DexFlavorVersion[];
  bulbapedia: BulbapediaSections;
  spriteNormal: string;
  spriteShiny: string;
  artworkNormal: string;
  artworkShiny: string;
  heightMeters: string | null;
  weightKg: string | null;
  captureRate: number | null;
  baseHappiness: number | null;
  baseExp: number | null;
  hatchSteps: number | null;
  genderRate: number | null; // -1 = sem gênero, 0..8 = oitavos de fêmea
  growthRate: string | null;
  habitat: string | null;
  generation: string | null;
  isLegendary: boolean;
  isMythical: boolean;
  eggGroups: string[];
  types: string[];
  stats: PokemonStatEntry[];
  totalStats: number;
  abilities: PokemonAbilityEntry[];
  effectiveness: TypeEffectiveness;
  evolutionChain: EvolutionNode[];
  varieties: PokemonVarietyEntry[];
  regionalForms: RegionalFormData[];
  referenceVersionGroup: string | null;
  levelUpMoves: PokemonMoveEntry[];
  machineMoves: PokemonMoveEntry[];
  eggMoves: PokemonMoveEntry[];
}

const STAT_LABELS: Record<string, string> = {
  hp: 'HP',
  attack: 'Ataque',
  defense: 'Defesa',
  'special-attack': 'Ataque Esp.',
  'special-defense': 'Defesa Esp.',
  speed: 'Velocidade',
};

const EGG_GROUP_PT: Record<string, string> = {
  monster: 'Monstro',
  water1: 'Água 1',
  water2: 'Água 2',
  water3: 'Água 3',
  bug: 'Inseto',
  flying: 'Voador',
  ground: 'Campo',
  fairy: 'Fada',
  plant: 'Planta',
  humanshape: 'Humanoide',
  mineral: 'Mineral',
  indeterminate: 'Amorfo',
  ditto: 'Ditto',
  dragon: 'Dragão',
  'no-eggs': 'Desconhecido (Não cruza)',
};

const GROWTH_RATE_PT: Record<string, string> = {
  slow: 'Lento (1.250.000 EXP)',
  medium: 'Médio (1.000.000 EXP)',
  fast: 'Rápido (800.000 EXP)',
  'medium-slow': 'Médio-Lento (1.059.860 EXP)',
  'slow-then-very-fast': 'Errático (600.000 EXP)',
  'fast-then-very-slow': 'Flutuante (1.640.000 EXP)',
};

const HABITAT_PT: Record<string, string> = {
  cave: 'Caverna',
  forest: 'Floresta',
  grassland: 'Campina / Pradaria',
  mountain: 'Montanha',
  rare: 'Raro / Desconhecido',
  'rough-terrain': 'Terreno Acidentado',
  sea: 'Mar / Oceano',
  urban: 'Urbano',
  'waters-edge': 'Beira d’água',
};

const VERSION_LABELS: Record<string, string> = {
  red: 'Red',
  blue: 'Blue',
  yellow: 'Yellow',
  gold: 'Gold',
  silver: 'Silver',
  crystal: 'Crystal',
  ruby: 'Ruby',
  sapphire: 'Sapphire',
  emerald: 'Emerald',
  firered: 'FireRed',
  leafgreen: 'LeafGreen',
  diamond: 'Diamond',
  pearl: 'Pearl',
  platinum: 'Platinum',
  heartgold: 'HeartGold',
  soulsilver: 'SoulSilver',
  black: 'Black',
  white: 'White',
  'black-2': 'Black 2',
  'white-2': 'White 2',
  x: 'X',
  y: 'Y',
  'omega-ruby': 'Omega Ruby',
  'alpha-sapphire': 'Alpha Sapphire',
  sun: 'Sun',
  moon: 'Moon',
  'ultra-sun': 'Ultra Sun',
  'ultra-moon': 'Ultra Moon',
  sword: 'Sword',
  shield: 'Shield',
  'legends-arceus': 'Legends: Arceus',
  scarlet: 'Scarlet',
  violet: 'Violet',
};

const VERSION_PRIORITY = [
  'scarlet-violet',
  'the-teal-mask',
  'the-indigo-disk',
  'sword-shield',
  'legends-arceus',
  'brilliant-diamond-shining-pearl',
  'ultra-sun-ultra-moon',
  'sun-moon',
  'omega-ruby-alpha-sapphire',
  'x-y',
];

function titleFromSlug(slug: string): string {
  return slug
    .split('-')
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ''))
    .join(' ');
}

function cleanText(raw: string): string {
  return raw.replace(/[\n\f\r\u00ad]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function extractIdFromUrl(url: string): number | null {
  const match = url.match(/\/(\d+)\/?$/);
  if (!match) return null;
  const num = Number(match[1]);
  return Number.isInteger(num) && num >= 1 ? num : null;
}

function spriteFromId(id: number, shiny = false): string {
  const base = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon';
  return shiny ? `${base}/shiny/${id}.png` : `${base}/${id}.png`;
}

function artworkFromId(id: number, shiny = false): string {
  const base =
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork';
  return shiny ? `${base}/shiny/${id}.png` : `${base}/${id}.png`;
}

const TIPOS_PT: Record<string, string> = {
  normal: 'Normal', fire: 'Fogo', water: 'Água', electric: 'Elétrico', grass: 'Planta', ice: 'Gelo',
  fighting: 'Lutador', poison: 'Venenoso', ground: 'Terrestre', flying: 'Voador', psychic: 'Psíquico',
  bug: 'Inseto', rock: 'Pedra', ghost: 'Fantasma', dragon: 'Dragão', dark: 'Sombrio', steel: 'Aço', fairy: 'Fada',
};
const TIPOS_RE = Object.keys(TIPOS_PT).join('|');

/** Ajusta o texto em inglês antes de traduzir (tipos e termos que o tradutor erra). */
function prepararParaTraduzir(t: string): string {
  const adj = 'Alolan|Galarian|Hisuian|Paldean';
  const regiao = (a: string) => ADJ_REGIAO_PT[a.toLowerCase()];
  return t
    .replace(new RegExp(`\\b(${adj}) (forms)\\b`, 'gi'), (_m, a: string) => `Formas de ${regiao(a)}`)
    .replace(new RegExp(`\\b(${adj}) (form)\\b`, 'gi'), (_m, a: string) => `Forma de ${regiao(a)}`)
    .replace(
      new RegExp(`\\b(${adj}) (Mr\\. Mime|Mr\\. Rime|Farfetch[’']d|[A-Z][\\w’'-]*)`, 'g'),
      (_m, a: string, nome: string) => `${nome} de ${regiao(a)}`
    )
    .replace(new RegExp(`\\b(${TIPOS_RE})-type Pokémon\\b`, 'gi'), (_m, x: string) => `Pokémon do tipo ${TIPOS_PT[x.toLowerCase()]}`)
    .replace(new RegExp(`\\b(${TIPOS_RE})-type\\b`, 'gi'), (_m, x: string) => `tipo ${TIPOS_PT[x.toLowerCase()]}`)
    .replace(/\bpholidote\b/gi, 'pangolin');
}

/** Corrige erros comuns do tradutor automático. */
function corrigirTraducao(t: string): string {
  return t
    .replace(new RegExp(`\\bPokémon (${TIPOS_RE.replace(/\b\w/g, (c) => c.toUpperCase())})\\b`, 'g'), (_m, x: string) => `Pokémon do tipo ${TIPOS_PT[x.toLowerCase()]}`)
    .replace(new RegExp(`\\b(tipo|tipos|do tipo) (${TIPOS_RE})\\b`, 'gi'), (_m, a: string, x: string) => `${a} ${TIPOS_PT[x.toLowerCase()]}`)
    .replace(/\bpholidote\b/gi, 'pangolim')
    .replace(/\b(?:de |do |da )?(Alolan|Galarian|Hisuian|Paldean)\b/g, (_m, a: string) => `de ${ADJ_REGIAO_PT[a.toLowerCase()]}`)
    .replace(/\s+([.,;:!?])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

async function traduzirTrecho(texto: string): Promise<string> {
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=pt&dt=t&q=${encodeURIComponent(texto)}`;
    const res = await fetch(url, { next: { revalidate: 604800 } });
    if (!res.ok) return texto;
    const data = (await res.json()) as unknown[];
    if (!Array.isArray(data) || !Array.isArray(data[0])) return texto;
    const traduzido = (data[0] as unknown[])
      .map((chunk) => (Array.isArray(chunk) && typeof chunk[0] === 'string' ? chunk[0] : ''))
      .join('');
    return traduzido.trim() || texto;
  } catch {
    return texto;
  }
}

/** Traduz texto em inglês para PT-BR (em blocos por frase, sem cortar textos longos); se falhar, devolve o original. */
async function translateToPt(text: string): Promise<string> {
  const clean = prepararParaTraduzir(cleanText(text));
  if (!clean) return '';
  const blocos: string[] = [];
  let atual = '';
  for (const f of splitSentences(clean)) {
    if (atual && (atual + ' ' + f).length > 1000) {
      blocos.push(atual);
      atual = f;
    } else {
      atual = atual ? `${atual} ${f}` : f;
    }
  }
  if (atual) blocos.push(atual);
  const partes = await Promise.all(blocos.map(traduzirTrecho));
  return corrigirTraducao(partes.join(' '));
}

/** Remove blocos [[File:...]], [[Image:...]] e [[Arquivo:...]] mesmo quando há [[links]] aninhados dentro da legenda. */
function removeWikiFileBlocks(text: string): string {
  let result = '';
  let i = 0;

  while (i < text.length) {
    if (text[i] === '[' && text[i + 1] === '[') {
      const prefix = text.slice(i + 2, i + 12).toLowerCase();
      if (
        prefix.startsWith('file:') ||
        prefix.startsWith('image:') ||
        prefix.startsWith('arquivo:') ||
        prefix.startsWith('imagem:')
      ) {
        let depth = 0;
        let j = i;
        while (j < text.length) {
          if (text[j] === '[' && text[j + 1] === '[') {
            depth++;
            j += 2;
          } else if (text[j] === ']' && text[j + 1] === ']') {
            depth--;
            j += 2;
            if (depth <= 0) break;
          } else {
            j++;
          }
        }
        i = j;
        continue;
      }
    }
    result += text[i];
    i++;
  }

  return result;
}

const REGIAO_ADJ: Record<string, string> = { alola: 'Alolan', galar: 'Galarian', hisui: 'Hisuian', paldea: 'Paldean' };
const ADJ_REGIAO_PT: Record<string, string> = { alolan: 'Alola', galarian: 'Galar', hisuian: 'Hisui', paldean: 'Paldea' };

function stripWikiMarkup(raw: string): string {
  let withoutFiles = removeWikiFileBlocks(raw).replace(/\{\|[\s\S]*?\|\}/g, ' ');
  // remove blocos <div>…</div> (legendas de galeria), do mais interno para o mais externo
  for (let k = 0; k < 6; k++) withoutFiles = withoutFiles.replace(/<div[^>]*>[^<]*<\/div>/gi, ' ');
  withoutFiles = withoutFiles
    .replace(/<\/?[a-z][^>]*>/gi, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\{\{rf\|([^{}|]+)\|([^{}|]+)(?:\|[^{}]*)?\}\}/gi, (_m, r: string, n: string) =>
      `${REGIAO_ADJ[r.trim().toLowerCase()] ?? r.trim()} ${n.trim()}`
    )
    .replace(/\{\{(?:wp|ga|pkmn|pkmn2)\|([^{}]*)\}\}/gi, (_m, a: string) => {
      const p = a.split('|').filter((x) => x && !x.includes('='));
      return p[p.length - 1] ?? '';
    })
    .replace(/\[https?:\/\/\S+\s+([^\]]+)\]/g, '$1');

  return withoutFiles
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '')
    .replace(/<ref[^/]*\/>/gi, '')
    .replace(/<gallery[^>]*>[\s\S]*?<\/gallery>/gi, '')
    .replace(/\{\{p\|([^|}]+)(?:\|[^}]*)?\}\}/gi, '$1')
    .replace(/\{\{m\|([^|}]+)(?:\|[^}]*)?\}\}/gi, '$1')
    .replace(/\{\{a\|([^|}]+)(?:\|[^}]*)?\}\}/gi, '$1')
    .replace(/\{\{t\|([^|}]+)(?:\|[^}]*)?\}\}/gi, '$1')
    .replace(/\{\{type\|([^|}]+)(?:\|[^}]*)?\}\}/gi, '$1')
    .replace(/\{\{[^{}]*\}\}/g, '')
    .replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, '$1')
    .replace(/'''?/g, '')
    .replace(/(?:thumb|thumbnail|frame|frameless|polegar|miniatura)\|(?:[^|\n]+\|)+[^.\n]+/gi, '')
    .replace(/^\*+\s*/gm, '• ')
    .replace(/\n{2,}/g, ' ')
    .replace(/\((?:For|See)\b[^)]*\)/g, '')
    .replace(/\s+([.,;:!?])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

interface WikiSection {
  level: number;
  title: string;
  body: string;
}

function parseWikiSections(wikitext: string): WikiSection[] {
  const re = /^(={2,6})\s*([^=\n]+?)\s*\1\s*$/gm;
  const heads: { level: number; title: string; start: number; end: number }[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(wikitext))) {
    heads.push({ level: m[1].length, title: m[2].trim(), start: m.index, end: m.index + m[0].length });
  }
  return heads.map((h, i) => ({
    level: h.level,
    title: h.title,
    body: wikitext.slice(h.end, heads[i + 1] ? heads[i + 1].start : wikitext.length),
  }));
}

const ANY_REGION = /alola|galar|hisui|paldea/i;
const NAME_ORIGIN = /name origin/i;
const EVOLUCAO = /\bevol(?:ve|ves|ved|ving|ution|utions)\b/i;

function splitSentences(t: string): string[] {
  return t.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
}

/** Corta no fim de uma frase, sem passar de `max` caracteres. */
function limitar(t: string, max: number): string {
  if (t.length <= max) return t;
  let out = '';
  for (const f of splitSentences(t)) {
    if ((out + ' ' + f).trim().length > max) break;
    out = (out + ' ' + f).trim();
  }
  return out || t.slice(0, max);
}

/** Frases que só avisam que existe forma regional (isso já aparece em outro lugar da página). */
const FORMAS = /\bregional forms?\b|\b(?:has|have)\s+(?:an?\s+)?(?:Alolan|Galarian|Hisuian|Paldean)\s+forms?\b/i;

const MIDIA = /\b(?:anime|manga|Pokémon the Series|Pokémon Adventures|Path to the Pokémon League|Pokémon Journeys|Pokémon Horizons|Pokémon Origins|Mystery Dungeon)\b/i;

function tidy(t: string, dropEvolution: boolean): string {
  if (dropEvolution) {
    t = t
      .replace(/As (?:mentioned|noted|seen|shown) in (?:the )?(?:Pokémon )?Sleep Style Dex(?: (?:of|in) Pokémon Sleep)?,?\s*/gi, '')
      .replace(/\b(?:Pokémon )?Sleep Style Dex\b/gi, '')
      .replace(/(?<=^|[.!?]\s)[^.!?|]*\|\s*[^.!?|]*?(?=\s(?:A|An|The|It|They|Its|In|On|Their|These|This|Some|When|If|As|While)\s)/g, ' ')
      .replace(/\s\|\s/g, ' ');
    t = t.replace(/\([^()]*(?:anime|manga|Pokémon the Series|Pokémon Adventures|Pokémon Journeys|Pokémon Horizons|Pokémon Origins)[^()]*\)/gi, '');
  }
  const frases = splitSentences(t).filter((f) => !(dropEvolution && (EVOLUCAO.test(f) || MIDIA.test(f) || FORMAS.test(f))));
  return frases.join(' ').replace(/\s+/g, ' ').trim();
}

async function fetchWikiSections(englishName: string) {
  const pageTitle = `${englishName.replace(/\s+/g, '_')}_(Pokémon)`;
  const articleUrl = `https://bulbapedia.bulbagarden.net/wiki/${encodeURIComponent(pageTitle)}`;
  try {
    const res = await fetch(
      `https://bulbapedia.bulbagarden.net/w/api.php?action=parse&format=json&page=${encodeURIComponent(
        pageTitle
      )}&prop=wikitext&redirects=1`,
      {
        headers: { 'User-Agent': 'BigodedexCobblemon/1.0 (https://github.com/cobblemon)' },
        next: { revalidate: 604800 },
      }
    );
    if (!res.ok) return { articleUrl, sections: null };
    const json = (await res.json()) as { parse?: { wikitext?: { '*'?: string } } };
    const wt = json.parse?.wikitext?.['*'];
    return { articleUrl, sections: wt ? parseWikiSections(wt) : null };
  } catch {
    return { articleUrl, sections: null };
  }
}

/** Biologia, origem, origem do nome e curiosidades da Bulbapedia. Com `region`, pega só o que é da forma regional. */
async function buildBulbapedia(
  sections: WikiSection[],
  region: RegExp | null,
  articleUrl: string
): Promise<BulbapediaSections> {
  const grupo = (re: RegExp): WikiSection[] | null => {
    const idx = sections.findIndex((s) => re.test(s.title));
    if (idx < 0) return null;
    const g = [sections[idx]];
    for (let i = idx + 1; i < sections.length && sections[i].level > sections[idx].level; i++) g.push(sections[i]);
    return g;
  };

  const prosa = (g: WikiSection[] | null, tiraNomeOrigem: boolean, dropEvo: boolean): string | null => {
    if (!g) return null;
    const subs = g.slice(1).filter((s) => !(tiraNomeOrigem && NAME_ORIGIN.test(s.title)));
    const bodies = region
      ? subs.filter((s) => region.test(s.title)).map((s) => s.body)
      : [g[0].body, ...subs.map((s) => s.body)];
    let t = tidy(stripWikiMarkup(bodies.join('\n')), dropEvo);
    if (region && t.length <= 25) {
      const todos = tidy(stripWikiMarkup([g[0], ...subs].map((s) => s.body).join('\n')), dropEvo);
      t = splitSentences(todos).filter((f) => region.test(f)).join(' ');
    }
    return t.length > 25 ? limitar(t, 2500) : null;
  };

  // Curiosidades: mantém a hierarquia (item principal e seus subitens, como na Bulbapedia)
  const gTrivia = grupo(/^Trivia$/i);
  const itens: { n: number; t: string }[] = [];
  if (gTrivia) {
    const grupos: { t: string; subs: string[] }[] = [];
    for (const linha of gTrivia.map((s) => s.body).join('\n').split('\n')) {
      const mm = linha.match(/^(\*+)\s*(.*)$/);
      if (!mm) continue;
      const t = tidy(stripWikiMarkup(mm[2]), false);
      if (t.length < 8) continue;
      if (mm[1].length === 1 || grupos.length === 0) grupos.push({ t, subs: [] });
      else grupos[grupos.length - 1].subs.push(t);
    }
    for (const g of grupos.slice(0, 15)) {
      if (region && !region.test([g.t, ...g.subs].join(' '))) continue;
      itens.push({ n: 1, t: limitar(g.t, 350) });
      for (const s of g.subs.slice(0, 10)) itens.push({ n: 2, t: limitar(s, 350) });
    }
  }

  const bio = prosa(grupo(/^Biology$/i), true, true);
  const origem = prosa(grupo(/^Origin$/i), true, true);
  const nomeOrigem = prosa(grupo(/^Name origin$/i), false, false);

  const [biology, origin, nameOrigin, trivia] = await Promise.all([
    bio ? translateToPt(bio) : Promise.resolve(null),
    origem ? translateToPt(origem) : Promise.resolve(null),
    nomeOrigem ? translateToPt(nomeOrigem) : Promise.resolve(null),
    itens.length
      ? Promise.all(itens.map((i) => translateToPt(i.t))).then((a) =>
          a.map((t, k) => (itens[k].n === 2 ? '\t' : '') + t).join('\n')
        )
      : Promise.resolve(null),
  ]);
  return { articleUrl, biology, origin, nameOrigin, trivia };
}

async function fetchBulbapediaInfo(englishName: string): Promise<BulbapediaSections> {
  const { articleUrl, sections } = await fetchWikiSections(englishName);
  if (!sections) return { articleUrl, biology: null, origin: null, nameOrigin: null, trivia: null };
  return buildBulbapedia(sections, null, articleUrl);
}

interface PokeApiTypeRelations {
  double_damage_from?: { name: string }[];
  half_damage_from?: { name: string }[];
  no_damage_from?: { name: string }[];
}

async function computeEffectiveness(types: string[]): Promise<TypeEffectiveness> {
  const multipliers = new Map<string, number>();

  await Promise.all(
    types.map(async (t) => {
      try {
        const res = await fetch(`https://pokeapi.co/api/v2/type/${t}`, {
          next: { revalidate: 86400 },
        });
        if (!res.ok) return;
        const json = (await res.json()) as { damage_relations?: PokeApiTypeRelations };
        const rel = json.damage_relations;

        for (const d of rel?.double_damage_from ?? []) {
          multipliers.set(d.name, (multipliers.get(d.name) ?? 1) * 2);
        }
        for (const h of rel?.half_damage_from ?? []) {
          multipliers.set(h.name, (multipliers.get(h.name) ?? 1) * 0.5);
        }
        for (const n of rel?.no_damage_from ?? []) {
          multipliers.set(n.name, 0);
        }
      } catch {
        // ignora falha de tipo individual
      }
    })
  );

  const weak4x: string[] = [];
  const weak2x: string[] = [];
  const resist05x: string[] = [];
  const resist025x: string[] = [];
  const immune0x: string[] = [];

  for (const [atkType, mult] of multipliers.entries()) {
    if (mult === 0) immune0x.push(atkType);
    else if (mult >= 4) weak4x.push(atkType);
    else if (mult > 1) weak2x.push(atkType);
    else if (mult <= 0.25) resist025x.push(atkType);
    else if (mult < 1) resist05x.push(atkType);
  }

  return { weak4x, weak2x, resist05x, resist025x, immune0x };
}

interface EvolutionDetail {
  min_level?: number | null;
  trigger?: { name?: string } | null;
  item?: { name?: string } | null;
  held_item?: { name?: string } | null;
  min_happiness?: number | null;
  time_of_day?: string | null;
  known_move?: { name?: string } | null;
}

interface ChainLink {
  species: { name: string; url: string };
  evolution_details?: EvolutionDetail[];
  evolves_to: ChainLink[];
}

function formatEvolutionConditionPt(details?: EvolutionDetail[]): string | null {
  const d = details?.[0];
  if (!d) return null;
  const parts: string[] = [];
  if (d.min_level) parts.push(`Nível ${d.min_level}`);
  if (d.item?.name) parts.push(`Usar ${titleFromSlug(d.item.name)}`);
  if (d.held_item?.name) parts.push(`Segurando ${titleFromSlug(d.held_item.name)}`);
  if (d.min_happiness) parts.push(`Amizade (${d.min_happiness}+)`);
  if (d.known_move?.name) parts.push(`Sabendo ${titleFromSlug(d.known_move.name)}`);
  if (d.time_of_day === 'day') parts.push('Durante o dia');
  if (d.time_of_day === 'night') parts.push('À noite');
  if (parts.length === 0 && d.trigger?.name) {
    if (d.trigger.name === 'trade') parts.push('Troca');
    else if (d.trigger.name === 'use-item') parts.push('Item especial');
    else parts.push(titleFromSlug(d.trigger.name));
  }
  return parts.length > 0 ? parts.join(' • ') : null;
}

async function fetchEvolutionChain(chainUrl?: string | null): Promise<EvolutionNode[]> {
  if (!chainUrl) return [];
  try {
    const res = await fetch(chainUrl, { next: { revalidate: 86400 } });
    if (!res.ok) return [];
    const data = (await res.json()) as { chain?: ChainLink };
    if (!data.chain) return [];

    const nodes: EvolutionNode[] = [];
    const walk = (link: ChainLink, detailFromParent?: EvolutionDetail[]) => {
      const id = extractIdFromUrl(link.species.url);
      if (id && id <= POKEDEX_TOTAL) {
        nodes.push({
          id,
          name: link.species.name,
          label: titleFromSlug(link.species.name),
          sprite: spriteFromId(id, false),
          conditionText: formatEvolutionConditionPt(detailFromParent),
        });
      }
      for (const next of link.evolves_to ?? []) {
        walk(next, next.evolution_details);
      }
    };

    walk(data.chain);
    return nodes;
  } catch {
    return [];
  }
}

async function fetchAbilityDetails(
  rawAbilities: { is_hidden: boolean; ability: { name: string; url: string } }[]
): Promise<PokemonAbilityEntry[]> {
  return Promise.all(
    rawAbilities.map(async (item) => {
      let description = '';
      try {
        const res = await fetch(item.ability.url, { next: { revalidate: 604800 } });
        if (res.ok) {
          const json = await res.json();
          const ptFlavor = Array.isArray(json.flavor_text_entries)
            ? [...json.flavor_text_entries]
                .reverse()
                .find((f: { language?: { name?: string } }) =>
                  ['pt-BR', 'pt'].includes(f.language?.name ?? '')
                )
            : null;
          const enEffect = Array.isArray(json.effect_entries)
            ? json.effect_entries.find(
                (e: { language?: { name?: string } }) => e.language?.name === 'en'
              )
            : null;
          const enFlavor = Array.isArray(json.flavor_text_entries)
            ? [...json.flavor_text_entries]
                .reverse()
                .find((f: { language?: { name?: string } }) => f.language?.name === 'en')
            : null;

          if (ptFlavor?.flavor_text) {
            description = cleanText(ptFlavor.flavor_text);
          } else if (enEffect?.short_effect || enFlavor?.flavor_text) {
            description = await translateToPt(enEffect?.short_effect ?? enFlavor?.flavor_text);
          }
        }
      } catch {
        // ignora falha de habilidade individual
      }

      return {
        name: item.ability.name,
        label: titleFromSlug(item.ability.name),
        isHidden: Boolean(item.is_hidden),
        description: description || 'Sem descrição detalhada disponível.',
      };
    })
  );
}

interface RawMoveVersionDetail {
  level_learned_at: number;
  move_learn_method: { name: string };
  version_group?: { name: string };
}

interface RawMoveSlot {
  move: { name: string; url: string };
  version_group_details: RawMoveVersionDetail[];
}

function pickReferenceVersionGroup(rawMoves: RawMoveSlot[]): string | null {
  const available = new Set<string>();
  for (const m of rawMoves) {
    for (const d of m.version_group_details ?? []) {
      if (d.version_group?.name) available.add(d.version_group.name);
    }
  }

  for (const vg of VERSION_PRIORITY) {
    if (available.has(vg)) return vg;
  }

  const all = Array.from(available);
  return all.length > 0 ? all[all.length - 1] : null;
}

async function buildMovesLists(rawMoves: RawMoveSlot[]) {
  const refVersionGroup = pickReferenceVersionGroup(rawMoves);

  const levelUpEntries: {
    name: string;
    url: string;
    method: 'level-up';
    level: number;
  }[] = [];
  const machineEntries: {
    name: string;
    url: string;
    method: 'machine';
    level: number;
  }[] = [];
  const eggEntries: {
    name: string;
    url: string;
    method: 'egg';
    level: number;
  }[] = [];

  for (const m of rawMoves) {
    const details = Array.isArray(m.version_group_details) ? m.version_group_details : [];
    const filtered = refVersionGroup
      ? details.filter((d) => d.version_group?.name === refVersionGroup)
      : details;

    for (const d of filtered) {
      const methodName = d.move_learn_method?.name;
      if (methodName === 'level-up') {
        levelUpEntries.push({
          name: m.move.name,
          url: m.move.url,
          method: 'level-up',
          level: Number(d.level_learned_at ?? 0),
        });
      } else if (methodName === 'machine') {
        machineEntries.push({
          name: m.move.name,
          url: m.move.url,
          method: 'machine',
          level: 0,
        });
      } else if (methodName === 'egg') {
        eggEntries.push({
          name: m.move.name,
          url: m.move.url,
          method: 'egg',
          level: 0,
        });
      }
    }
  }

  const dedupeByName = <T extends { name: string; level: number }>(
    list: T[],
    isLevelUp: boolean
  ): T[] => {
    const map = new Map<string, T>();
    for (const item of list) {
      const existing = map.get(item.name);
      if (!existing) {
        map.set(item.name, item);
      } else if (
        isLevelUp &&
        item.level > 0 &&
        (existing.level === 0 || item.level < existing.level)
      ) {
        map.set(item.name, item);
      }
    }
    return Array.from(map.values());
  };

  const levelUpSorted = dedupeByName(levelUpEntries, true).sort(
    (a, b) => a.level - b.level || a.name.localeCompare(b.name)
  );
  const machineSorted = dedupeByName(machineEntries, false).sort((a, b) =>
    a.name.localeCompare(b.name)
  );
  const eggSorted = dedupeByName(eggEntries, false).sort((a, b) =>
    a.name.localeCompare(b.name)
  );

  const uniqueUrls = Array.from(
    new Set([...levelUpSorted, ...machineSorted, ...eggSorted].map((m) => m.url))
  );
  const metaMap = new Map<
    string,
    { type: string | null; damageClass: string | null; power: number | null; accuracy: number | null }
  >();

  await Promise.all(
    uniqueUrls.map(async (url) => {
      try {
        const res = await fetch(url, { next: { revalidate: 604800 } });
        if (!res.ok) return;
        const j = await res.json();
        metaMap.set(url, {
          type: j.type?.name ?? null,
          damageClass: j.damage_class?.name ?? null,
          power: typeof j.power === 'number' ? j.power : null,
          accuracy: typeof j.accuracy === 'number' ? j.accuracy : null,
        });
      } catch {
        // ignora falha de move individual
      }
    })
  );

  const hydrate = <T extends PokemonMoveEntry['method']>(item: {
    name: string;
    url: string;
    method: T;
    level: number;
  }): PokemonMoveEntry => {
    const meta = metaMap.get(item.url);
    return {
      name: item.name,
      label: titleFromSlug(item.name),
      method: item.method,
      level: item.level,
      type: meta?.type ?? null,
      damageClass: meta?.damageClass ?? null,
      power: meta?.power ?? null,
      accuracy: meta?.accuracy ?? null,
    };
  };

  return {
    referenceVersionGroup: refVersionGroup,
    levelUpMoves: levelUpSorted.map(hydrate),
    machineMoves: machineSorted.map(hydrate),
    eggMoves: eggSorted.map(hydrate),
  };
}

async function buildRegionalForm(poke: any): Promise<RegionalFormData> {
  const id = Number(poke.id);
  const types: string[] = (poke.types ?? [])
    .slice()
    .sort((a: { slot: number }, b: { slot: number }) => a.slot - b.slot)
    .map((t: { type: { name: string } }) => t.type.name);
  const stats: PokemonStatEntry[] = (poke.stats ?? []).map(
    (s: { base_stat: number; effort: number; stat: { name: string } }) => ({
      name: s.stat.name,
      label: STAT_LABELS[s.stat.name] ?? titleFromSlug(s.stat.name),
      value: Number(s.base_stat ?? 0),
      effort: Number(s.effort ?? 0),
    })
  );
  const [abilities, effectiveness, moves] = await Promise.all([
    fetchAbilityDetails(Array.isArray(poke.abilities) ? poke.abilities : []),
    computeEffectiveness(types),
    buildMovesLists(Array.isArray(poke.moves) ? poke.moves : []),
  ]);
  return {
    id,
    name: String(poke.name),
    label: titleFromSlug(String(poke.name)),
    spriteNormal: poke.sprites?.front_default || spriteFromId(id, false),
    spriteShiny: poke.sprites?.front_shiny || spriteFromId(id, true),
    heightMeters: typeof poke.height === 'number' ? (poke.height / 10).toFixed(1) : null,
    weightKg: typeof poke.weight === 'number' ? (poke.weight / 10).toFixed(1) : null,
    baseExp: typeof poke.base_experience === 'number' ? poke.base_experience : null,
    types,
    stats,
    totalStats: stats.reduce((acc, s) => acc + s.value, 0),
    abilities,
    effectiveness,
    ...moves,
  };
}

async function fetchRegionalForms(
  varieties: { is_default: boolean; pokemon: { name: string; url: string } }[] | undefined
): Promise<RegionalFormData[]> {
  const regionais = (varieties ?? []).filter(
    (v) => !v.is_default && /-(alola|galar|hisui|paldea)/.test(v.pokemon.name)
  );
  const forms = await Promise.all(
    regionais.map(async (v) => {
      try {
        const res = await fetch(v.pokemon.url, { next: { revalidate: 86400 } });
        if (!res.ok) return null;
        return await buildRegionalForm(await res.json());
      } catch {
        return null;
      }
    })
  );
  return forms.filter((f): f is RegionalFormData => f !== null);
}

export async function getFullPokemonDexData(pokeId: number): Promise<FullPokemonDexData | null> {
  if (!Number.isInteger(pokeId) || pokeId < 1 || pokeId > POKEDEX_TOTAL) return null;

  const [pokeRes, speciesRes] = await Promise.all([
    fetch(`https://pokeapi.co/api/v2/pokemon/${pokeId}`, { next: { revalidate: 86400 } }),
    fetch(`https://pokeapi.co/api/v2/pokemon-species/${pokeId}`, { next: { revalidate: 86400 } }),
  ]);

  if (!pokeRes.ok) return null;

  const poke = await pokeRes.json();
  const species = speciesRes.ok ? await speciesRes.json() : null;

  const slugName = String(poke.name ?? `pokemon-${pokeId}`);
  const label = titleFromSlug(slugName);

  const types: string[] = Array.isArray(poke.types)
    ? poke.types
        .slice()
        .sort((a: { slot: number }, b: { slot: number }) => a.slot - b.slot)
        .map((t: { type: { name: string } }) => t.type.name)
    : [];

  const stats: PokemonStatEntry[] = Array.isArray(poke.stats)
    ? poke.stats.map((s: { base_stat: number; effort: number; stat: { name: string } }) => ({
        name: s.stat.name,
        label: STAT_LABELS[s.stat.name] ?? titleFromSlug(s.stat.name),
        value: Number(s.base_stat ?? 0),
        effort: Number(s.effort ?? 0),
      }))
    : [];

  const totalStats = stats.reduce((acc, s) => acc + s.value, 0);

  // Categoria / Gênero traduzido
  const genera: { genus: string; language: { name: string } }[] = Array.isArray(species?.genera)
    ? species.genera
    : [];
  const ptGenus = genera.find((g) => ['pt-BR', 'pt'].includes(g.language?.name ?? ''))?.genus;
  const enGenus = genera.find((g) => g.language?.name === 'en')?.genus;
  const genus = ptGenus ?? (enGenus ? await translateToPt(enGenus) : '');

  // Entradas da Pokédex de múltiplas versões (priorizando PT e traduzindo EN)
  const rawFlavors: {
    flavor_text: string;
    language: { name: string };
    version?: { name?: string };
  }[] = Array.isArray(species?.flavor_text_entries) ? species.flavor_text_entries : [];

  const byVersion = new Map<string, { text: string; isPt: boolean }>();
  for (const f of rawFlavors) {
    const lang = f.language?.name ?? '';
    const ver = f.version?.name ?? 'geral';
    const isPt = lang === 'pt-BR' || lang === 'pt';
    if (!isPt && lang !== 'en') continue;
    const existing = byVersion.get(ver);
    if (!existing || (!existing.isPt && isPt)) {
      byVersion.set(ver, { text: cleanText(f.flavor_text), isPt });
    }
  }

  const selectedVersions = Array.from(byVersion.entries()).slice(-6).reverse();
  const flavorEntries: DexFlavorVersion[] = await Promise.all(
    selectedVersions.map(async ([ver, entry]) => ({
      version: VERSION_LABELS[ver] ?? titleFromSlug(ver),
      text: entry.isPt ? entry.text : await translateToPt(entry.text),
    }))
  );

  // Combina as descrições mais distintas para formar uma descrição rica em português
  // Uma única descrição geral (a mais recente); as por jogo não são exibidas
  const mainDescription = flavorEntries[0]?.text ?? '';

  const eggGroups: string[] = Array.isArray(species?.egg_groups)
    ? species.egg_groups.map((eg: { name: string }) => EGG_GROUP_PT[eg.name] ?? titleFromSlug(eg.name))
    : [];

  const varieties: PokemonVarietyEntry[] = Array.isArray(species?.varieties)
    ? species.varieties
        .map((v: { is_default: boolean; pokemon: { name: string; url: string } }) => {
          const vId = extractIdFromUrl(v.pokemon.url) ?? pokeId;
          return {
            id: vId,
            name: v.pokemon.name,
            label: titleFromSlug(v.pokemon.name),
            isDefault: Boolean(v.is_default),
            sprite: spriteFromId(vId, false),
          };
        })
    : [];

  const [abilities, effectiveness, evolutionChain, movesLists, bulbapedia] = await Promise.all([
    fetchAbilityDetails(Array.isArray(poke.abilities) ? poke.abilities : []),
    computeEffectiveness(types),
    fetchEvolutionChain(species?.evolution_chain?.url),
    buildMovesLists(Array.isArray(poke.moves) ? poke.moves : []),
    fetchBulbapediaInfo(label),
  ]);
  const regionalForms = await fetchRegionalForms(species?.varieties);

  const hatchCounter = typeof species?.hatch_counter === 'number' ? species.hatch_counter : null;
  const growthSlug = species?.growth_rate?.name as string | undefined;
  const habitatSlug = species?.habitat?.name as string | undefined;
  const genSlug = species?.generation?.name as string | undefined;

  return {
    id: pokeId,
    name: slugName,
    label,
    genus,
    mainDescription,
    flavorEntries,
    bulbapedia,
    spriteNormal: poke.sprites?.front_default || spriteFromId(pokeId, false),
    spriteShiny: poke.sprites?.front_shiny || spriteFromId(pokeId, true),
    artworkNormal:
      poke.sprites?.other?.['official-artwork']?.front_default || artworkFromId(pokeId, false),
    artworkShiny:
      poke.sprites?.other?.['official-artwork']?.front_shiny || artworkFromId(pokeId, true),
    heightMeters: typeof poke.height === 'number' ? (poke.height / 10).toFixed(1) : null,
    weightKg: typeof poke.weight === 'number' ? (poke.weight / 10).toFixed(1) : null,
    captureRate: typeof species?.capture_rate === 'number' ? species.capture_rate : null,
    baseHappiness: typeof species?.base_happiness === 'number' ? species.base_happiness : null,
    baseExp: typeof poke.base_experience === 'number' ? poke.base_experience : null,
    hatchSteps: hatchCounter != null ? (hatchCounter + 1) * 255 : null,
    genderRate: typeof species?.gender_rate === 'number' ? species.gender_rate : null,
    growthRate: growthSlug ? GROWTH_RATE_PT[growthSlug] ?? titleFromSlug(growthSlug) : null,
    habitat: habitatSlug ? HABITAT_PT[habitatSlug] ?? titleFromSlug(habitatSlug) : null,
    generation: genSlug ? genSlug.replace('generation-', 'Geração ').toUpperCase() : null,
    isLegendary: Boolean(species?.is_legendary),
    isMythical: Boolean(species?.is_mythical),
    eggGroups,
    types,
    stats,
    totalStats,
    abilities,
    effectiveness,
    evolutionChain,
    varieties,
    regionalForms,
    ...movesLists,
  };
}

export function renderTypeBadgeProps(typeSlug: string) {
  const info = typeInfo(typeSlug);
  return {
    label: info ? `${info.icon} ${info.name}` : titleFromSlug(typeSlug),
    style: info
      ? { background: info.bg, color: info.fg }
      : { background: '#0D2232', color: '#E6F4F8', border: '1px solid #2C5A70' },
  };
}