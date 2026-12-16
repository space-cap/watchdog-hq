'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { getPlanPolicy, PlanPolicyMap } from '@/lib/plan-policy';

export interface AlertChannel {
  id: number;
  channel_type: 'slack' | 'discord' | 'kakao' | 'sms' | string;
  destination: string;
  is_verified: boolean;
  created_at?: string;
}

export interface AlertLogItem {
  id: number;
  target_id: number;
  target_name: string;
  channel_type: string;
  destination: string;
  event_type: 'DOWN' | 'RECOVERED' | string;
  is_success: boolean;
  error_message: string;
  sent_at: string;
}

interface AlertSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'channels' | 'logs';
  planTier?: string;
  planPolicies?: PlanPolicyMap;
  isAdmin?: boolean;
}

export const AlertSettingsModal: React.FC<AlertSettingsModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'channels',
  planTier = 'Free',
  planPolicies,
  isAdmin = false,
}) => {
  const policy = getPlanPolicy(planTier, isAdmin, planPolicies);
  const [modalTab, setModalTab] = useState<'channels' | 'logs'>(initialTab);
  const [channels, setChannels] = useState<AlertChannel[]>([]);
  const [alertLogs, setAlertLogs] = useState<AlertLogItem[]>([]);
  const [channelType, setChannelType] = useState<'slack' | 'discord' | 'kakao'>('slack');
  const [destination, setDestination] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isLogsLoading, setIsLogsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [testingId, setTestingId] = useState<number | null>(null);

  const handleTestChannel = async (channel: AlertChannel) => {
    setTestingId(channel.id);
    try {
      const res = await fetch('/api/alerts/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel_type: channel.channel_type,
          destination: channel.destination,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || '테스트 발송 실패');
      }

      alert(`🎉 테스트 발송 성공!\n'${channel.destination}' 주소로 메시지가 정상 전달되었습니다.`);
    } catch (err) {
      alert(`⚠️ 테스트 발송 실패: ${(err as Error).message}`);
    } finally {
      setTestingId(null);
    }
  };

  const fetchChannels = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/alerts/channels');
      if (res.ok) {
        const data = await res.json();
        setChannels(data);
      }
    } catch (err) {
      console.error('Failed to fetch alert channels:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchAlertLogs = useCallback(async () => {
    setIsLogsLoading(true);
    try {
      const res = await fetch('/api/alerts/logs?limit=50');
      if (res.ok) {
        const data = await res.json();
        setAlertLogs(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Failed to fetch alert logs:', err);
    } finally {
      setIsLogsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      setModalTab(initialTab);
      fetchChannels();
      fetchAlertLogs();
    }
  }, [isOpen, initialTab, fetchChannels, fetchAlertLogs]);

  if (!isOpen) return null;

  const isChannelLimitReached = !isAdmin && channels.length >= policy.maxAlertChannels;
  const isKakaoLocked = channelType === 'kakao' && !policy.allowKakaoAlert;

  const handleAddChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!destination.trim()) {
      setError('수신 주소 또는 휴대폰 번호를 입력해 주세요.');
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await fetch('/api/alerts/channels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel_type: channelType,
          destination: destination.trim(),
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || '알림 수신처 등록 실패');
      }

      setDestination('');
      fetchChannels();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteChannel = async (id: number) => {
    if (!confirm('해당 알림 수신처를 삭제하시겠습니까?')) return;

    try {
      const res = await fetch(`/api/alerts/channels?id=${id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        fetchChannels();
      }
    } catch (err) {
      console.error('Failed to delete channel:', err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md transition-opacity">
      <div className="premium-glass-card w-full max-w-lg p-6 relative border border-cyan-500/30 shadow-2xl bg-white dark:bg-slate-900/90 text-slate-900 dark:text-slate-100 max-h-[90vh] flex flex-col">
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-xl">🔔</span>
            <h3 className="font-heading text-lg font-semibold text-slate-900 dark:text-slate-100">
              실시간 장애 알림 센터
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-lg transition-colors p-1"
          >
            ✕
          </button>
        </div>

        {/* Tab Bar */}
        <div className="flex items-center gap-2 pt-3 shrink-0">
          <button
            type="button"
            onClick={() => setModalTab('channels')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              modalTab === 'channels'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-white/5'
            }`}
          >
            수신 채널 ({channels.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setModalTab('logs');
              fetchAlertLogs();
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              modalTab === 'logs'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-white/5'
            }`}
          >
            알림 발송 이력 ({alertLogs.length})
          </button>
        </div>

        {/* Modal Scrollable Body */}
        {modalTab === 'channels' ? (
        <div className="overflow-y-auto py-4 space-y-6 flex-1">
          {/* Add Channel Form */}
          <form onSubmit={handleAddChannel} className="space-y-4 bg-slate-50 dark:bg-slate-900/60 p-4 rounded-xl border border-slate-200 dark:border-white/5">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-semibold text-cyan-600 dark:text-cyan-300 uppercase tracking-wider">
                + 신규 알림 수신처 추가
              </h4>
              <span className="text-[11px] font-mono font-semibold text-slate-600 dark:text-slate-300">
                {policy.planName} 한도: {channels.length} /{' '}
                {policy.maxAlertChannels >= 999999 ? '∞' : `${policy.maxAlertChannels}개`}
              </span>
            </div>

            {error && (
              <div className="p-2.5 rounded-lg bg-red-50 dark:bg-pink-950/60 border border-red-200 dark:border-pink-500/30 text-xs text-red-600 dark:text-pink-300 space-y-1">
                <div>⚠️ {error}</div>
                {(error.includes('플랜') || error.includes('업그레이드')) && (
                  <Link
                    href="/pricing"
                    onClick={onClose}
                    className="inline-block underline font-semibold text-cyan-700 dark:text-cyan-300"
                  >
                    요금제 비교 및 업그레이드 안내 →
                  </Link>
                )}
              </div>
            )}

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setChannelType('slack')}
                className={`py-2 px-3 rounded-lg text-xs font-medium border transition-colors flex items-center justify-center gap-1.5 ${
                  channelType === 'slack'
                    ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-500/10 text-cyan-700 dark:text-cyan-300'
                    : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5'
                }`}
              >
                Slack 웹훅
              </button>
              <button
                type="button"
                onClick={() => setChannelType('discord')}
                className={`py-2 px-3 rounded-lg text-xs font-medium border transition-colors flex items-center justify-center gap-1.5 ${
                  channelType === 'discord'
                    ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-500/10 text-cyan-700 dark:text-cyan-300'
                    : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5'
                }`}
              >
                Discord 웹훅
              </button>
              <button
                type="button"
                onClick={() => setChannelType('kakao')}
                className={`py-2 px-3 rounded-lg text-xs font-medium border transition-colors flex items-center justify-center gap-1 ${
                  channelType === 'kakao'
                    ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-500/10 text-cyan-700 dark:text-cyan-300'
                    : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5'
                }`}
              >
                <span>카카오 알림톡/SMS</span>
                {!policy.allowKakaoAlert && (
                  <span className="text-[9px] px-1 py-0.2 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300 font-bold">
                    Starter+
                  </span>
                )}
              </button>
            </div>

            {isKakaoLocked ? (
              <div className="p-3 rounded-lg border border-amber-300 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-950/30 text-xs text-amber-800 dark:text-amber-200 space-y-1.5">
                <p className="font-semibold">
                  🔒 카카오 알림톡/SMS는 {planPolicies ? `Starter(월 ${planPolicies.Starter.monthlyKakaoQuota}건) · Business(월 ${planPolicies.Business.monthlyKakaoQuota}건)` : '유료'} 플랜 전용 기능입니다.
                </p>
                <p className="text-[11px] opacity-90">
                  현재 {policy.planName} 플랜에서는 Slack 및 Discord 웹훅 알림을 이용하실 수 있습니다.
                </p>
                <Link
                  href="/pricing"
                  onClick={onClose}
                  className="inline-block underline font-bold text-emerald-700 dark:text-emerald-400"
                >
                  Starter / Business 업그레이드 안내 보기 →
                </Link>
              </div>
            ) : isChannelLimitReached ? (
              <div className="p-3 rounded-lg border border-amber-300 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-950/30 text-xs text-amber-800 dark:text-amber-200 space-y-1.5">
                <p className="font-semibold">
                  ⚠️ 현재 {policy.planName} 플랜의 최대 알림 수신처 등록 한도({policy.maxAlertChannels}개)에 도달했습니다.
                </p>
                <Link
                  href="/pricing"
                  onClick={onClose}
                  className="inline-block underline font-bold text-emerald-700 dark:text-emerald-400"
                >
                  상위 요금제로 수신처 한도 늘리기 →
                </Link>
              </div>
            ) : null}

            <div>
              <label className="block text-xs text-slate-700 dark:text-slate-300 mb-1">
                {channelType === 'slack' && 'Slack Incoming Webhook URL'}
                {channelType === 'discord' && 'Discord Webhook URL'}
                {channelType === 'kakao' &&
                  `수신 휴대폰 번호 (예: 01012345678${
                    policy.allowKakaoAlert && policy.monthlyKakaoQuota < 999999
                      ? ` · 월 ${policy.monthlyKakaoQuota}건 한도`
                      : ''
                  })`}
              </label>
              <input
                type={channelType === 'kakao' ? 'tel' : 'url'}
                required
                disabled={isKakaoLocked || isChannelLimitReached}
                placeholder={
                  channelType === 'slack'
                    ? 'https://hooks.slack.com/services/...'
                    : channelType === 'discord'
                    ? 'https://discord.com/api/webhooks/...'
                    : '01012345678'
                }
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-slate-900 dark:text-slate-100 text-xs font-mono focus:outline-none focus:border-cyan-500 disabled:opacity-50"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSubmitting || isKakaoLocked || isChannelLimitReached}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-950 bg-gradient-to-r from-cyan-400 to-blue-400 hover:from-cyan-300 hover:to-blue-300 transition-all shadow-md shadow-cyan-500/20 disabled:opacity-50"
              >
                {isSubmitting ? '추가 중...' : '알림 수신처 등록'}
              </button>
            </div>
          </form>

          {/* Channels List */}
          <div>
            <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-3">
              현재 활성화된 알림 수신처 목록 ({channels.length}개)
            </h4>

            {isLoading ? (
              <div className="text-xs text-slate-400 py-4 text-center animate-pulse">
                수신처 목록 불러오는 중...
              </div>
            ) : channels.length === 0 ? (
              <div className="text-xs text-slate-400 py-6 text-center border border-dashed border-slate-300 dark:border-white/10 rounded-xl">
                등록된 알림 수신처가 없습니다. 위 입력 폼에서 추가해 주세요.
              </div>
            ) : (
              <div className="space-y-2.5">
                {channels.map((ch) => (
                  <div
                    key={ch.id}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-white/5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold uppercase bg-cyan-500/10 text-cyan-600 dark:text-cyan-300 border border-cyan-500/20">
                          {ch.channel_type}
                        </span>
                        <span className="text-slate-400 text-[10px]">
                          {ch.is_verified ? '활성 (인증됨)' : '대기 중'}
                        </span>
                      </div>
                      <div className="font-mono text-slate-800 dark:text-slate-200 truncate">
                        {ch.destination}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={testingId === ch.id}
                        onClick={() => handleTestChannel(ch)}
                        className="px-2.5 py-1 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-700 dark:text-cyan-300 text-[11px] font-medium transition-colors disabled:opacity-50 flex items-center gap-1"
                      >
                        {testingId === ch.id ? (
                          <span>발송 중...</span>
                        ) : (
                          <>
                            <span>🧪</span> 테스트 발송
                          </>
                        )}
                      </button>
                      <button
                        onClick={() => handleDeleteChannel(ch.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition-colors"
                        title="수신처 삭제"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        ) : (
        <div className="overflow-y-auto py-4 space-y-3 flex-1">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              최근 알림 발송 기록 (최대 50건)
            </h4>
            <button
              type="button"
              onClick={fetchAlertLogs}
              disabled={isLogsLoading}
              className="text-[11px] font-medium text-cyan-600 dark:text-cyan-400 hover:underline disabled:opacity-50"
            >
              {isLogsLoading ? '조회 중...' : '새로고침'}
            </button>
          </div>

          {isLogsLoading && alertLogs.length === 0 ? (
            <div className="text-xs text-slate-400 py-8 text-center animate-pulse">
              알림 발송 이력을 불러오는 중...
            </div>
          ) : alertLogs.length === 0 ? (
            <div className="text-xs text-slate-400 py-8 text-center border border-dashed border-slate-300 dark:border-white/10 rounded-xl">
              아직 발송된 장애·복구 알림 이력이 없습니다.
            </div>
          ) : (
            <div className="space-y-2">
              {alertLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-white/5 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                          log.event_type === 'RECOVERED'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                            : 'bg-rose-500/15 text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {log.event_type === 'RECOVERED' ? '복구' : '장애'}
                      </span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {log.channel_type}
                      </span>
                      <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                        {log.target_name}
                      </span>
                    </div>
                    <span
                      className={`text-[10px] font-bold shrink-0 ${
                        log.is_success
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {log.is_success ? '성공' : '실패'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                    <span className="truncate">{log.destination}</span>
                    <span className="shrink-0">
                      {new Date(log.sent_at).toLocaleString('ko-KR', {
                        month: '2-digit',
                        day: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                        hour12: false,
                      })}
                    </span>
                  </div>
                  {!log.is_success && log.error_message && (
                    <div className="text-[11px] text-rose-600 dark:text-rose-400 font-mono break-all">
                      원인: {log.error_message}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
        )}

        {/* Modal Footer */}
        <div className="pt-3 border-t border-slate-200 dark:border-white/10 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
};
