import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'Ops Console',
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default function OpsPortalLayout({ children }: { children: React.ReactNode }) {
  return children;
}
