// Sinh câu hỏi trắc nghiệm từ flashcard (chế độ "Trắc nghiệm") và cặp ghép (chế độ "Ghép thẻ").
import type { ChoiceQuestion, CourseCard } from '@/data/course';
import { seededShuffle } from './course-queue';

export type QuizKind = 'meaning' | 'word' | 'reading';
export type QuizDirection = 'mixed' | QuizKind;

export const QUIZ_DIRECTIONS: { id: QuizDirection; label: string }[] = [
  { id: 'mixed', label: 'Trộn các dạng' },
  { id: 'meaning', label: 'Nhật → nghĩa' },
  { id: 'word', label: 'Nghĩa → Nhật' },
  { id: 'reading', label: 'Cách đọc' },
];

const SECTION: Record<QuizKind, string> = {
  meaning: 'Chọn nghĩa đúng',
  word: 'Chọn từ tiếng Nhật đúng',
  reading: 'Chọn cách đọc đúng',
};

// Dữ liệu gốc mã hoá dấu tiếng Việt thành thực thể HTML (t&iacute; → tí).
const ENTITIES: Record<string, string> = {
  nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", hellip: '…', ndash: '–', mdash: '—',
  agrave: 'à', aacute: 'á', acirc: 'â', atilde: 'ã', egrave: 'è', eacute: 'é', ecirc: 'ê',
  igrave: 'ì', iacute: 'í', ograve: 'ò', oacute: 'ó', ocirc: 'ô', otilde: 'õ',
  ugrave: 'ù', uacute: 'ú', yacute: 'ý', abreve: 'ă', dstrok: 'đ', itilde: 'ĩ', utilde: 'ũ',
  Agrave: 'À', Aacute: 'Á', Acirc: 'Â', Atilde: 'Ã', Egrave: 'È', Eacute: 'É', Ecirc: 'Ê',
  Igrave: 'Ì', Iacute: 'Í', Ograve: 'Ò', Oacute: 'Ó', Ocirc: 'Ô', Otilde: 'Õ',
  Ugrave: 'Ù', Uacute: 'Ú', Yacute: 'Ý', Abreve: 'Ă', Dstrok: 'Đ',
};
let entityDecoder: HTMLTextAreaElement | null = null;

export function decodeEntities(s: string): string {
  return s.replace(/&(#\d+|#x[0-9a-f]+|[a-z]+\d*);/gi, (m, e: string) => {
    if (e[0] === '#') return String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
    if (e in ENTITIES) return ENTITIES[e];
    if (typeof document === 'undefined') return m;
    entityDecoder ??= document.createElement('textarea');
    entityDecoder.innerHTML = m;
    return entityDecoder.value;
  });
}

/** Văn bản thuần, bỏ furigana và thẻ HTML, giải mã ký tự (không cần DOM, chạy được trong test). */
export function plain(html: string): string {
  return decodeEntities(
    String(html ?? '')
      .replace(/<rt[^>]*>[\s\S]*?<\/rt>/gi, '')
      .replace(/<rp[^>]*>[\s\S]*?<\/rp>/gi, '')
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<[^>]+>/g, ''),
  )
    .replace(/\s+/g, ' ')
    .trim();
}

const withoutFurigana = (html: string) => html.replace(/<rt[^>]*>[\s\S]*?<\/rt>/gi, '');

/** Nghĩa dùng làm đáp án; chữ Hán kèm âm Hán Việt để các lựa chọn khác nhau rõ ràng. */
export function meaningHtml(card: CourseCard): string {
  if (card.part === 'kanji' && card.hanViet) return `<b>${card.hanViet}</b> · ${card.meaning}`;
  return card.meaning;
}

function canAskReading(card: CourseCard): boolean {
  return card.part === 'vocab' && !!card.reading && plain(card.frontHtml) !== card.reading;
}

