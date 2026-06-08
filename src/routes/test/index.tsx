import React from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { TestList } from '@/components/test/TestList';

export const Route = createFileRoute('/test/' as any)({
  component: TestPage,
});

function TestPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 sm:px-6 py-6">
      <TestList />
    </main>
  );
}
