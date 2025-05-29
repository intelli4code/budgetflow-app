
'use client';

import * as _React from 'react'; // Renamed to _React to avoid conflict
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@/contexts/AuthContext';
import { Toaster } from '@/components/ui/toaster';

interface ProvidersProps {
  children: _React.ReactNode;
}

export default function Providers({ children }: ProvidersProps) {
  // Ensure QueryClient is only created once per client session
  const [queryClient] = _React.useState(() => new QueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        {children}
        <Toaster />
      </AuthProvider>
    </QueryClientProvider>
  );
}
