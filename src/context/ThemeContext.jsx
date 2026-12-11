import { createContext, useContext } from 'react'

/* Light only (Dec 2026). The provider stays so every existing useTheme() call
   keeps working and reads 'light'; the leftover dark branches can be removed
   file by file. */
const VALUE = { theme: 'light', toggle: () => {} }
const ThemeContext = createContext(VALUE)

export function ThemeProvider({ children }) {
  return <ThemeContext.Provider value={VALUE}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  return useContext(ThemeContext)
}
