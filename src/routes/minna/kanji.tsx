import React from 'react';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { Home } from 'lucide-react';
import { MinnaKanjiFlashcard } from '@/components/minna/MinnaKanjiFlashcard';

export const Route = createFileRoute('/minna/kanji' as any)({
  component: MinnaKanjiPage,
});

function MinnaKanjiPage() {
  const navigate = useNavigate();
  return (
    <main className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-6">
      <div className="mb-5">
        <Link to={'/minna' as any} className="text-xs text-slate-500 hover:text-slate-300 inline-flex items-center gap-1 mb-2">
          <Home className="h-3 w-3" /> Danh sách 50 bài
        </Link>
        <h1 className="text-2xl font-bold text-white mb-1">🈳 Học Kanji theo bài Minna</h1>
        <p className="text-slate-400 text-sm">
          Chọn 1 hoặc nhiều bài để xáo trộn kanji học chung. Mỗi kanji có ví dụ từ vựng trong bài + thông tin chi tiết nếu nằm trong bộ 628 kanji N3.
        </p>
      </div>

      <MinnaKanjiFlashcard onExit={() => navigate({ to: '/minna' as any })} />
    </main>
  );
}
