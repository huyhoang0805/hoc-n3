import { createRootRoute, Outlet } from '@tanstack/react-router';
import { Header } from '@/components/layout/Header';
import { TabNav } from '@/components/layout/TabNav';
import { SearchProvider, useSearch } from '@/context/SearchContext';

export const Route = createRootRoute({
  component: RootComponent,
});

function RootLayout() {
  const { setSearchQuery } = useSearch();

  return (
    <div className="min-h-screen bg-slate-900">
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
