
// import Image from 'next/image';
import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

interface LogoProps extends HTMLAttributes<HTMLDivElement> {
  // Custom props for the Logo component, if any, can be added here.
}

export function Logo({ className, ...props }: LogoProps) {
  return (
    <div
      className={cn("flex items-center justify-center text-xl font-semibold", className)}
      aria-label="BudgetFlow App Logo"
      {...props}
    >
      <span className="text-primary">Budget</span>
      <span className="text-accent">Flow</span>
    </div>
  );
}
