
'use client';

import * as _React from 'react'; 
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@/contexts/AuthContext';
import { Toaster } from '@/components/ui/toaster';
import { useTheme } from '@/hooks/use-theme';
import { GlobalLoadingProvider } from '@/contexts/GlobalLoadingContext'; // Added
import GlobalLoadingDialog from '@/components/shared/GlobalLoadingDialog'; // Added

interface ProvidersProps {
  children: _React.ReactNode;
}

function ThemeInitializer() {
  useTheme(); 
  return null;
}

export default function Providers({ children }: ProvidersProps) {
  const [queryClient] = _React.useState(() => new QueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <GlobalLoadingProvider> {/* Added */}
          <ThemeInitializer /> 
          {children}
          <Toaster />
          <GlobalLoadingDialog /> {/* Added */}
        </GlobalLoadingProvider> {/* Added */}
      </AuthProvider>
    </QueryClientProvider>
  );
}
