# 日本語文法 N5→N3 — Japanese Study App

Ứng dụng web học tiếng Nhật từ **N5 đến N3**: ngữ pháp, kanji, từ vựng theo
giáo trình Minna no Nihongo, luyện đọc hiểu và làm đề thi thử JLPT. Hoàn toàn
client-side, dữ liệu tĩnh, chạy ngay trên trình duyệt.

## Tính năng

- **Ngữ pháp** — tra cứu mẫu ngữ pháp theo cấp độ (N5/N4/N3), có furigana và ví dụ
- **Kanji** — flashcard (2 chế độ) và quiz kanji
- **Minna no Nihongo** — bài học theo từng lesson, bảng từ vựng, kanji theo bài
- **Quiz** — luyện trắc nghiệm ngữ pháp/từ vựng
- **Reading** — luyện đọc hiểu với đoạn văn + câu hỏi
- **Test** — đề thi thử dạng JLPT, chấm điểm và xem kết quả

## Khoá N3 theo bài + ôn tập lặp lại ngắt quãng

Trang `/course` (mặc định khi mở app) học theo **Chương 1–9 × Bài 1–3**, mỗi bài gồm
**Chữ Hán · Từ vựng · Ngữ pháp**:

- **Flashcard có lịch ôn** (biến thể SM-2 giống Anki, xem `src/lib/srs.ts`): lật thẻ rồi
  chấm Quên / Khó / Nhớ / Dễ, app tự hẹn ngày ôn tiếp theo dựa trên đường cong lãng quên.
- **Luyện bài tập kiểu Duolingo**: trắc nghiệm, sắp xếp câu, nối từ. Câu sai được hỏi lại
  ngay trong lượt, rồi đưa vào mục **Ôn câu sai** và quay lại theo lịch.
- **5 chế độ học** cho từng phần, cả bài (tab "Cả bài") hoặc nhiều bài ghép lại (`/course/study`):
  Học thẻ (có lịch ôn) · Lật thẻ (Đã thuộc / Chưa thuộc) · Trắc nghiệm (nghĩa, từ, cách đọc sinh từ
  thẻ) · Ghép thẻ (đua thời gian) · Bài tập. Có tuỳ chọn **Trộn** và số lượng.
- **3 giao diện** cho khu học: Sáng (mặc định, dễ đọc chữ nhỏ/furigana nhất), Giấy (nền kem),
  Tối (xanh navy). Màu khai báo bằng biến CSS trong `src/index.css`.
- Tiến độ lưu trong `localStorage` (khoá `hoc-n3-srs`, giao diện ở `hoc-n3-theme`).

### Nạp nội dung khoá học Dungmori (chỉ dùng cá nhân)

Chưa nạp thì app chạy với 1 bài **dữ liệu mẫu tự soạn**. Để dùng nội dung khoá bạn đã mua:

1. Mở https://dungmori.com/khoa-hoc/jlpt-n3 (đã đăng nhập) → DevTools → Console, dán toàn bộ
   `scripts/dungmori-scraper.js`, Enter. Script tải chậm từng trang (~18 phút cho 9 chương),
   xong thì tải về **một** file `dungmori-n3-all.json` vào Downloads **và** copy toàn bộ dữ liệu
   vào clipboard (Chrome có thể chặn tải file mà không báo). Không lấy video, PDF.
   Chỉ lấy một số chương: đặt `window.__DM_CONFIG = { START_CHAPTER: 2 }` trước khi dán.
   Đừng đóng tab trước khi import xong; gõ `__dmCopyAll()` để copy lại.
2. `npm run import:dungmori -- --clipboard` (hoặc bỏ `--clipboard` để đọc file từ Downloads)
   → chuẩn hoá vào `src/data/dungmori/` (bản thô giữ ở `data-private/`, chương đã nạp được
   giữ lại). Đổi định dạng sau này: `npm run import:dungmori -- --rebuild`.
3. Khởi động lại `npm run dev`.

### Học trên điện thoại / máy khác (bản deploy không có dữ liệu)

1. `npm run export:dungmori` → **một** file `data-private/hoc-n3-khoa-n3.json` (~5 MB, cả 9 chương).
   Hoặc bấm **📤 Xuất 1 file** ở trang Khoá N3 khi chạy trên máy.
2. Chuyển file sang thiết bị khác (AirDrop, iCloud Drive…), mở app (kể cả bản trên Vercel) →
   **📥 Chọn file để nạp**. Nạp một lần là dùng ngay; dữ liệu lưu trong IndexedDB của trình duyệt
   trên thiết bị đó, không gửi lên server. Cũng nạp thẳng được file thô `dungmori-n3-all.json`.
3. Trên iPhone nên “Thêm vào Màn hình chính” để Safari không tự xoá dữ liệu khi lâu không mở.
   Tiến độ học lưu riêng trên từng thiết bị.

> ⚠️ Nội dung khoá học thuộc bản quyền Dungmori. Hai thư mục trên đã nằm trong `.gitignore`;
> **đừng commit và đừng deploy công khai** bản build có chứa dữ liệu này (bản deploy từ git
> sẽ tự dùng dữ liệu mẫu). Việc tải hàng loạt có thể vi phạm điều khoản sử dụng của Dungmori.

## Tech stack

| Layer | Công nghệ |
|---|---|
| Build | Vite 5 |
| UI | React 18 + TypeScript |
| Routing | TanStack Router (file-based) |
| State | Zustand |
| Styling | Tailwind CSS 3 |
| Components | Radix UI primitives + lucide-react icons |
| Font | Noto Sans JP |

## Chạy local

Yêu cầu **Node 18+**.

```bash
npm install
npm run dev        # dev server (Vite, HMR)
```

Mở http://localhost:5173.

## Scripts

```bash
npm run dev        # khởi động dev server
npm run build      # build production -> dist/
npm run preview    # preview bản build
npm run typecheck  # tsc -b, không emit
npm run lint       # eslint
npm test           # vitest (thuật toán SRS, chuẩn hoá dữ liệu)
npm run import:dungmori  # nạp dữ liệu khoá học đã tải về
```

## Deploy

App là SPA tĩnh dùng client-side routing nên cần **rewrite mọi path về
`index.html`** để deep-link / refresh không bị 404. Repo đã cấu hình sẵn:

- **Vercel** — `vercel.json` (rewrites). Import repo → deploy, không cần chỉnh.
- **Netlify** — `public/_redirects` (`/* /index.html 200`). Build command
  `npm run build`, publish directory `dist`.

## License

[MIT](./LICENSE)
