'use client';

import React, { useEffect } from 'react';
import { SessionProvider } from 'next-auth/react';

export function Providers({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem('watchdog_theme') || 'dark';
      document.documentElement.setAttribute('data-theme', savedTheme);
    } catch (e) {
      console.error('Failed to load theme:', e);
    }
  }, []);

  return <SessionProvider>{children}</SessionProvider>;
}
