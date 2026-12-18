#!/usr/bin/env node
// Gộp mọi chương đã import (src/data/dungmori/chN.json) thành MỘT file để nạp vào app trên thiết bị
// khác (nút "Nạp file" ở trang Khoá N3). File nằm trong data-private/ (gitignore): chỉ dùng cá nhân.
//
//   npm run export:dungmori                 # → data-private/hoc-n3-khoa-n3.json
//   npm run export:dungmori -- --out <file>

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { COURSE_FORMAT } from './dungmori-normalize.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src', 'data', 'dungmori');
const args = process.argv.slice(2);
const outArg = args.includes('--out') ? args[args.indexOf('--out') + 1] : undefined;
const out = outArg
  ? path.resolve(outArg.startsWith('~') ? path.join(os.homedir(), outArg.slice(1)) : outArg)
  : path.join(ROOT, 'data-private', 'hoc-n3-khoa-n3.json');

const files = fs.existsSync(SRC)
  ? fs.readdirSync(SRC).filter(f => /^ch\d+\.json$/.test(f)).sort((a, b) => parseInt(a.slice(2)) - parseInt(b.slice(2)))
  : [];
if (files.length === 0) {
  console.error('Chưa có chương nào trong src/data/dungmori/. Chạy `npm run import:dungmori` trước.');
  process.exit(1);
}

const chapters = files.map(f => JSON.parse(fs.readFileSync(path.join(SRC, f), 'utf8')));
const bad = chapters.filter(c => c.format !== COURSE_FORMAT);
if (bad.length) {
  console.error('Có chương sai định dạng, hãy chạy lại `npm run import:dungmori -- --rebuild`.');
  process.exit(1);
}

fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify({ format: 'hoc-n3-course-bundle-v1', exportedAt: new Date().toISOString(), chapters }));
const cards = chapters.reduce(
  (n, ch) => n + ch.lessons.reduce((m, l) => m + l.kanji.cards.length + l.vocab.cards.length + l.grammar.cards.length, 0),
  0,
);
const mb = (fs.statSync(out).size / 1024 / 1024).toFixed(1);
console.log(`Đã xuất ${chapters.length} chương, ${cards} thẻ → ${path.relative(process.cwd(), out) || out} (${mb} MB)`);
console.log('Chuyển file này sang thiết bị khác rồi bấm "Chọn file để nạp" ở trang Khoá N3.');
