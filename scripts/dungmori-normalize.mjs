// Chuyển dữ liệu thô (do scripts/dungmori-scraper.js tải về) sang định dạng app dùng.
// Định dạng đích khớp với src/data/course/types.ts.

export const COURSE_FORMAT = 'hoc-n3-course-v1';

/** Loại component trong dữ liệu Dungmori. */
const T = { SECTION: 1, CHOICE: 3, ORDER: 14, MATCH: 15, FLASHCARD: 17 };

const NAMED_ENTITIES = {
  nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", hellip: '…', ndash: '–', mdash: '—',
  lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', middot: '·',
  agrave: 'à', aacute: 'á', acirc: 'â', atilde: 'ã', egrave: 'è', eacute: 'é', ecirc: 'ê',
  igrave: 'ì', iacute: 'í', ograve: 'ò', oacute: 'ó', ocirc: 'ô', otilde: 'õ',
  ugrave: 'ù', uacute: 'ú', yacute: 'ý',
  Agrave: 'À', Aacute: 'Á', Acirc: 'Â', Atilde: 'Ã', Egrave: 'È', Eacute: 'É', Ecirc: 'Ê',
  Igrave: 'Ì', Iacute: 'Í', Ograve: 'Ò', Oacute: 'Ó', Ocirc: 'Ô', Otilde: 'Õ',
  Ugrave: 'Ù', Uacute: 'Ú', Yacute: 'Ý',
};

export function decodeEntities(s) {
  return String(s)
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-zA-Z]+);/g, (m, name) => NAMED_ENTITIES[name] ?? m);
}

/** Văn bản thuần: bỏ furigana (<rt>, <rp>) và thẻ HTML. */
export function textOf(html) {
  if (html == null) return '';
  return decodeEntities(
    String(html)
      .replace(/<rt[^>]*>[\s\S]*?<\/rt>/gi, '')
      .replace(/<rp[^>]*>[\s\S]*?<\/rp>/gi, '')
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<[^>]+>/g, ''),
  )
    .replace(/\s+/g, ' ')
    .trim();
}

