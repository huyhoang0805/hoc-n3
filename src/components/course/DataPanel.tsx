import { useRef, useState } from 'react';
import {
  clearImportedCourse,
  exportCourseBundle,
  importCourseFile,
  useCourseData,
  useCourseIndex,
} from '@/data/course';
import { BUNDLE_FILENAME } from '@/data/course/bundle';
import { cn } from '@/lib/utils';

type Busy = null | 'import' | 'export' | 'clear';

/**
 * Nạp / xuất / xoá bộ dữ liệu khoá học trên thiết bị này. Dữ liệu chỉ nằm trong trình duyệt
 * (IndexedDB), không được gửi lên server, nên bản deploy công khai vẫn không chứa nội dung khoá học.
 */
export function DataPanel() {
  const source = useCourseData(s => s.source);
  const importedAt = useCourseData(s => s.importedAt);
  const index = useCourseIndex();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<Busy>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const chapterCount = source === 'sample' ? 0 : index.chapters.length;
  const cardCount = index.chapters.reduce((n, c) => n + c.lessons.reduce((m, l) => m + l.cardIds.length, 0), 0);

  const run = async (kind: Exclude<Busy, null>, fn: () => Promise<string>) => {
    setBusy(kind);
    setMsg(null);
    try {
      setMsg({ ok: true, text: await fn() });
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : String(err) });
    } finally {
      setBusy(null);
      setConfirmClear(false);
    }
  };

  const onFile = (file: File | undefined) => {
    if (!file) return;
    void run('import', async () => {
      const r = await importCourseFile(file);
      return `Đã nạp ${r.chapters} chương, ${r.cards.toLocaleString('vi-VN')} thẻ. Dữ liệu lưu trên thiết bị này, lần sau mở là dùng ngay.`;
    });
    if (fileRef.current) fileRef.current.value = '';
  };

  const picker = (
    <input
      ref={fileRef}
      type="file"
      accept=".json,application/json"
      className="hidden"
      onChange={e => onFile(e.target.files?.[0])}
    />
  );

  const status = msg && (
    <p className={cn('mt-2 rounded-xl px-3 py-2 text-sm font-semibold', msg.ok ? 'bg-good/10 text-good' : 'bg-bad/10 text-bad')}>
      {msg.text}
    </p>
  );

  if (source === 'sample') {
    return (
      <div className="mb-6 rounded-2xl border-2 border-primary/30 bg-primary/5 p-5">
        {picker}
        <h2 className="text-lg font-extrabold text-ink">📦 Nạp bộ dữ liệu khoá N3 vào thiết bị này</h2>
        <p className="mt-1 text-sm text-muted">
          Hiện đang dùng 1 bài mẫu. Chọn file <code>{BUNDLE_FILENAME}</code> (xuất từ máy tính) hoặc{' '}
          <code>dungmori-n3-all.json</code>. Chỉ cần nạp <b>một lần</b>: dữ liệu lưu trong trình duyệt của thiết bị này và
          không được gửi đi đâu.
        </p>
        <button onClick={() => fileRef.current?.click()} disabled={busy !== null} className="btn-primary mt-3">
          {busy === 'import' ? 'Đang nạp…' : '📥 Chọn file để nạp'}
        </button>
        {status}
        <details className="mt-3 text-sm text-muted">
          <summary className="cursor-pointer font-semibold">Chưa có file? Cách lấy dữ liệu</summary>
          <ol className="mt-2 list-decimal space-y-1 pl-5">
            <li>
              Trên máy tính: mở <code>dungmori.com/khoa-hoc/jlpt-n3</code> (đã đăng nhập) → DevTools → Console, dán{' '}
              <code>scripts/dungmori-scraper.js</code> rồi Enter.
            </li>
            <li>
              Chạy <code>npm run import:dungmori -- --clipboard</code>, rồi <code>npm run export:dungmori</code> để có một file{' '}
              <code>{BUNDLE_FILENAME}</code> gồm cả 9 chương.
            </li>
            <li>Chuyển file sang điện thoại (AirDrop, iCloud Drive…) rồi bấm nút trên để nạp.</li>
          </ol>
        </details>
      </div>
    );
  }

  return (
    <div className="panel p-4 text-sm">
      {picker}
      <h3 className="font-bold text-ink">Dữ liệu khoá học</h3>
      <p className="mt-1 text-muted">
        {source === 'imported' ? '📦 Đã nạp trên thiết bị này' : '💻 Lấy từ thư mục src/data/dungmori trên máy'} ·{' '}
        {chapterCount} chương · {cardCount.toLocaleString('vi-VN')} thẻ
        {importedAt && <> · nạp lúc {new Date(importedAt).toLocaleString('vi-VN')}</>}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          onClick={() => run('export', async () => (await exportCourseBundle(), `Đã tải về ${BUNDLE_FILENAME}.`))}
          disabled={busy !== null}
          className="rounded-xl border-2 border-line px-3 py-1.5 font-semibold text-ink hover:border-primary hover:text-primary disabled:opacity-50"
        >
          {busy === 'export' ? 'Đang xuất…' : '📤 Xuất 1 file'}
        </button>
        <button
          onClick={() => fileRef.current?.click()}
          disabled={busy !== null}
          className="rounded-xl border-2 border-line px-3 py-1.5 font-semibold text-ink hover:border-primary hover:text-primary disabled:opacity-50"
        >
          {busy === 'import' ? 'Đang nạp…' : '📥 Nạp file'}
        </button>
        {source === 'imported' &&
          (confirmClear ? (
            <>
              <button
                onClick={() => run('clear', async () => (await clearImportedCourse(), 'Đã xoá dữ liệu đã nạp. Tiến độ học vẫn giữ nguyên.'))}
                className="rounded-xl bg-bad px-3 py-1.5 font-semibold text-white"
              >
                Xoá thật
              </button>
              <button onClick={() => setConfirmClear(false)} className="px-2 font-semibold text-muted">
                Huỷ
              </button>
            </>
          ) : (
            <button onClick={() => setConfirmClear(true)} className="px-2 font-semibold text-muted hover:text-bad">
              Xoá
            </button>
          ))}
      </div>
      {status}
      <p className="mt-2 text-xs text-faint">
        Xuất 1 file rồi nạp vào điện thoại hay máy khác là học được ngay. Trên iPhone, “Thêm vào Màn hình chính” để Safari
        không tự xoá dữ liệu khi lâu không mở.
      </p>
    </div>
  );
}
