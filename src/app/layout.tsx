import type { Metadata } from 'next';
import { Outfit, Inter } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/Providers';

const outfit = Outfit({
  subsets: ['latin'],
  variable: '--font-outfit',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'watchdog — Developer-First 가용성 & Uptime 관제 플랫폼',
  description: '전 세계 분산 Go 노드 기반의 초경량 가용성 모니터링 및 카카오 알림톡 장애 전파 시스템',
};

const themeInitScript = `(function(){try{var t=localStorage.getItem('watchdog_theme');if(t==='light'||t==='dark'){document.documentElement.setAttribute('data-theme',t);}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className={`${outfit.variable} ${inter.variable}`} data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="relative min-h-screen">
        {/* Subtle Tech Grid Background */}
        <div className="tech-grid-bg fixed inset-0 pointer-events-none z-0 opacity-40 dark:opacity-60" />
        <Providers>
          <div className="relative z-10 min-h-screen flex flex-col">
            {children}
          </div>
        </Providers>
      </body>
    </html>
  );
}
