import * as React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'green' | 'blue' | 'red' | 'purple' | 'yellow';
}

export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, variant = 'default', ...props }, ref) => {
    return (
      <span
        ref={ref}
        className={cn(
          'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold',
          {
            'bg-slate-700 text-slate-300': variant === 'default',
            'bg-green-900/60 text-green-400 border border-green-800': variant === 'green',
            'bg-blue-900/60 text-blue-400 border border-blue-800': variant === 'blue',
            'bg-red-900/60 text-red-400 border border-red-800': variant === 'red',
            'bg-purple-900/60 text-purple-400 border border-purple-800': variant === 'purple',
            'bg-yellow-900/60 text-yellow-400 border border-yellow-800': variant === 'yellow',
          },
          className
        )}
        {...props}
      />
    );
  }
);

Badge.displayName = 'Badge';
