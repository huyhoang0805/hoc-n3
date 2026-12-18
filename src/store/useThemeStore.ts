import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type StudyTheme = 'light' | 'sepia' | 'dark';

export const STUDY_THEMES: { id: StudyTheme; icon: string; label: string; hint: string }[] = [
  { id: 'light', icon: '☀️', label: 'Sáng', hint: 'Dễ đọc nhất khi phòng đủ sáng' },
  { id: 'sepia', icon: '📜', label: 'Giấy', hint: 'Nền kem, dịu mắt khi học lâu' },
  { id: 'dark', icon: '🌙', label: 'Tối', hint: 'Cho buổi tối, phòng thiếu sáng' },
];

interface ThemeStore {
  theme: StudyTheme;
  setTheme: (t: StudyTheme) => void;
}

/** Giao diện của khu Khoá N3. Các trang cũ vẫn giữ giao diện tối "classic". */
export const useThemeStore = create<ThemeStore>()(
  persist(
    set => ({
      theme: 'light',
      setTheme: theme => set({ theme }),
    }),
    { name: 'hoc-n3-theme', version: 1 },
  ),
);
