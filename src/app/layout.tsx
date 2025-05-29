
import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
// Toaster will be rendered by Providers
// QueryClient and QueryClientProvider will be handled by Providers
// AuthProvider will be handled by Providers
import AppShell from '@/components/layout/AppShell';
import Providers from '@/components/Providers'; // Import the new Providers component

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
      <body className="font-sans antialiased">
        <Providers> {/* Use the Providers component to wrap context providers and Toaster */}
          <AppShell>
            {children}
          </AppShell>
        </Providers>
      </body>
    </html>
  );
}
