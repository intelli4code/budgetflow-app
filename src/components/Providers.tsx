
'use client';

import * as _React from 'react'; 
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@/contexts/AuthContext';
import { Toaster } from '@/components/ui/toaster';
import { useTheme } from '@/hooks/use-theme'; // Import useTheme

interface ProvidersProps {
  children: _React.ReactNode;
}

// This component ensures useTheme hook runs on the client to apply the theme
function ThemeInitializer() {
  useTheme(); // Initialize and apply theme
  return null; // This component doesn't render anything itself
}

export default function Providers({ children }: ProvidersProps) {
  const [queryClient] = _React.useState(() => new QueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ThemeInitializer /> {/* Add ThemeInitializer here */}
        {children}
        <Toaster />
      </AuthProvider>
    </QueryClientProvider>
  );
}
