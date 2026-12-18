#!/usr/bin/env node
// Nạp file dungmori-n3-all.json (hoặc các file dungmori-n3-chN.json cũ) do
// scripts/dungmori-scraper.js tải về vào app. Các chương đã nạp trước đó được giữ lại.
//
//   npm run import:dungmori                     # đọc từ ~/Downloads
//   npm run import:dungmori -- --from <thư mục>  # đọc từ thư mục khác
//   npm run import:dungmori -- --clipboard       # đọc từ clipboard (sau khi chạy __dmCopyAll() trong Console)
//   npm run import:dungmori -- --rebuild         # chuẩn hoá lại từ bản thô đã lưu trong data-private/
//
// Kết quả:
//   data-private/dungmori-raw/chN.json  bản thô (giữ lại để chuẩn hoá lại khi app đổi định dạng)
//   src/data/dungmori/chN.json          dữ liệu app dùng
//   src/data/dungmori/index.json        mục lục
// Cả hai thư mục đều nằm trong .gitignore: nội dung khoá học thuộc bản quyền của Dungmori.

import { execSync } from 'node:child_process';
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
// Chrome thêm " (1)", " (2)"… khi tải trùng tên.
const CHAPTER_FILE_RE = /^dungmori-n3-ch(\d+)(?: \(\d+\))?\.json$/;
const BUNDLE_FILE_RE = /^dungmori-n3-all(?: \(\d+\))?\.json$/;

/**
 * Gom dữ liệu thô từ cả file từng chương (dungmori-n3-chN.json) lẫn file gộp
 * (dungmori-n3-all.json). Mỗi chương lấy bản trong file mới nhất.
 */
function collectDownloads(dir) {
  const latest = new Map();
  if (!fs.existsSync(dir)) return latest;
  const offer = (chapter, raw, file, mtime) => {
    const prev = latest.get(chapter);
    if (!prev || prev.mtime < mtime) latest.set(chapter, { raw, file, mtime });
  };
  for (const name of fs.readdirSync(dir)) {
    const isChapter = CHAPTER_FILE_RE.test(name);
    const isBundle = BUNDLE_FILE_RE.test(name);
    if (!isChapter && !isBundle) continue;
    const full = path.join(dir, name);
    const mtime = fs.statSync(full).mtimeMs;
    const data = JSON.parse(fs.readFileSync(full, 'utf8'));
    const chapters = isBundle ? data.chapters || [] : [data];
    for (const raw of chapters) {
      if (raw && raw.format === 'dungmori-raw-v1' && Number(raw.chapter)) offer(Number(raw.chapter), raw, name, mtime);
    }
  }
  return latest;
}

fs.mkdirSync(RAW_DIR, { recursive: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

/** Đọc dữ liệu đã copy trong DevTools (`__dmCopyAll()` hoặc lệnh copy(...)) từ clipboard macOS. */
function collectClipboard() {
  let text;
  try {
    text = execSync('pbpaste', { maxBuffer: 512 * 1024 * 1024, encoding: 'utf8' });
  } catch {
    console.error('Không đọc được clipboard (lệnh pbpaste chỉ có trên macOS).');
    process.exit(1);
  }
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    console.error('Clipboard không phải JSON. Hãy chạy lệnh copy trong Console của tab Dungmori trước.');
    process.exit(1);
  }
  // Giữ một bản gốc phòng khi clipboard bị ghi đè
  const backup = path.join(ROOT, 'data-private', `dungmori-clipboard-${Date.now()}.json`);
  fs.writeFileSync(backup, text);
  const chapters = data.format === 'dungmori-raw-bundle-v1' ? data.chapters || [] : [data];
  const found = new Map();
  for (const raw of chapters) {
    if (raw && raw.format === 'dungmori-raw-v1' && Number(raw.chapter)) {
      found.set(Number(raw.chapter), { raw, file: 'clipboard', mtime: Date.now() });
    }
  }
  console.log(`Đã lưu bản gốc từ clipboard vào ${path.relative(ROOT, backup)}`);
  return found;
}

if (!flag('--rebuild')) {
  const from = expandHome(option('--from') ?? '~/Downloads');
  const found = flag('--clipboard') ? collectClipboard() : collectDownloads(from);
  if (found.size === 0) {
    console.error(`Không thấy file dungmori-n3-all.json hay dungmori-n3-chN.json nào trong ${from}.`);
    console.error('Hãy chạy scripts/dungmori-scraper.js trong DevTools Console trên dungmori.com trước.');
    process.exit(1);
  }
  for (const [chapter, { raw, file }] of [...found].sort((a, b) => a[0] - b[0])) {
    fs.writeFileSync(path.join(RAW_DIR, `ch${chapter}.json`), JSON.stringify(raw));
    console.log(`Chương ${chapter}: lấy từ ${file} → data-private/dungmori-raw/ch${chapter}.json`);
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
