import type { Level } from './grammar';

export interface SectionDef {
  id: string;
  title: string;
  icon: string;
  itemIds: string[];
}

const N5_SECTIONS: SectionDef[] = [
  {
    id: 's5-par',
    title: 'Trợ từ cơ bản',
    icon: '🔹',
    itemIds: ['n5-001', 'n5-002', 'n5-003', 'n5-004', 'n5-005', 'n5-006', 'n5-007', 'n5-008', 'n5-009', 'n5-010', 'n5-024', 'n5-027'],
  },
  {
    id: 's5-cop',
    title: 'Hệ từ です',
    icon: '🔹',
    itemIds: ['n5-011', 'n5-012'],
  },
  {
    id: 's5-verb',
    title: 'Chia động từ',
    icon: '🔹',
    itemIds: ['n5-013', 'n5-014', 'n5-015', 'n5-018'],
  },
  {
    id: 's5-adj',
    title: 'Tính từ',
    icon: '🔹',
    itemIds: ['n5-016', 'n5-017'],
  },
  {
    id: 's5-struct',
    title: 'Cấu trúc N5 quan trọng',
    icon: '🔹',
    itemIds: ['n5-019', 'n5-020', 'n5-021', 'n5-022', 'n5-023', 'n5-025', 'n5-026', 'n5-028', 'n5-029', 'n5-030'],
  },
];

const N4_SECTIONS: SectionDef[] = [
  {
    id: 's4-koto-plan',
    title: 'こと / つもり / 予定 (quyết định & kế hoạch)',
    icon: '🔹',
    itemIds: ['n4-001', 'n4-002', 'n4-003', 'n4-015', 'n4-016'],
  },
  {
    id: 's4-verb-form',
    title: 'Khả năng / Bị động / Sai khiến',
    icon: '🔹',
    itemIds: ['n4-004', 'n4-022', 'n4-023', 'n4-024'],
  },
  {
    id: 's4-mod-conj',
    title: 'Mức độ & Cách nối',
    icon: '🔹',
    itemIds: ['n4-005', 'n4-006', 'n4-007', 'n4-008'],
  },
  {
    id: 's4-think-give',
    title: 'Suy nghĩ, tường thuật & Cho – Nhận',
    icon: '🔹',
    itemIds: ['n4-009', 'n4-010', 'n4-021'],
  },
  {
    id: 's4-must',
    title: 'Nghĩa vụ & Cho phép',
    icon: '🔹',
    itemIds: ['n4-011', 'n4-012', 'n4-013', 'n4-014'],
  },
  {
    id: 's4-cond',
    title: 'Câu điều kiện (4 dạng)',
    icon: '🔹',
    itemIds: ['n4-017', 'n4-018', 'n4-019', 'n4-020'],
  },
  {
    id: 's4-guess',
    title: 'Suy đoán & Truyền đạt',
    icon: '🔹',
    itemIds: ['n4-025', 'n4-026', 'n4-027', 'n4-028'],
  },
  {
    id: 's4-concede',
    title: 'Nhượng bộ',
    icon: '🔹',
    itemIds: ['n4-029', 'n4-030'],
  },
  {
    id: 's4-you',
    title: 'Cấu trúc よう & Thay đổi',
    icon: '🔹',
    itemIds: ['n4-031', 'n4-032'],
  },
  {
    id: 's4-time-purp',
    title: 'Thời gian & Mục đích',
    icon: '🔹',
    itemIds: ['n4-033', 'n4-034', 'n4-035'],
  },
];

const N3_SECTIONS: SectionDef[] = [
  {
    id: 's3-time',
    title: 'Biểu đạt thời gian',
    icon: '🔹',
    itemIds: ['n3-001', 'n3-002', 'n3-003', 'n3-004', 'n3-005', 'n3-006'],
  },
  {
    id: 's3-state',
    title: 'Cách thức & Trạng thái',
    icon: '🔹',
    itemIds: ['n3-007', 'n3-008', 'n3-009', 'n3-033'],
  },
  {
    id: 's3-target',
    title: 'Đối tượng & Phạm vi',
    icon: '🔹',
    itemIds: ['n3-010', 'n3-011', 'n3-012', 'n3-025', 'n3-026', 'n3-027', 'n3-034'],
  },
  {
    id: 's3-corr',
    title: 'Tương quan & Đồng hành',
    icon: '🔹',
    itemIds: ['n3-013', 'n3-014', 'n3-015', 'n3-035', 'n3-038', 'n3-039'],
  },
  {
    id: 's3-wake',
    title: 'Nhóm わけ',
    icon: '🔹',
    itemIds: ['n3-016', 'n3-017', 'n3-018'],
  },
  {
    id: 's3-must',
    title: 'Nên / Phải / Đáng lẽ',
    icon: '🔹',
    itemIds: ['n3-019', 'n3-020', 'n3-021'],
  },
  {
    id: 's3-judge',
    title: 'Quan điểm & Phán đoán',
    icon: '🔹',
    itemIds: ['n3-022', 'n3-023', 'n3-024', 'n3-058', 'n3-059'],
  },
  {
    id: 's3-intent',
    title: 'Ý định & Mong muốn',
    icon: '🔹',
    itemIds: ['n3-028', 'n3-029', 'n3-030'],
  },
  {
    id: 's3-trigger',
    title: 'Cơ hội & Nhân dịp',
    icon: '🔹',
    itemIds: ['n3-031', 'n3-032'],
  },
  {
    id: 's3-contrast',
    title: 'Đối lập & Nhượng bộ',
    icon: '🔹',
    itemIds: ['n3-036', 'n3-037', 'n3-047', 'n3-054', 'n3-055'],
  },
  {
    id: 's3-hypoth',
    title: 'Giả định & Tiếc nuối',
    icon: '🔹',
    itemIds: ['n3-040', 'n3-041', 'n3-042', 'n3-045'],
  },
  {
    id: 's3-neg',
    title: 'Phủ định nâng cao',
    icon: '🔹',
    itemIds: ['n3-043', 'n3-044'],
  },
  {
    id: 's3-trait',
    title: 'Đặc điểm & Khuynh hướng',
    icon: '🔹',
    itemIds: ['n3-046', 'n3-048', 'n3-049', 'n3-050', 'n3-051', 'n3-052', 'n3-053'],
  },
  {
    id: 's3-ext',
    title: 'Bổ sung & Mở rộng',
    icon: '🔹',
    itemIds: ['n3-056', 'n3-057', 'n3-060'],
  },
];

export const SECTIONS_BY_LEVEL: Record<Level, SectionDef[]> = {
  N5: N5_SECTIONS,
  N4: N4_SECTIONS,
  N3: N3_SECTIONS,
};

export const SECTION_MAP: Record<string, string> = (() => {
  const map: Record<string, string> = {};
  (Object.values(SECTIONS_BY_LEVEL).flat() as SectionDef[]).forEach(section => {
    section.itemIds.forEach(id => {
      map[id] = section.id;
    });
  });
  return map;
})();
