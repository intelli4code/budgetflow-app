import Image from 'next/image';
import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

interface LogoProps extends HTMLAttributes<HTMLDivElement> {
  // Custom props for the Logo component, if any, can be added here.
  // For now, we rely on className for sizing.
}

export function Logo({ className, ...props }: LogoProps) {
  return (
    <div
      className={cn("relative", className)} // The className passed from parent will control the size
      aria-label="BudgetFlow App Icon"
      {...props}
    >
      <Image
        src="https://lh5.googleusercontent.com/qWl9BqoaHjlBANLIs8xLRHA-e1gojKLruoUUfYqdEGt-7tIc1LGmv3pfKAZFk9Yb60YX3_j0uMbXOGZ1hZ7zod8=w1280"
        alt="BudgetFlow App Icon"
        layout="fill"
        objectFit="contain" // Ensures the image scales nicely and maintains aspect ratio
        priority // Marks the image as high-priority, good for LCP elements like logos
      />
    </div>
  );
}
