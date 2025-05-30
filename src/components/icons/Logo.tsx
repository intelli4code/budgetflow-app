
// import Image from 'next/image'; // Temporarily commented out
import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

interface LogoProps extends HTMLAttributes<HTMLDivElement> {
  // Custom props for the Logo component, if any, can be added here.
}

export function Logo({ className, ...props }: LogoProps) {
  return (
    <div
      className={cn("flex items-center justify-center text-xl font-semibold text-primary", className)} // Basic styling for text logo
      aria-label="BudgetFlow App Icon"
      {...props}
    >
      BF {/* Placeholder Text Logo */}
      {/*
      <Image
        src="https://lh5.googleusercontent.com/qWl9BqoaHjlBANLIs8xLRHA-e1gojKLruoUUfYqdEGt-7tIc1LGmv3pfKAZFk9Yb60YX3_j0uMbXOGZ1hZ7zod8=w1280"
        alt="BudgetFlow App Icon"
        layout="fill"
        objectFit="contain"
        priority
        unoptimized={true}
      />
      */}
    </div>
  );
}
