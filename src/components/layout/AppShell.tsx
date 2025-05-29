
'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Menu, Bell, UserCircle, Search, PlusCircle, LogOut, Loader2 } from 'lucide-react';
import { NAV_ITEMS, APP_NAME } from '@/lib/constants';
import { Logo } from '@/components/icons/Logo';
import NavLink from './NavLink'; // NavLink will now handle its own loading trigger
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import * as React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useGlobalLoading } from '@/contexts/GlobalLoadingContext'; // Added

export default function AppShell({ children }: { children: React.ReactNode }) {
  const currentPathname = usePathname(); // Renamed for clarity
  const router = useRouter();
  const { user, loading: authLoading, logout } = useAuth();
  const { setIsLoadingPage } = useGlobalLoading(); // Added
  const [isMobileNavOpen, setIsMobileNavOpen] = React.useState(false);

  // Effect to turn off loading dialog when pathname changes
  React.useEffect(() => {
    setIsLoadingPage(false);
  }, [currentPathname, setIsLoadingPage]);

  const protectedRoutes = NAV_ITEMS.map(item => item.href); 
  const isPublicPage = ['/login', '/signup'].includes(currentPathname);

  React.useEffect(() => {
    if (!authLoading && !user && !isPublicPage) {
      router.push('/login');
    }
  }, [user, authLoading, currentPathname, router, isPublicPage]);

  // Handle navigation click for links not using NavLink component
  const handleGenericLinkClick = (targetHref: string) => {
    if (targetHref !== currentPathname) {
      setIsLoadingPage(true);
    }
    // For mobile, also close the sheet
    if (isMobileNavOpen) {
        setIsMobileNavOpen(false);
    }
  };


  if (authLoading && !isPublicPage) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }
  
  if (!user && !isPublicPage) {
     return null; 
  }
  
  if (isPublicPage) {
    return <>{children}</>;
  }

  const getUserFallback = () => {
    if (user?.email) {
      return user.email.charAt(0).toUpperCase();
    }
    return "U";
  }

  return (
    <div className="flex min-h-screen w-full bg-background">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-10 hidden w-64 flex-col border-r bg-sidebar text-sidebar-foreground sm:flex">
        <div className="flex h-16 items-center border-b border-sidebar-border px-6 shrink-0">
          <Link href="/" className="flex items-center gap-2 font-semibold" onClick={() => handleGenericLinkClick('/')}>
            <Logo className="h-8 w-auto text-sidebar-primary" />
          </Link>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-4">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.href} item={item} /> // NavLink handles its own loading trigger
          ))}
        </nav>
        <div className="mt-auto p-4 border-t border-sidebar-border">
            <Button variant="default" className="w-full bg-primary hover:bg-primary/90 text-primary-foreground" asChild>
                 <Link href="/transactions/new" onClick={() => handleGenericLinkClick('/transactions/new')}>
                    <PlusCircle className="mr-2 h-5 w-5" /> Add Transaction
                 </Link>
            </Button>
        </div>
      </aside>

      <div className="flex flex-1 flex-col sm:pl-64">
        {/* Mobile Header & Desktop Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b bg-card px-4 sm:px-6">
          {/* Mobile Nav Trigger */}
          <Sheet open={isMobileNavOpen} onOpenChange={setIsMobileNavOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="sm:hidden shrink-0">
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle navigation menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="flex flex-col bg-sidebar text-sidebar-foreground p-0 w-64 sm:w-72">
              <div className="flex h-16 items-center border-b border-sidebar-border px-6">
                <Link href="/" className="flex items-center gap-2 font-semibold" onClick={() => handleGenericLinkClick('/')}>
                  <Logo className="h-8 w-auto text-sidebar-primary" />
                </Link>
              </div>
              <nav className="grid gap-2 text-lg font-medium p-4">
                {NAV_ITEMS.map((item) => (
                  // Use NavLink here as well for consistency if its styling matches
                  // Or apply similar logic directly to this Link
                   <NavLink 
                      key={item.href} 
                      item={item} 
                      onClick={() => setIsMobileNavOpen(false)} // NavLink's internal onClick will also trigger loading
                    />
                ))}
              </nav>
               <div className="mt-auto p-4 border-t border-sidebar-border">
                <Button variant="default" className="w-full bg-primary hover:bg-primary/90 text-primary-foreground" asChild>
                    <Link href="/transactions/new" onClick={() => handleGenericLinkClick('/transactions/new')}>
                        <PlusCircle className="mr-2 h-5 w-5" /> Add Transaction
                    </Link>
                </Button>
              </div>
            </SheetContent>
          </Sheet>
          
          <div className="hidden sm:block flex-1">
            <h1 className="text-xl font-semibold truncate">
              {NAV_ITEMS.find(item => currentPathname === item.href || (item.href !== '/' && currentPathname.startsWith(item.href)))?.label || APP_NAME}
            </h1>
          </div>

          <div className="ml-auto flex items-center gap-2 sm:gap-4">
            <form className="relative hidden md:block">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search..." 
                className="pl-8 w-full sm:w-[200px] lg:w-[250px] bg-background" 
              />
            </form>
            <Button variant="ghost" size="icon" className="rounded-full">
              <Bell className="h-5 w-5" />
              <span className="sr-only">Notifications</span>
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-full">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={user?.photoURL || "https://placehold.co/100x100.png"} alt="User avatar" data-ai-hint="user avatar"/>
                    <AvatarFallback>{getUserFallback()}</AvatarFallback>
                  </Avatar>
                  <span className="sr-only">Toggle user menu</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>{user?.displayName || user?.email || 'My Account'}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                    <Link href="/settings" onClick={(e) => { e.preventDefault(); handleGenericLinkClick('/settings'); router.push('/settings'); }}>Settings</Link>
                </DropdownMenuItem>
                <DropdownMenuItem disabled>Support</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={logout} className="text-destructive focus:text-destructive focus:bg-destructive/10">
                  <LogOut className="mr-2 h-4 w-4" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <main className="flex-1 p-4 sm:p-6 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
