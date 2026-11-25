import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

type Theme = 'dark' | 'light';
const STORAGE_KEY = 'nodexia-theme';

const current = (): Theme => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');

export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#e9e6e0' : '#131314');
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    /* navigation privée : le choix ne sera pas mémorisé */
  }
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>('dark');
  useEffect(() => setTheme(current()), []);

  const next: Theme = theme === 'dark' ? 'light' : 'dark';
  return (
    <button
      type="button"
      onClick={() => {
        applyTheme(next);
        setTheme(next);
      }}
      className="w-11 h-11 shrink-0 inline-flex items-center justify-center rounded-full border-[3px] border-ink bg-paper hover:bg-ink hover:text-paper transition-colors"
      aria-label={next === 'light' ? 'Passer en mode clair' : 'Passer en mode sombre'}
      title={next === 'light' ? 'Mode clair' : 'Mode sombre'}
    >
      {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
    </button>
  );
}
