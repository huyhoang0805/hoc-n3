#!/usr/bin/env node
// Nạp các file dungmori-n3-chN.json (do scripts/dungmori-scraper.js tải về) vào app.
//
//   npm run import:dungmori                     # đọc từ ~/Downloads
//   npm run import:dungmori -- --from <thư mục>  # đọc từ thư mục khác
//   npm run import:dungmori -- --rebuild         # chuẩn hoá lại từ bản thô đã lưu trong data-private/
//
// Kết quả:
//   data-private/dungmori-raw/chN.json  bản thô (giữ lại để chuẩn hoá lại khi app đổi định dạng)
//   src/data/dungmori/chN.json          dữ liệu app dùng
//   src/data/dungmori/index.json        mục lục
// Cả hai thư mục đều nằm trong .gitignore: nội dung khoá học thuộc bản quyền của Dungmori.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeChapter, buildIndex } from './dungmori-normalize.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RAW_DIR = path.join(ROOT, 'data-private', 'dungmori-raw');
const OUT_DIR = path.join(ROOT, 'src', 'data', 'dungmori');

const args = process.argv.slice(2);
const flag = name => args.includes(name);
const option = name => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};

const expandHome = p => (p && p.startsWith('~') ? path.join(os.homedir(), p.slice(1)) : p);
const FILE_RE = /^dungmori-n3-ch(\d+)(?: \(\d+\))?\.json$/;

/** Chọn file mới nhất cho mỗi chương (Chrome thêm " (1)" khi tải trùng tên). */
function findDownloads(dir) {
  if (!fs.existsSync(dir)) return new Map();
  const latest = new Map();
  for (const name of fs.readdirSync(dir)) {
    const m = name.match(FILE_RE);
    if (!m) continue;
    const full = path.join(dir, name);
    const mtime = fs.statSync(full).mtimeMs;
    const chapter = Number(m[1]);
    const prev = latest.get(chapter);
    if (!prev || prev.mtime < mtime) latest.set(chapter, { file: full, mtime });
  }
  return new Map([...latest].map(([ch, v]) => [ch, v.file]));
}

fs.mkdirSync(RAW_DIR, { recursive: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

if (!flag('--rebuild')) {
  const from = expandHome(option('--from') ?? '~/Downloads');
  const found = findDownloads(from);
  if (found.size === 0) {
    console.error(`Không thấy file dungmori-n3-chN.json nào trong ${from}.`);
    console.error('Hãy chạy scripts/dungmori-scraper.js trong DevTools Console trên dungmori.com trước.');
    process.exit(1);
  }
  for (const [chapter, file] of [...found].sort((a, b) => a[0] - b[0])) {
    fs.copyFileSync(file, path.join(RAW_DIR, `ch${chapter}.json`));
    console.log(`Đã chép ${path.basename(file)} → data-private/dungmori-raw/ch${chapter}.json`);
  }
}

const rawFiles = fs
  .readdirSync(RAW_DIR)
  .filter(f => /^ch\d+\.json$/.test(f))
  .sort((a, b) => parseInt(a.slice(2)) - parseInt(b.slice(2)));

const chapters = [];
const rows = [];
for (const f of rawFiles) {
  const raw = JSON.parse(fs.readFileSync(path.join(RAW_DIR, f), 'utf8'));
  const ch = normalizeChapter(raw);
  fs.writeFileSync(path.join(OUT_DIR, `ch${ch.chapter}.json`), JSON.stringify(ch));
  chapters.push(ch);
  const sum = key => ch.lessons.reduce((n, l) => n + l[key].cards.length, 0);
  const qs = ch.lessons.reduce(
    (n, l) =>
      n +
      ['kanji', 'vocab', 'grammar'].reduce(
        (m, p) =>
          m +
          l[p].units.reduce((k, u) => k + u.questions.length, 0) +
          l[p].tests.reduce((k, t) => k + t.questions.length, 0),
        0,
      ),
    0,
  );
  rows.push({
    chương: ch.chapter,
    bài: ch.lessons.length,
    'thẻ chữ Hán': sum('kanji'),
    'thẻ từ vựng': sum('vocab'),
    'thẻ ngữ pháp': sum('grammar'),
    'câu hỏi': qs,
    'test chương': ch.tests.reduce((n, t) => n + t.questions.length, 0),
    'lỗi khi tải': (raw.errors || []).length,
  });
}

fs.writeFileSync(path.join(OUT_DIR, 'index.json'), JSON.stringify(buildIndex(chapters)));
console.table(rows);
console.log(`Đã ghi ${chapters.length} chương vào src/data/dungmori/. Khởi động lại "npm run dev" nếu đang chạy.`);
