import { useEffect } from 'react';
import { createRootRoute, Outlet, useRouterState } from '@tanstack/react-router';
import { Header } from '@/components/layout/Header';
import { TabNav } from '@/components/layout/TabNav';
import { SearchProvider, useSearch } from '@/context/SearchContext';
import { useThemeStore } from '@/store/useThemeStore';

export const Route = createRootRoute({
  component: RootComponent,
});

function RootLayout() {
  const { setSearchQuery } = useSearch();
  const pathname = useRouterState({ select: s => s.location.pathname });
  const studyTheme = useThemeStore(s => s.theme);
  // Khu Khoá N3 dùng giao diện học đã chọn; các trang cũ giữ giao diện tối ban đầu.
  const theme = pathname.startsWith('/course') ? studyTheme : 'classic';

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <Header onSearch={setSearchQuery} />
      <TabNav />
      <Outlet />
    </div>
  );
}

function RootComponent() {
  return (
    <SearchProvider>
      <RootLayout />
    </SearchProvider>
  );
}
