import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import AppShell from '@/components/layout/AppShell'; // Import AppShell

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'BudgetFlow - Manage Your Finances',
  description: 'Intuitive budgeting and expense tracking with BudgetFlow.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <body className="font-sans antialiased"> {/* Use Tailwind's font-sans, which will pick up the CSS var */}
        {/* AppShell will provide the main layout (sidebar, header) */}
        {/* It should conditionally render based on route (e.g., not on login page) */}
        {/* For now, we assume it wraps content that needs the shell */}
        {/* A more robust solution would involve route groups and different layouts */}
        <AppShell>
          {children}
        </AppShell>
        <Toaster />
      </body>
    </html>
  );
}
