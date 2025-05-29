
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { NavItem } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { useGlobalLoading } from '@/contexts/GlobalLoadingContext';
import * as React from 'react';

interface NavLinkProps {
  item: NavItem;
  onClick?: () => void; // Added to support mobile nav closing
}

export default function NavLink({ item, onClick }: NavLinkProps) {
  const currentPathname = usePathname();
  const { setIsLoadingPage } = useGlobalLoading();
  const isActive = currentPathname === item.href || (item.href !== '/' && currentPathname.startsWith(item.href));

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (item.href !== currentPathname) {
      setIsLoadingPage(true);
    }
    if (onClick) {
      onClick();
    }
    // If item.href is the same as currentPathname, default Link behavior will handle it (or do nothing if already on page)
    // No need to preventDefault unless specific conditions are met.
  };

  return (
    <Link
      href={item.href}
      onClick={handleClick}
      className={cn(
        'flex items-center gap-3 rounded-lg px-3 py-2 text-sidebar-foreground transition-all hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
        isActive && 'bg-sidebar-accent text-sidebar-primary font-medium'
      )}
    >
      <item.icon className="h-5 w-5" />
      {item.label}
    </Link>
  );
}
