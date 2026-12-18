import { useMemo } from 'react';
import { sanitizeHtml } from '@/lib/sanitize';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/lib/utils';

interface RichTextProps {
  html: string;
  className?: string;
  /** Bỏ qua công tắc furigana chung (ví dụ mặt trước thẻ luôn ẩn furigana) */
  furigana?: boolean;
}

/** Hiển thị HTML của dữ liệu khoá học (đã lọc), tôn trọng công tắc furigana trên Header. */
export function RichText({ html, className, furigana }: RichTextProps) {
  const showFurigana = useAppStore(s => s.showFurigana);
  const clean = useMemo(() => sanitizeHtml(html), [html]);
  const show = furigana ?? showFurigana;
  return (
    <div
      className={cn('rich-text', !show && 'furigana-off', className)}
      dangerouslySetInnerHTML={{ __html: clean }}
    />
  );
}
