# Ngữ pháp JLPT N5 → N3 — Tài liệu Dataset

Tài liệu hướng dẫn sử dụng bộ dữ liệu ngữ pháp tiếng Nhật (N5 → N3) cho tính năng **học** và **làm bài tập** trên frontend.

---

## 1. Tổng quan

| Mục | Giá trị |
|---|---|
| Tổng số mẫu ngữ pháp | **125** |
| — N5 (Sơ cấp) | 30 |
| — N4 (Sơ trung cấp) | 35 |
| — N3 (Trung cấp) | 60 |
| Tổng số ví dụ | 375 (mỗi mẫu 3 câu, có furigana) |
| Tổng số câu quiz | 375 (mỗi mẫu 3 dạng) |
| Số dạng bài tập | 3 (`meaning`, `pattern`, `fill`) |
| Phiên bản | 1.0 |

Mỗi câu ví dụ đều kèm **furigana** dạng mảng `{text, reading}` để render `<ruby>`. Mỗi câu quiz đều có sẵn `answer_index` (0–3) để frontend chấm điểm trực tiếp.

---

## 2. Danh sách file

```
n3_grammar.json              # File tổng: toàn bộ grammar + quiz (~619 KB)
n3_grammar_by_level.zip      # Bản tách theo cấp độ (~84 KB)
└── by-level/
    ├── index.json           # Mục lục các cấp + số liệu
    ├── N5.json              # 30 mẫu + 90 quiz
    ├── N4.json              # 35 mẫu + 105 quiz
    └── N3.json              # 60 mẫu + 180 quiz
```

- Dùng `n3_grammar.json` nếu muốn load một lần toàn bộ.
- Dùng bản `by-level` nếu muốn **lazy-load** từng cấp độ (nhẹ hơn, phù hợp khi người dùng chọn level).

---

## 3. Cấu trúc file tổng

```jsonc
{
  "title": "Ngữ pháp tiếng Nhật JLPT N5 → N3",
  "version": "1.0",
  "description": "...",
  "stats": {
    "total_grammar": 125,
    "by_level": { "N5": 30, "N4": 35, "N3": 60 },
    "total_examples": 375,
    "total_quiz": 375,
    "quiz_types": ["meaning", "pattern", "fill"]
  },
  "levels": {
    "N5": { "name_vi": "Sơ cấp N5", "count": 30 },
    "N4": { "name_vi": "Sơ trung cấp N4", "count": 35 },
    "N3": { "name_vi": "Trung cấp N3", "count": 60 }
  },
  "schema": { /* mô tả schema, xem mục 4 */ },
  "grammar": [ /* 125 GrammarItem */ ],
  "quiz":    [ /* 375 QuizItem */ ]
}
```

---

## 4. Schema chi tiết

### 4.1 `GrammarItem` — dùng cho màn hình HỌC

| Field | Kiểu | Mô tả |
|---|---|---|
| `id` | string | Mã định danh, vd `n3-001` |
| `level` | `"N5"\|"N4"\|"N3"` | Cấp độ |
| `title` | string | Mẫu ngữ pháp (tiếng Nhật) |
| `romaji` | string | Phiên âm romaji |
| `meaning_vi` | string | Nghĩa tiếng Việt |
| `structure` | string | Công thức cấu tạo |
| `explanation_vi` | string | Giải thích chi tiết tiếng Việt |
| `examples` | `Example[]` | Danh sách ví dụ (xem dưới) |
| `notes` | string | Ghi chú / phân biệt cách dùng |
| `related` | string[] | Mã các mẫu ngữ pháp liên quan |

**`Example`:**

| Field | Kiểu | Mô tả |
|---|---|---|
| `jp` | string | Câu ví dụ tiếng Nhật |
| `romaji` | string | Phiên âm |
| `vi` | string | Bản dịch tiếng Việt |
| `furigana` | `Furigana[]` | Mảng token để render ruby |

**`Furigana`:** `{ "text": string, "reading": string }` — `reading` là chuỗi rỗng `""` nếu token không chứa kanji.

### 4.2 `QuizItem` — dùng cho màn hình BÀI TẬP

| Field | Kiểu | Mô tả |
|---|---|---|
| `id` | number | Mã câu hỏi |
| `type` | `"meaning"\|"pattern"\|"fill"` | Dạng bài tập |
| `level` | `"N5"\|"N4"\|"N3"` | Cấp độ |
| `grammar_id` | string | Liên kết tới `GrammarItem.id` gốc |
| `question` | string | Câu hỏi (tiếng Việt) |
| `prompt` | string | Nội dung đề (mẫu / nghĩa / câu) |
| `options` | string[] | 4 lựa chọn |
| `answer` | string | Đáp án đúng |
| `answer_index` | number | Vị trí đáp án đúng (0–3) |
| `explanation` | string | Giải thích đáp án |
| `sentence_jp` | string? | *(chỉ dạng `fill`)* câu tiếng Nhật đầy đủ |
| `sentence_vi` | string? | *(chỉ dạng `fill`)* bản dịch câu |

