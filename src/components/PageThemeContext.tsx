import React, { createContext, useState, useContext, useMemo } from 'react';

type PageTheme = 'default' | 'jamb' | 'study' | 'analysis';

interface PageThemeContextType {
  pageTheme: PageTheme;
  setPageTheme: (theme: PageTheme) => void;
}

const PageThemeContext = createContext<PageThemeContextType | undefined>(undefined);

export const PageThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [pageTheme, setPageTheme] = useState<PageTheme>('default');

  const value = useMemo(() => ({ pageTheme, setPageTheme }), [pageTheme]);

  return (
    <PageThemeContext.Provider value={value}>
      <div data-page-theme={pageTheme}>
        {children}
      </div>
    </PageThemeContext.Provider>
  );
};

export const usePageTheme = () => {
  const context = useContext(PageThemeContext);
  if (context === undefined) {
    throw new Error('usePageTheme must be used within a PageThemeProvider');
  }
  return context;
};
