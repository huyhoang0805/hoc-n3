/*
 * Thu thập nội dung khoá JLPT N3 của Dungmori (chương 1 → 9) để học cá nhân trong app hoc-n3.
 *
 * CÁCH DÙNG
 *   1. Mở https://dungmori.com/khoa-hoc/jlpt-n3 trên Chrome (đã đăng nhập tài khoản có khoá N3).
 *   2. Mở DevTools (Cmd+Option+J trên Mac, F12 trên Windows) → tab Console.
 *   3. Dán toàn bộ nội dung file này vào Console rồi nhấn Enter.
 *      (Lần đầu Chrome có thể bắt gõ "allow pasting" trước khi cho dán.)
 *   4. Chạy xong (~2 phút/chương), script vừa tải về file `dungmori-n3-all.json` vừa copy toàn bộ
 *      dữ liệu vào clipboard (phòng khi Chrome chặn tải file). Đừng đóng tab trước khi import xong.
 *   5. Chạy `npm run import:dungmori -- --clipboard` trong repo để đưa dữ liệu vào app
 *      (hoặc `npm run import:dungmori` nếu file đã có trong Downloads).
 *
 * TUỲ CHỈNH (đặt trước khi dán script, ví dụ chỉ lấy chương 2 → 9):
 *   window.__DM_CONFIG = { START_CHAPTER: 2 };
 * DỪNG GIỮA CHỪNG:
 *   window.__dmStop = true;   // dừng sau bài đang tải, rồi tự lưu những gì đã lấy được
 * LƯU LẠI DỮ LIỆU ĐÃ LẤY (khi file chưa tải về được, tab vẫn còn mở):
 *   __dmSaveAll();                       // tải lại file gộp
 *   __dmCopyAll();                       // hoặc copy vào clipboard, rồi:
 *   npm run import:dungmori -- --clipboard
 *
 * Script chỉ đọc những trang bài học mà tài khoản của bạn vốn đã xem được, tải chậm từng trang
 * (mặc định 1,5–2,2 giây/trang) và không lấy video hay PDF. Dữ liệu chỉ để học cá nhân:
 * không commit lên git, không deploy công khai.
 */
