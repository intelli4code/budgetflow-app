
'use client';

import * as React from 'react';

interface GlobalLoadingContextType {
  isLoadingPage: boolean;
  setIsLoadingPage: (isLoading: boolean) => void;
}

const GlobalLoadingContext = React.createContext<GlobalLoadingContextType | undefined>(undefined);

export const GlobalLoadingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isLoadingPage, setIsLoadingPage] = React.useState(false);

  return (
    <GlobalLoadingContext.Provider value={{ isLoadingPage, setIsLoadingPage }}>
      {children}
    </GlobalLoadingContext.Provider>
  );
};

export const useGlobalLoading = (): GlobalLoadingContextType => {
  const context = React.useContext(GlobalLoadingContext);
  if (context === undefined) {
    throw new Error('useGlobalLoading must be used within a GlobalLoadingProvider');
  }
  return context;
};
