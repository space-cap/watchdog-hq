'use client';

import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface CopyCommandButtonProps {
  command: string;
}

/**
 * Interactive CLI command copy box for the SSR LandingHero.
 */
export function CopyCommandButton({ command }: CopyCommandButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(command);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      onClick={handleCopy}
      className="group flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border font-mono text-xs cursor-pointer transition-all hover:border-zinc-400 dark:hover:border-zinc-500 shadow-sm"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-subtle)',
      }}
      title="클릭하여 설치 명령어 복사"
    >
      <div className="flex items-center gap-2 truncate">
        <span className="text-emerald-600 dark:text-emerald-400 font-bold">$</span>
        <span className="truncate text-zinc-800 dark:text-zinc-200 font-semibold">{command}</span>
      </div>
      <button
        type="button"
        className="shrink-0 p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors text-zinc-600 dark:text-zinc-400"
        aria-label="명령어 복사"
      >
        {copied ? <Check size={14} className="text-emerald-600 dark:text-emerald-400" /> : <Copy size={14} />}
      </button>
    </div>
  );
}
