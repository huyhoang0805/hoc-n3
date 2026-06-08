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
```

## Deploy

App là SPA tĩnh dùng client-side routing nên cần **rewrite mọi path về
`index.html`** để deep-link / refresh không bị 404. Repo đã cấu hình sẵn:

- **Vercel** — `vercel.json` (rewrites). Import repo → deploy, không cần chỉnh.
- **Netlify** — `public/_redirects` (`/* /index.html 200`). Build command
  `npm run build`, publish directory `dist`.

## License

[MIT](./LICENSE)
