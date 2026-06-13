import rawData from './n3_focus.json';

export interface FocusExample {
  jp: string;
  romaji: string;
  vi: string;
}

export interface FocusGrammar {
  id: string;
  group: string;
  title: string;
  romaji: string;
  meaning_vi: string;
  structure: string;
  explanation_vi: string;
  examples: FocusExample[];
  notes: string;
  related: string[];
}

export interface FocusParticle {
  id: string;
  title: string;
  romaji: string;
  meaning_vi: string;
  structure: string;
  explanation_vi: string;
  examples: FocusExample[];
  notes: string;
}

export interface FocusGroup {
  code: string;
  name: string;
  icon: string;
}

export interface ParticlePair {
  pair: string;
  key_diff: string;
  example: string;
}

export interface ParticleFill {
  id: string;
  sentence: string; // chứa "___" cho chỗ trống
  options: string[];
  answer: string;
  answer_index: number;
  explanation: string;
}

interface RawDataset {
  groups: FocusGroup[];
  grammar: FocusGrammar[];
  particles: FocusParticle[];
  particle_pairs: ParticlePair[];
  particle_fill: ParticleFill[];
}

const raw = rawData as RawDataset;

export const FOCUS_GROUPS: FocusGroup[] = raw.groups;
export const FOCUS_GRAMMAR: FocusGrammar[] = raw.grammar;
export const FOCUS_PARTICLES: FocusParticle[] = raw.particles;
export const PARTICLE_PAIRS: ParticlePair[] = raw.particle_pairs;
export const PARTICLE_FILL: ParticleFill[] = raw.particle_fill;

export const focusGrammarById = new Map(FOCUS_GRAMMAR.map(g => [g.id, g]));

/** Id cho store.learnedItems (tránh đụng kanji `k*` / grammar `n3-0xx` / compound `cw*`). */
export function focusKey(id: string): string {
  return `nf:${id}`;
}

const grammarByGroup = new Map<string, FocusGrammar[]>();
for (const g of FOCUS_GRAMMAR) {
  const arr = grammarByGroup.get(g.group);
  if (arr) arr.push(g);
  else grammarByGroup.set(g.group, [g]);
}

export function getGrammarByGroup(code: string): FocusGrammar[] {
  return grammarByGroup.get(code) ?? [];
}

export const FOCUS_GROUPS_WITH_ITEMS: FocusGroup[] = FOCUS_GROUPS.filter(g => grammarByGroup.has(g.code));

export function searchFocusGrammar(query: string): FocusGrammar[] {
  const q = query.trim().toLowerCase();
  if (!q) return FOCUS_GRAMMAR;
  return FOCUS_GRAMMAR.filter(g =>
    g.title.includes(q) ||
    g.romaji.toLowerCase().includes(q) ||
    g.meaning_vi.toLowerCase().includes(q) ||
    g.structure.toLowerCase().includes(q) ||
    g.explanation_vi.toLowerCase().includes(q)
  );
}

export const FOCUS_GRAMMAR_TOTAL = FOCUS_GRAMMAR.length;
export const FOCUS_PARTICLE_TOTAL = FOCUS_PARTICLES.length;
