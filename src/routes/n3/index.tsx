import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/n3/')({
  beforeLoad: () => {
    throw redirect({ to: '/n3/grammar' as any });
  },
  component: () => null,
});
