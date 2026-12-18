import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createRouter, RouterProvider } from '@tanstack/react-router';
import './index.css';
import { initCourseData } from './data/course';

// Import the generated route tree
import { routeTree } from './routeTree.gen';

const router = createRouter({ routeTree });

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

// Đọc bộ dữ liệu đã nạp trên thiết bị (IndexedDB, rất nhanh) trước khi vẽ để không bị nháy dữ liệu mẫu.
initCourseData().finally(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>
  );
});
