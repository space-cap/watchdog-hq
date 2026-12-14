'use client';

import React, { useEffect, useState } from 'react';
import { Sun, Moon } from 'lucide-react';

export function ThemeToggle() {
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('watchdog_theme');
    const attr = document.documentElement.getAttribute('data-theme');
    const resolved: 'light' | 'dark' =
      saved === 'light' || saved === 'dark' ? saved : attr === 'light' ? 'light' : 'dark';
    setTheme(resolved);
    document.documentElement.setAttribute('data-theme', resolved);
    setMounted(true);
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);
    localStorage.setItem('watchdog_theme', nextTheme);
    document.documentElement.setAttribute('data-theme', nextTheme);
  };

  return (
    <button
      onClick={toggleTheme}
      type="button"
      className="p-2 rounded-lg transition-colors hover:bg-slate-100 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10"
      style={{ color: 'var(--text-tertiary)' }}
      title={theme === 'light' ? '다크 테마로 전환' : '라이트 테마로 전환'}
      aria-label={theme === 'light' ? '다크 테마로 전환' : '라이트 테마로 전환'}
    >
      {!mounted ? (
        <span className="block w-4 h-4" aria-hidden="true" />
      ) : theme === 'light' ? (
        <Moon size={16} />
      ) : (
        <Sun size={16} />
      )}
    </button>
  );
}