function explainOf(card: CourseCard): string {
  const head = [
    `<b>${withoutFurigana(card.frontHtml)}</b>`,
    card.reading ? `（${card.reading}）` : '',
    card.hanViet ? ` · ${card.hanViet}` : '',
  ].join('');
  const example = card.examples[0];
  return [
    `<p>${head}: ${card.meaning}</p>`,
    example ? `<p>${example.jp}</p>${example.vi ? `<p>${example.vi}</p>` : ''}` : '',
  ].join('');
}

function pickDistractors(correct: string, candidates: string[], seed: string, n = 3): string[] {
  const seen = new Set([plain(correct)]);
  const out: string[] = [];
  for (const c of seededShuffle(candidates, seed)) {
    const key = plain(c);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(c);
    if (out.length === n) break;
  }
  return out;
}

function makeQuestion(card: CourseCard, kind: QuizKind, pool: CourseCard[], seed: string): ChoiceQuestion | null {
  const others = pool.filter(c => c.id !== card.id);
  const samePart = others.filter(c => c.part === card.part);
  const source = samePart.length >= 3 ? samePart : others;
  let prompt: string;
  let correct: string;
  let candidates: string[];

  if (kind === 'reading') {
    prompt = withoutFurigana(card.frontHtml);
    correct = card.reading!;
    candidates = source.filter(canAskReading).map(c => c.reading!);
  } else if (kind === 'word') {
    prompt = meaningHtml(card);
    correct = withoutFurigana(card.frontHtml);
    candidates = source.map(c => withoutFurigana(c.frontHtml));
  } else {
    prompt = card.frontHtml;
    correct = meaningHtml(card);
    // Ngữ pháp có sẵn các nghĩa gây nhiễu do giáo viên soạn: dùng trước
    candidates = [...(card.distractors ?? []), ...source.map(meaningHtml)];
  }

  const distractors =
    kind === 'meaning' && card.distractors?.length
      ? [
          ...pickDistractors(correct, card.distractors, seed),
          ...pickDistractors(correct, source.map(meaningHtml), seed + 'x'),
        ].slice(0, 3)
      : pickDistractors(correct, candidates, seed);
  if (distractors.length === 0) return null;

  const options = seededShuffle([correct, ...distractors], seed + 'o');
  return {
    id: `gen-${kind}-${card.id}`,
    kind: 'choice',
    part: card.part,
    source: card.deck,
    section: SECTION[kind],
    prompt,
    options,
    answer: options.indexOf(correct),
    explain: explainOf(card),
  };
}

export function buildCardQuiz(
  cards: CourseCard[],
  opts: { direction: QuizDirection; limit?: number; shuffle: boolean; seed: string },
): ChoiceQuestion[] {
  const order = opts.shuffle ? seededShuffle(cards, opts.seed) : cards;
  const chosen = order.slice(0, opts.limit ?? order.length);
  const readingPoolSize = cards.filter(canAskReading).length;
  const out: ChoiceQuestion[] = [];
  chosen.forEach((card, i) => {
    const kinds: QuizKind[] = ['meaning', 'word'];
    if (canAskReading(card) && readingPoolSize >= 4) kinds.push('reading');
    const kind: QuizKind =
      opts.direction === 'mixed' ? kinds[i % kinds.length] : kinds.includes(opts.direction) ? opts.direction : 'meaning';
    const q = makeQuestion(card, kind, cards, `${opts.seed}:${card.id}`);
    if (q) out.push(q);
  });
  return out;
}

export interface MatchPair {
  id: string;
  left: string;
  right: string;
}

const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);

/** Cặp cho trò "Ghép thẻ": tiếng Nhật ↔ nghĩa ngắn gọn (văn bản thuần). */
export function matchPairs(cards: CourseCard[]): MatchPair[] {
  const seen = new Set<string>();
  const out: MatchPair[] = [];
  for (const c of cards) {
    const left = plain(c.frontHtml);
    const meaning = plain(c.meaning).split(/[;；]/)[0];
    const right = clip(c.part === 'kanji' && c.hanViet ? `${c.hanViet} · ${meaning}` : meaning, 48);
    if (!left || !right || seen.has(left) || seen.has(right)) continue;
    seen.add(left);
    seen.add(right);
    out.push({ id: c.id, left, right });
  }
  return out;
}