---

## 5. Ba dạng bài tập

| `type` | Đề bài | Người dùng chọn | Ví dụ câu hỏi |
|---|---|---|---|
| `meaning` | Hiện mẫu ngữ pháp | Nghĩa tiếng Việt | "Mẫu「〜うちに」có nghĩa là gì?" |
| `pattern` | Hiện nghĩa tiếng Việt | Mẫu ngữ pháp đúng | "Mẫu nào mang nghĩa: \"Trong khi / Trước khi\"?" |
| `fill` | Hiện câu + nghĩa | Mẫu phù hợp điền vào | "Chọn mẫu phù hợp để hoàn thành câu" |

> Đáp án nhiễu (distractor) được lấy **cùng cấp độ** với câu hỏi (N5 nhiễu bằng N5, N3 nhiễu bằng N3) nên độ khó cân đối. Dữ liệu sinh với seed cố định nên tái lập được.

---

## 6. TypeScript types

```typescript
type Level = 'N5' | 'N4' | 'N3';

interface Furigana {
  text: string;
  reading: string; // "" nếu token không có kanji
}

interface Example {
  jp: string;
  romaji: string;
  vi: string;
  furigana: Furigana[];
}

interface GrammarItem {
  id: string;
  level: Level;
  title: string;
  romaji: string;
  meaning_vi: string;
  structure: string;
  explanation_vi: string;
  examples: Example[];
  notes: string;
  related: string[];
}

type QuizType = 'meaning' | 'pattern' | 'fill';

interface QuizItem {
  id: number;
  type: QuizType;
  level: Level;
  grammar_id: string;
  question: string;
  prompt: string;
  options: string[];
  answer: string;
  answer_index: number;
  explanation: string;
  sentence_jp?: string; // chỉ dạng fill
  sentence_vi?: string; // chỉ dạng fill
}

interface GrammarDataset {
  title: string;
  version: string;
  description: string;
  stats: {
    total_grammar: number;
    by_level: Record<Level, number>;
    total_examples: number;
    total_quiz: number;
    quiz_types: QuizType[];
  };
  levels: Record<Level, { name_vi: string; count: number }>;
  grammar: GrammarItem[];
  quiz: QuizItem[];
}
```

---

## 7. Ví dụ tích hợp (React / Next.js)

### 7.1 Render furigana bằng `<ruby>`

```tsx
function FuriganaText({ tokens }: { tokens: Furigana[] }) {
  return (
    <span>
      {tokens.map((f, i) =>
        f.reading ? (
          <ruby key={i}>
            {f.text}
            <rt>{f.reading}</rt>
          </ruby>
        ) : (
          <span key={i}>{f.text}</span>
        )
      )}
    </span>
  );
}
```

### 7.2 Lọc ngữ pháp theo cấp độ

```typescript
const n3Grammar = dataset.grammar.filter((g) => g.level === 'N3');
```

### 7.3 Tạo một lượt luyện tập (random N câu theo cấp)

```typescript
function buildQuizSession(
  dataset: GrammarDataset,
  level: Level,
  count = 10,
  types?: QuizType[]
): QuizItem[] {
  let pool = dataset.quiz.filter((q) => q.level === level);
  if (types?.length) pool = pool.filter((q) => types.includes(q.type));
  return [...pool].sort(() => Math.random() - 0.5).slice(0, count);
}
```

### 7.4 Chấm điểm một câu

```typescript
function checkAnswer(q: QuizItem, selectedIndex: number) {
  const correct = selectedIndex === q.answer_index;
  return {
    correct,
    correctAnswer: q.answer,
    explanation: q.explanation,
  };
}
```

### 7.5 Liên kết từ câu quiz về bài học gốc

```typescript
const source = dataset.grammar.find((g) => g.id === quizItem.grammar_id);
// → hiển thị nút "Xem chi tiết ngữ pháp này"
```

---

## 8. Gợi ý sản phẩm

- **Chế độ học:** liệt kê `grammar` theo `level`, mỗi mẫu là một card gồm `title` → `meaning_vi` → `structure` → `explanation_vi` → danh sách `examples` (render furigana) → `notes`. Dùng `related` để gợi ý "Mẫu liên quan".
- **Chế độ luyện tập:** dựng phiên quiz từ mảng `quiz`, lọc theo `level`/`type`, dùng `answer_index` để chấm, hiện `explanation` sau khi trả lời.
- **Lazy-load:** dùng bản `by-level` để chỉ tải cấp người dùng đang học.
- **Mở rộng về sau:** có thể bổ sung thêm mẫu N4/N3, thêm dạng quiz sắp xếp câu (並べ替え), hoặc gắn audio cho `examples`.

---

*Phiên bản tài liệu: 1.0 — tương ứng dataset `n3_grammar.json` v1.0*