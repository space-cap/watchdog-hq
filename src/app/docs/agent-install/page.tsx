import type { Metadata } from 'next';
import Link from 'next/link';
import React from 'react';
import { ArrowRight, Cpu, ShieldCheck, Terminal } from 'lucide-react';
import { PublicPageShell } from '@/components/PublicPageShell';
import { CopyCommandButton } from '@/components/CopyCommandButton';
import { SITE_NAME, SITE_URL } from '@/lib/site-config';

const PAGE_URL = `${SITE_URL}/docs/agent-install`;

export const metadata: Metadata = {
  title: 'Go 모니터링 에이전트 1분 설치 가이드 (Linux · Windows)',
  description:
    '8.2MB Go 정적 싱글 바이너리 기반 watchdog 에이전트를 Linux와 Windows 서버에 1분 만에 설치하고 CPU·메모리·디스크를 실시간 관제하는 방법입니다.',
  alternates: {
    canonical: '/docs/agent-install',
  },
  openGraph: {
    title: 'Go 모니터링 에이전트 1분 설치 가이드 | watchdog',
    description:
      '8.2MB Go 정적 싱글 바이너리 에이전트를 Linux/Windows 서버에 설치해 Zero-DB 보안 구조로 실시간 리소스를 모니터링하세요.',
    url: PAGE_URL,
    type: 'article',
    locale: 'ko_KR',
    siteName: SITE_NAME,
  },
};

export default function AgentInstallPage() {
  const installCmd = 'curl -fsSL https://get.watchdog.co.kr/agent.sh | sh';

  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: 'Go 모니터링 에이전트 1분 설치 가이드 (Linux · Windows)',
    description:
      'watchdog Go 싱글 바이너리 에이전트를 Linux와 Windows 서버에 설치하고 Bearer 토큰으로 안전하게 연결하는 가이드',
    url: PAGE_URL,
    inLanguage: 'ko-KR',
    author: { '@type': 'Organization', name: SITE_NAME },
    publisher: { '@type': 'Organization', name: SITE_NAME },
  };

  return (
    <PublicPageShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(articleSchema).replace(/</g, '\\u003c'),
        }}
      />

      <article className="space-y-10">
        {/* Breadcrumb & Header */}
        <header className="space-y-4">
          <div className="flex items-center gap-2 text-xs font-mono text-zinc-500 dark:text-zinc-400">
            <Link href="/" className="hover:underline">
              홈
            </Link>
            <span>/</span>
            <span>문서</span>
            <span>/</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
              에이전트 설치
            </span>
          </div>

          <h1
            className="text-3xl sm:text-4xl font-bold tracking-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            Go 모니터링 에이전트 1분 설치 가이드
          </h1>
          <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-2xl">
            watchdog 에이전트는 별도의 런타임(Node.js, Python, JVM) 없이 단독 실행되는
            <strong> 8.2MB Go 정적 컴파일 바이너리</strong>입니다. RAM 약 12.4MB, 평균 CPU 0.05%만 사용하여 운영 서버에 부담 없이 CPU·메모리·디스크를 실시간 수집합니다.
          </p>
        </header>

        {/* Key Specs */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="instrument-card p-5 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-mono text-emerald-600 dark:text-emerald-400 font-bold">
              <Cpu size={14} />
              <span>LIGHTWEIGHT</span>
            </div>
            <div className="text-lg font-bold font-mono" style={{ color: 'var(--text-primary)' }}>
              8.2 MB / 12.4 MB RAM
            </div>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              CGO-Free 정적 바이너리로 14ms 만에 즉시 기동됩니다.
            </p>
          </div>

          <div className="instrument-card p-5 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-mono text-emerald-600 dark:text-emerald-400 font-bold">
              <ShieldCheck size={14} />
              <span>ZERO-DB SECURITY</span>
            </div>
            <div className="text-lg font-bold font-mono" style={{ color: 'var(--text-primary)' }}>
              X-Agent-Token 인증
            </div>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              에이전트에 DB 접속 정보를 저장하지 않고 HTTPS/HTTP 단방향 푸시만 수행합니다.
            </p>
          </div>

          <div className="instrument-card p-5 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-mono text-emerald-600 dark:text-emerald-400 font-bold">
              <Terminal size={14} />
              <span>CROSS-PLATFORM</span>
            </div>
            <div className="text-lg font-bold font-mono" style={{ color: 'var(--text-primary)' }}>
              Linux · Windows
            </div>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              Ubuntu, Rocky/Oracle Linux 및 Windows Server를 모두 지원합니다.
            </p>
          </div>
        </section>

        {/* Step 1: Linux */}
        <section className="instrument-card p-6 sm:p-8 space-y-4">
          <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
            1. Linux 서버 원클릭 설치 (Ubuntu / CentOS / Oracle Linux)
          </h2>
          <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
            터미널에서 아래 설치 스크립트를 실행하면 아키텍처(amd64/arm64)에 맞는 Go 에이전트 바이너리를 내려받습니다.
          </p>
          <CopyCommandButton command={installCmd} />
          <pre className="p-4 rounded-lg bg-zinc-950 text-zinc-200 font-mono text-xs overflow-x-auto border border-zinc-800 leading-relaxed">
{`# 직접 실행 또는 systemd 등록 예시
./watchdog-agent \\
  -id "prod-api-seoul-01" \\
  -server "https://your-watchdog-server/api/metrics" \\
  -token "watchdog-secret-token" \\
  -interval 5`}
          </pre>
        </section>

        {/* Step 2: Windows */}
        <section className="instrument-card p-6 sm:p-8 space-y-4">
          <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
            2. Windows 서버 설정 및 실행
          </h2>
          <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
            Windows 환경에서는 실행 파일과 같은 폴더에 <code>config.json</code>을 두거나 PowerShell 인자로 옵션을 지정해 즉시 실행할 수 있습니다.
          </p>
          <pre className="p-4 rounded-lg bg-zinc-950 text-zinc-200 font-mono text-xs overflow-x-auto border border-zinc-800 leading-relaxed">
{`{
  "agent_id": "windows-db-server-01",
  "server_url": "http://localhost:9090/api/metrics",
  "auth_token": "watchdog-secret-token",
  "interval_seconds": 5
}`}
          </pre>
          <pre className="p-4 rounded-lg bg-zinc-950 text-zinc-200 font-mono text-xs overflow-x-auto border border-zinc-800 leading-relaxed">
{`.\\agent.exe -config config.json`}
          </pre>
        </section>

        {/* Step 3: Verification & CTA */}
        <section
          className="instrument-card p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
          style={{ backgroundColor: 'var(--bg-surface-elevated)' }}
        >
          <div className="space-y-1">
            <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
              에이전트 연결 후 5초 안에 대시보드에 자동 등록됩니다
            </h2>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
              지금 무료 계정을 만들고 서버 리소스와 API 가용성을 한 화면에서 확인하세요.
            </p>
          </div>
          <Link href="/register" className="btn-primary py-2.5 px-5 text-xs shrink-0">
            <span>무료로 시작하기</span>
            <ArrowRight size={14} />
          </Link>
        </section>
      </article>
    </PublicPageShell>
  );
}