(async () => {
  'use strict';

  const CONFIG = {
    COURSE: 'jlpt-n3',
    START_CHAPTER: 1,
    END_CHAPTER: 9,
    DELAY_MS: 1500,
    JITTER_MS: 700,
    MAX_RETRY: 2,
    // video_test = video kèm bài tập, flashcard, exam = bài test cuối mỗi phần / cuối chương
    LESSON_TYPES: ['flashcard', 'video_test', 'exam'],
    // Chỉ lấy "Bài 1..3" và "Test tổng hợp chương" (bỏ Đọc - Nghe, Tự truyện)
    CATEGORY_RE: /^(Bài\s*\d+|Test tổng hợp)/i,
    // Không lưu video (2) và PDF (8)
    SKIP_COMPONENT_TYPES: [2, 8],
    LIMIT_LESSONS: Infinity, // để thử nhanh: ví dụ 3
    DRY_RUN: false, // true = không tải file, chỉ trả về tóm tắt
    // false (mặc định): 1 file gộp ở cuối. true: thêm 1 file/chương (Chrome sẽ hỏi cho phép tải nhiều tệp)
    DOWNLOAD_EACH_CHAPTER: false,
    ...(window.__DM_CONFIG || {}),
  };

  const state = (window.__dmScrape = {
    config: CONFIG,
    chapter: null,
    done: 0,
    total: 0,
    errors: [],
    results: {},
  });
  window.__dmStop = false;

  const log = (...a) => console.log('%c[dungmori]', 'color:#0a7', ...a);
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const politeDelay = () => sleep(CONFIG.DELAY_MS + Math.random() * CONFIG.JITTER_MS);

  if (location.hostname !== 'dungmori.com') {
    throw new Error('Hãy chạy script trên trang https://dungmori.com/khoa-hoc/' + CONFIG.COURSE);
  }

  /** Lấy object/array JSON được gán cho `const|let name = ...` trong HTML trang bài học. */
  function extractVar(html, name) {
    let start = -1;
    for (const kw of ['const ', 'let ', 'var ']) {
      const key = kw + name + ' = ';
      const i = html.indexOf(key);
      if (i >= 0) {
        start = i + key.length;
        break;
      }
    }
    if (start < 0) return null;
    const open = html[start];
    if (open !== '{' && open !== '[') return null;
    const close = open === '{' ? '}' : ']';
    let depth = 0;
    let inStr = false;
    let quote = '';
    let esc = false;
    for (let j = start; j < html.length; j++) {
      const ch = html[j];
      if (inStr) {
        if (esc) esc = false;
        else if (ch === '\\') esc = true;
        else if (ch === quote) inStr = false;
        continue;
      }
      if (ch === '"' || ch === "'") {
        inStr = true;
        quote = ch;
        continue;
      }
      if (ch === open) depth++;
      else if (ch === close) {
        depth--;
        if (depth === 0) return JSON.parse(html.slice(start, j + 1));
      }
    }
    return null;
  }

  async function getHtml(path) {
    for (let attempt = 0; attempt <= CONFIG.MAX_RETRY; attempt++) {
      try {
        const res = await fetch(path, { credentials: 'include' });
        if (/\/(login|dang-nhap)/.test(res.url)) {
          throw new Error('Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại rồi chạy tiếp.');
        }
        if (!res.ok) throw new Error('HTTP ' + res.status + ' ' + path);
        return await res.text();
      } catch (err) {
        if (attempt === CONFIG.MAX_RETRY || /đăng nhập/.test(String(err.message))) throw err;
        log('Lỗi, thử lại sau 5 giây:', err.message);
        await sleep(5000);
      }
    }
    throw new Error('unreachable');
  }

  /** Trên trang khoá học, gom các group theo tiêu đề "Chương N" đứng trước chúng. */
  async function findChapterGroups() {
    const html = await getHtml('/khoa-hoc/' + CONFIG.COURSE);
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const groupsByChapter = {};
    let current = null;
    const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_ELEMENT);
    for (let el = walker.currentNode; el; el = walker.nextNode()) {
      if (el.children.length === 0) {
        const m = el.textContent.trim().match(/^Chương\s*(\d+)$/);
        if (m) current = Number(m[1]);
      }
      if (el.tagName === 'A' && current != null) {
        const g = (el.getAttribute('href') || '').match(/\/group\/(\d+)/);
        if (g) (groupsByChapter[current] ||= []).push(Number(g[1]));
      }
    }
    return groupsByChapter;
  }

  /** Tìm 1 trang bài học thuộc chương N; trang đó chứa `allLesson` của cả chương. */
  async function findChapterIndex(chapter, groupIds) {
    for (const gid of groupIds.slice(0, 4)) {
      const html = await getHtml(`/khoa-hoc/${CONFIG.COURSE}/group/${gid}`);
      await politeDelay();
      const slugs = [...new Set([...html.matchAll(/\/lesson\/(\d+-[a-z0-9-]+)/g)].map(m => m[1]))];
      for (const slug of slugs.slice(0, 3)) {
        const page = await getHtml(`/khoa-hoc/${CONFIG.COURSE}/lesson/${slug}`);
        await politeDelay();
        const allLesson = extractVar(page, 'allLesson');
        if (allLesson && allLesson.some(l => l.stage_name && l.stage_name.trim() === `Chương ${chapter}`)) {
          return { allLesson, menuData: extractVar(page, 'menuData') };
        }
      }
    }
    throw new Error(`Không tìm thấy danh sách bài của Chương ${chapter}`);
  }

  function compactComponent(c) {
    return {
      id: c.id,
      type: c.type,
      sort: c.sort ?? null,
      skill: c.skill ?? null,
      mondai_id: c.mondai_id ?? null,
      value: c.value ?? null,
      explain: c.explain ?? null,
      suggest: c.suggest ?? null,
      answers: (c.answers || []).map(a => ({ value: a.value, grade: a.grade, sort: a.sort ?? null })),
    };
  }

  function download(filename, data) {
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 2000);
  }

  /** Tải mọi chương đã lấy được thành MỘT file (tránh Chrome chặn tải nhiều tệp). */
  function saveAll() {
    const chapters = Object.values(state.results);
    if (chapters.length === 0) {
      log('Chưa có chương nào để lưu.');
      return 0;
    }
    download('dungmori-n3-all.json', {
      format: 'dungmori-raw-bundle-v1',
      course: CONFIG.COURSE,
      savedAt: new Date().toISOString(),
      chapters,
    });
    log(`Đã lưu ${chapters.length} chương vào dungmori-n3-all.json (thư mục Downloads).`);
    return chapters.length;
  }
  window.__dmSaveAll = saveAll;

  /**
   * Phương án dự phòng khi Chrome chặn tải file: copy toàn bộ dữ liệu vào clipboard bằng hàm
   * copy() của DevTools, rồi chạy `npm run import:dungmori -- --clipboard` trong repo.
   */
  const devtoolsCopy = typeof copy === 'function' ? copy : null;
  window.__dmCopyAll = () => {
    const chapters = Object.values(state.results);
    const text = JSON.stringify({ format: 'dungmori-raw-bundle-v1', course: CONFIG.COURSE, chapters });
    if (!devtoolsCopy) {
      log('Hãy dán script trực tiếp vào DevTools Console để dùng được copy().');
      return 0;
    }
    devtoolsCopy(text);
    log(`Đã copy ${chapters.length} chương (${Math.round(text.length / 1024)} KB) vào clipboard.`);
    log('Giờ chạy trong repo: npm run import:dungmori -- --clipboard');
    return chapters.length;
  };

  log('Đang đọc danh sách chương…');
  const groupsByChapter = await findChapterGroups();
  await politeDelay();

  const summary = [];
  try {
  for (let chapter = CONFIG.START_CHAPTER; chapter <= CONFIG.END_CHAPTER; chapter++) {
    if (window.__dmStop) break;
    const groupIds = groupsByChapter[chapter];
    if (!groupIds || groupIds.length === 0) {
      log(`Bỏ qua Chương ${chapter}: không thấy trên trang khoá học`);
      continue;
    }
    state.chapter = chapter;
    log(`=== Chương ${chapter} ===`);
    let index;
    try {
      index = await findChapterIndex(chapter, groupIds);
    } catch (err) {
      const msg = String(err && err.message ? err.message : err);
      state.errors.push({ chapter, error: msg });
      summary.push({ chapter, lessons: 0, cards: 0, questions: 0, errors: 1 });
      log(`Bỏ qua Chương ${chapter}:`, msg);
      if (/đăng nhập/.test(msg)) break;
      continue;
    }
    const { allLesson, menuData } = index;

    const targets = allLesson
      .filter(l => CONFIG.LESSON_TYPES.includes(l.type))
      .filter(l => CONFIG.CATEGORY_RE.test((l.category_name || '').trim()))
      .slice(0, CONFIG.LIMIT_LESSONS);
    state.done = 0;
    state.total = targets.length;

    const out = {
      format: 'dungmori-raw-v1',
      course: CONFIG.COURSE,
      chapter,
      scrapedAt: new Date().toISOString(),
      menu: (menuData || []).map(m => ({
        title: m.title,
        groups: (m.groups || []).map(g => ({ id: g.id, name: g.name })),
      })),
      lessons: [],
      errors: [],
    };

    for (const l of targets) {
      if (window.__dmStop) {
        log('Đã dừng theo yêu cầu.');
        break;
      }
      const path = `/khoa-hoc/${CONFIG.COURSE}/lesson/${l.id}-${l.slug}`;
      try {
        const html = await getHtml(path);
        const data = extractVar(html, 'dataLesson');
        if (!data) throw new Error('Không đọc được dataLesson');
        out.lessons.push({
          id: l.id,
          slug: l.slug,
          name: l.name,
          type: l.type,
          stage: l.stage_name,
          category: l.category_name,
          group: l.group_name,
          components: (data.component || [])
            .filter(c => !CONFIG.SKIP_COMPONENT_TYPES.includes(c.type))
            .map(compactComponent),
        });
      } catch (err) {
        const msg = String(err && err.message ? err.message : err);
        out.errors.push({ id: l.id, name: l.name, error: msg });
        state.errors.push({ chapter, id: l.id, error: msg });
        log('Lỗi bài', l.id, l.name, msg);
        if (/đăng nhập/.test(msg)) {
          window.__dmStop = true;
          break;
        }
      }
      state.done++;
      log(`Chương ${chapter}: ${state.done}/${state.total} — ${l.category_name} · ${l.group_name} · ${l.name}`);
      await politeDelay();
    }

    state.results[chapter] = out;
    const cards = out.lessons.reduce((n, x) => n + x.components.filter(c => c.type === 17).length, 0);
    const questions = out.lessons.reduce((n, x) => n + x.components.filter(c => c.type !== 17 && c.type !== 1).length, 0);
    summary.push({ chapter, lessons: out.lessons.length, cards, questions, errors: out.errors.length });
    if (!CONFIG.DRY_RUN && CONFIG.DOWNLOAD_EACH_CHAPTER) download(`dungmori-n3-ch${chapter}.json`, out);
    log(`Xong Chương ${chapter}: ${out.lessons.length} bài, ${cards} thẻ, ${questions} câu hỏi, ${out.errors.length} lỗi`);
  }
  } finally {
    // Luôn lưu những gì đã lấy được, kể cả khi bị dừng hoặc gặp lỗi giữa chừng.
    console.table(summary);
    if (!CONFIG.DRY_RUN) {
      saveAll();
      // Chrome có thể chặn tải file mà không báo gì, nên copy luôn vào clipboard để chắc chắn.
      if (devtoolsCopy) window.__dmCopyAll();
    }
    log('Hoàn tất. Trong repo hoc-n3 chạy: npm run import:dungmori -- --clipboard');
    log('(hoặc npm run import:dungmori nếu file dungmori-n3-all.json đã có trong Downloads).');
    log('Đừng đóng tab này trước khi import xong: gõ __dmCopyAll() để copy lại nếu cần.');
  }
  return summary;
})();
