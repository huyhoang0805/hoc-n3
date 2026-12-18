// Lọc HTML lấy từ dữ liệu khoá học trước khi render: chỉ giữ thẻ định dạng chữ và furigana,
// bỏ mọi thuộc tính. Chữ được tô màu (thường là phần cần nhấn mạnh) đổi thành class "hl" để
// dùng một màu nhấn hợp với giao diện đang chọn; màu đen/xám đậm (không phải nhấn mạnh) bị bỏ.

const ALLOWED = new Set([
  'P', 'BR', 'SPAN', 'RUBY', 'RT', 'RP', 'RB', 'STRONG', 'B', 'EM', 'I', 'U', 'S', 'SUB', 'SUP',
  'UL', 'OL', 'LI', 'DIV', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TD', 'TH', 'FONT',
]);
const DROP_WITH_CONTENT = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'IMG', 'VIDEO', 'AUDIO', 'SVG', 'MATH', 'LINK', 'META']);

function parseColor(value: string): [number, number, number] | null {
  const v = value.trim().toLowerCase();
  let m = v.match(/^#([0-9a-f]{3})$/);
  if (m) return [0, 1, 2].map(i => parseInt(m![1][i] + m![1][i], 16)) as [number, number, number];
  m = v.match(/^#([0-9a-f]{6})$/);
  if (m) return [0, 2, 4].map(i => parseInt(m![1].slice(i, i + 2), 16)) as [number, number, number];
  m = v.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
  if (v === 'black') return [0, 0, 0];
  return null;
}

/** Màu nhấn thật sự (cam, đỏ, xanh…), không phải đen/xám/trắng mặc định của trình soạn thảo. */
function isAccentColor(value: string): boolean {
  const rgb = parseColor(value);
  if (!rgb) return false;
  const [r, g, b] = rgb.map(c => c / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const saturation = max === 0 ? 0 : (max - min) / max;
  return saturation > 0.35 && max > 0.3;
}

function clean(node: Element) {
  for (const child of Array.from(node.children)) {
    if (DROP_WITH_CONTENT.has(child.tagName)) {
      child.remove();
      continue;
    }
    clean(child);
    if (!ALLOWED.has(child.tagName)) {
      child.replaceWith(...Array.from(child.childNodes));
      continue;
    }
    const color = (child as HTMLElement).style?.color || child.getAttribute('color') || '';
    for (const attr of Array.from(child.attributes)) child.removeAttribute(attr.name);
    if (color && isAccentColor(color)) child.setAttribute('class', 'hl');
  }
}

const cache = new Map<string, string>();

export function sanitizeHtml(html: string): string {
  if (!html) return '';
  const hit = cache.get(html);
  if (hit !== undefined) return hit;
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
  const root = doc.body.firstElementChild as HTMLElement;
  clean(root);
  const out = root.innerHTML;
  if (cache.size > 5000) cache.clear();
  cache.set(html, out);
  return out;
}

/** Văn bản thuần (không furigana) — dùng để đọc bằng giọng nói, so sánh đáp án. */
export function plainText(html: string): string {
  if (!html) return '';
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
  doc.querySelectorAll('rt, rp').forEach(el => el.remove());
  return (doc.body.textContent ?? '').replace(/\s+/g, ' ').trim();
}
