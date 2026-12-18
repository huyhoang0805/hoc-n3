import { describe, expect, it } from 'vitest';
import { buildCardQuiz, matchPairs, plain } from './card-quiz';
import { SAMPLE_CHAPTERS } from '@/data/course/sample';

const lesson = SAMPLE_CHAPTERS[0].lessons[0];
const cards = [...lesson.kanji.cards, ...lesson.vocab.cards, ...lesson.grammar.cards];

describe('buildCardQuiz', () => {
  const qs = buildCardQuiz(cards, { direction: 'mixed', shuffle: true, seed: 'test' });

  it('mỗi thẻ thành một câu, đáp án đúng nằm trong các lựa chọn', () => {
    expect(qs).toHaveLength(cards.length);
    for (const q of qs) {
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(q.options.length).toBeGreaterThanOrEqual(2);
      expect(q.options.length).toBeLessThanOrEqual(4);
    }
  });

  it('các lựa chọn không trùng nhau', () => {
    for (const q of qs) {
      const texts = q.options.map(plain);
      expect(new Set(texts).size).toBe(texts.length);
    }
  });

  it('dạng "Nhật → nghĩa": đáp án là nghĩa của đúng thẻ đó', () => {
    const only = buildCardQuiz(lesson.vocab.cards, { direction: 'meaning', shuffle: false, seed: 's' });
    only.forEach((q, i) => expect(plain(q.options[q.answer])).toBe(plain(lesson.vocab.cards[i].meaning)));
  });

  it('dạng cách đọc chỉ dùng cho từ vựng có chữ Hán, và không lộ furigana ở đề', () => {
    const reading = buildCardQuiz(lesson.vocab.cards, { direction: 'reading', shuffle: false, seed: 's' });
    expect(reading.every(q => q.section === 'Chọn cách đọc đúng')).toBe(true);
    expect(reading.every(q => !q.prompt.includes('<rt>'))).toBe(true);
    const kanjiOnly = buildCardQuiz(lesson.kanji.cards, { direction: 'reading', shuffle: false, seed: 's' });
    expect(kanjiOnly.every(q => q.section !== 'Chọn cách đọc đúng')).toBe(true);
  });

  it('giới hạn số câu và cùng seed thì cùng kết quả', () => {
    const a = buildCardQuiz(cards, { direction: 'mixed', shuffle: true, seed: 'x', limit: 5 });
    const b = buildCardQuiz(cards, { direction: 'mixed', shuffle: true, seed: 'x', limit: 5 });
    expect(a).toHaveLength(5);
    expect(a).toEqual(b);
  });

  it('ngữ pháp ưu tiên nghĩa gây nhiễu có sẵn', () => {
    const g = buildCardQuiz(lesson.grammar.cards, { direction: 'meaning', shuffle: false, seed: 's' });
    const wrong = g[0].options.filter((_, i) => i !== g[0].answer).map(plain);
    expect(wrong.some(w => lesson.grammar.cards[0].distractors!.includes(w))).toBe(true);
  });
});

describe('plain', () => {
  it('giải mã dấu tiếng Việt và không cắt đôi thực thể khi tách nghĩa', () => {
    expect(plain('<p>phong ph&uacute;,&nbsp;d&agrave;y</p>')).toBe('phong phú, dày');
    const [pair] = matchPairs([{ ...cards[4], id: 'x', meaning: '<p>t&iacute;nh c&aacute;ch; bản chất</p>' }]);
    expect(pair.right).toBe('tính cách');
  });
});

describe('matchPairs', () => {
  it('ghép từ với nghĩa ngắn, không trùng', () => {
    const pairs = matchPairs(cards);
    expect(pairs.length).toBe(cards.length);
    expect(pairs.find(p => p.left === '練')?.right).toBe('LUYỆN · rèn luyện, tập');
    expect(pairs.every(p => p.right.length <= 48)).toBe(true);
  });
});
