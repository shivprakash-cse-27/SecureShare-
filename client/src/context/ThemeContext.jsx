import React, { createContext, useContext, useState, useEffect } from 'react';

export const ThemeContext = createContext({
  theme: 'crimson', // 'crimson' | 'bronze'
  setTheme: () => {},
  toggleTheme: () => {},
});

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('secureshare_theme_mode') || localStorage.getItem('secureshare_brand_theme');
    if (saved === 'bronze' || saved === 'crimson') return saved;
    return 'crimson'; // Default theme: Crimson Red as specified
  });

  useEffect(() => {
    localStorage.setItem('secureshare_theme_mode', theme);
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('data-brand-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'crimson' ? 'bronze' : 'crimson'));
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useBrandTheme = () => useContext(ThemeContext);