/** Dọn HTML: bỏ cỡ chữ cố định và đoạn rỗng. Lọc an toàn (whitelist) làm ở phía app khi hiển thị. */
export function cleanHtml(html) {
  if (html == null) return '';
  return String(html)
    .replace(/font-size\s*:\s*[^;"']+;?/gi, '')
    .replace(/\sstyle=(["'])\s*\1/gi, '')
    .replace(/<p>\s*(&nbsp;|\s)*\s*<\/p>/gi, '')
    .trim();
}

function paragraphs(html) {
  const parts = [...String(html ?? '').matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)].map(m => m[1].trim());
  return parts.length ? parts.filter(Boolean) : [String(html ?? '').trim()].filter(Boolean);
}

const KANA_ONLY = /^[぀-ヿー・\s（）()〜～]+$/;

function parseMaybeJson(v) {
  if (typeof v === 'string' && /^\s*[{[]/.test(v)) {
    try {
      return JSON.parse(v);
    } catch {
      return v;
    }
  }
  return v;
}

export function partOfGroup(group) {
  const g = String(group ?? '').toLowerCase();
  if (g.includes('chữ hán')) return 'kanji';
  if (g.includes('từ vựng')) return 'vocab';
  if (g.includes('ngữ pháp')) return 'grammar';
  return null;
}

export function baiOfCategory(category) {
  const m = String(category ?? '').match(/Bài\s*(\d+)/i);
  if (m) return Number(m[1]);
  if (/test tổng hợp/i.test(String(category ?? ''))) return 'test';
  return null;
}

function examplesOf(v, part) {
  const ex = Array.isArray(v.example) ? v.example : [];
  const mex = Array.isArray(v.meaning_example) ? v.meaning_example : [];
  const n = Math.max(ex.length, mex.length);
  const out = [];
  for (let i = 0; i < n; i++) {
    const e = ex[i];
    const jp = e && typeof e === 'object' ? e.example : e;
    const audio = e && typeof e === 'object' ? e.audio ?? null : null;
    if (part === 'kanji') {
      // Với thẻ chữ Hán, meaning_example đã gồm từ + cách đọc + nghĩa ("回す - xoay, vặn…")
      const line = cleanHtml(mex[i] ?? jp);
      if (line) out.push({ jp: line });
    } else {
      const item = { jp: cleanHtml(jp), vi: cleanHtml(mex[i]) };
      if (audio) item.audio = audio;
      if (item.jp || item.vi) out.push(item);
    }
  }
  return out;
}

export function normalizeCard(component, part, deck) {
  const v = parseMaybeJson(component.value);
  if (!v || typeof v !== 'object') return null;
  const card = {
    id: 'dm' + component.id,
    part,
    deck,
    frontHtml: cleanHtml(v.word),
    front: textOf(v.word),
    meaning: '',
    examples: examplesOf(v, part),
  };
  if (!card.front) return null;

  if (part === 'kanji') {
    card.hanViet = textOf(v.meaning);
    card.meaning = cleanHtml(v.kanji_meaning);
  } else if (part === 'vocab') {
    const ps = paragraphs(v.meaning);
    if (ps.length > 1 && KANA_ONLY.test(textOf(ps[0]))) {
      card.reading = textOf(ps[0]);
      card.meaning = ps.slice(1).join('<br>');
    } else {
      card.meaning = cleanHtml(v.meaning);
    }
    const hv = textOf(v.kanji_meaning);
    if (hv) card.hanViet = hv;
    const wt = textOf(v.word_type);
    if (wt) card.wordType = wt;
    if (v.audio) card.audio = v.audio;
  } else {
    card.meaning = cleanHtml(v.meaning);
    const meaningText = textOf(v.meaning);
    const distractors = (Array.isArray(v.quiz_question) ? v.quiz_question : [])
      .map(q => textOf(typeof q === 'object' && q ? q.value ?? q.text ?? '' : q))
      .filter(q => q && q !== meaningText);
    if (distractors.length) card.distractors = [...new Set(distractors)];
  }
  if (!card.meaning && !card.hanViet) return null;
  return card;
}

export function normalizeQuestion(component, part, source, section) {
  const base = { id: 'dm' + component.id, part, source };
  if (section) base.section = section;

  if (component.type === T.CHOICE) {
    const answers = [...(component.answers || [])].sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));
    const answer = answers.findIndex(a => Number(a.grade) > 0);
    if (answers.length < 2 || answer < 0) return null;
    return {
      ...base,
      kind: 'choice',
      prompt: cleanHtml(component.value),
      options: answers.map(a => cleanHtml(a.value)),
      answer,
      explain: cleanHtml(component.explain),
    };
  }

  const v = parseMaybeJson(component.value);
  if (!v || typeof v !== 'object') return null;

  if (component.type === T.ORDER) {
    const tokens = (v.question || []).map(x => cleanHtml(x && typeof x === 'object' ? x.value : x)).filter(Boolean);
    if (tokens.length < 2) return null;
    return {
      ...base,
      kind: 'order',
      prompt: cleanHtml(v.title_question),
      tokens,
      extras: (v.item_false || []).map(x => cleanHtml(x && typeof x === 'object' ? x.value : x)).filter(Boolean),
      explain: cleanHtml(v.explain),
    };
  }

  if (component.type === T.MATCH) {
    const left = (v.question && v.question.left) || [];
    const right = (v.question && v.question.right) || [];
    const n = Math.min(left.length, right.length);
    const pairs = [];
    for (let i = 0; i < n; i++) {
      const l = cleanHtml(left[i] && left[i].value);
      const r = cleanHtml(right[i] && right[i].value);
      if (l && r) pairs.push({ left: l, right: r });
    }
    if (pairs.length < 2) return null;
    return {
      ...base,
      kind: 'match',
      prompt: cleanHtml(v.title_question) || 'Nối từ với nghĩa đúng',
      pairs,
      explain: cleanHtml(v.explain),
    };
  }
  return null;
}

function questionsOf(lesson, part) {
  const out = [];
  let section = null;
  const comps = [...(lesson.components || [])].sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));
  for (const c of comps) {
    if (c.type === T.SECTION) {
      section = textOf(c.value) || null;
      continue;
    }
    if (c.type === T.FLASHCARD) continue;
    const q = normalizeQuestion(c, part, lesson.name, section);
    if (q) out.push(q);
  }
  return out;
}

const emptyPart = () => ({ cards: [], units: [], tests: [] });

/** raw: object do scraper tải về (format dungmori-raw-v1). */
export function normalizeChapter(raw) {
  if (!raw || raw.format !== 'dungmori-raw-v1') {
    throw new Error('File không đúng định dạng dungmori-raw-v1');
  }
  const chapter = Number(raw.chapter);
  const lessons = new Map();
  const getLesson = bai => {
    if (!lessons.has(bai)) {
      lessons.set(bai, {
        key: `c${chapter}b${bai}`,
        chapter,
        bai,
        kanji: emptyPart(),
        vocab: emptyPart(),
        grammar: emptyPart(),
      });
    }
    return lessons.get(bai);
  };
  const chapterTests = [];
  const seenCards = new Set();

  for (const l of raw.lessons || []) {
    const bai = baiOfCategory(l.category);
    if (bai === 'test') {
      const questions = questionsOf(l, 'test');
      if (questions.length) chapterTests.push({ id: 't' + l.id, title: l.name, questions });
      continue;
    }
    const part = partOfGroup(l.group);
    if (bai == null || !part) continue;
    const target = getLesson(bai)[part];

    if (l.type === 'flashcard') {
      for (const c of l.components || []) {
        if (c.type !== T.FLASHCARD) continue;
        const card = normalizeCard(c, part, l.name);
        if (card && !seenCards.has(card.id)) {
          seenCards.add(card.id);
          target.cards.push(card);
        }
      }
    } else if (l.type === 'exam') {
      const questions = questionsOf(l, part);
      if (questions.length) target.tests.push({ id: 't' + l.id, title: l.name, questions });
    } else {
      const questions = questionsOf(l, part);
      target.units.push({ id: 'u' + l.id, title: l.name, questions });
    }
  }

  return {
    format: COURSE_FORMAT,
    source: 'dungmori',
    chapter,
    scrapedAt: raw.scrapedAt ?? null,
    lessons: [...lessons.values()].sort((a, b) => a.bai - b.bai),
    tests: chapterTests,
  };
}

const countQuestions = part =>
  part.units.reduce((n, u) => n + u.questions.length, 0) + part.tests.reduce((n, t) => n + t.questions.length, 0);

/** Mục lục nhỏ để trang tổng quan không phải tải cả 9 chương. */
export function buildIndex(chapters) {
  return {
    format: COURSE_FORMAT,
    source: 'dungmori',
    importedAt: new Date().toISOString(),
    chapters: [...chapters]
      .sort((a, b) => a.chapter - b.chapter)
      .map(ch => ({
        chapter: ch.chapter,
        testQuestions: ch.tests.reduce((n, t) => n + t.questions.length, 0),
        lessons: ch.lessons.map(l => ({
          key: l.key,
          bai: l.bai,
          kanjiPreview: l.kanji.cards.map(c => c.front).join(''),
          grammarTitles: l.grammar.units.map(u => u.title),
          cardIds: [...l.kanji.cards, ...l.vocab.cards, ...l.grammar.cards].map(c => c.id),
          counts: {
            kanji: l.kanji.cards.length,
            vocab: l.vocab.cards.length,
            grammar: l.grammar.cards.length,
            questions: countQuestions(l.kanji) + countQuestions(l.vocab) + countQuestions(l.grammar),
          },
        })),
      })),
  };
}
