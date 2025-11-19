import * as React from 'react';
import { cn } from '@/lib/utils';

const Progress = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('h-3 w-full rounded-full bg-white/40', className)} {...props} />
  )
);
Progress.displayName = 'Progress';

const ProgressBar = ({ value }: { value: number }) => (
  <div
    className="h-full rounded-full bg-bahama-aqua transition-all"
    style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
  />
);

export { Progress, ProgressBar };
