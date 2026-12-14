import { ImageResponse } from 'next/og';

export const alt = 'watchdog — 장애를 고객보다 3초 먼저 감지합니다';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
          background: 'linear-gradient(135deg, #09090b 0%, #0f172a 55%, #09090b 100%)',
          color: '#f8fafc',
          fontFamily: 'sans-serif',
        }}
      >
        {/* Top bar: Brand + Live Pill */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '12px',
                background: '#1e293b',
                border: '1px solid rgba(255,255,255,0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <svg width="28" height="28" viewBox="0 0 32 32" fill="none">
                <path
                  d="M6.8 12.5L11.2 22.5L16 11.8L20.8 22.5L25.2 12.5"
                  stroke="#34d399"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="25" cy="8.5" r="2.6" fill="#10b981" />
              </svg>
            </div>
            <span style={{ fontSize: '34px', fontWeight: 800, letterSpacing: '-0.03em' }}>
              watchdog
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '8px 18px',
              borderRadius: '999px',
              border: '1px solid rgba(16,185,129,0.4)',
              background: 'rgba(16,185,129,0.1)',
              color: '#34d399',
              fontSize: '18px',
              fontWeight: 700,
            }}
          >
            <span>ICN · NRT · FRA PROBE ACTIVE</span>
          </div>
        </div>

        {/* Center Headline */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              fontSize: '64px',
              fontWeight: 800,
              lineHeight: 1.15,
              letterSpacing: '-0.03em',
            }}
          >
            <span>장애를 고객보다&nbsp;</span>
            <span style={{ color: '#34d399' }}>3초 먼저</span>
            <span>&nbsp;감지합니다.</span>
          </div>
          <div style={{ display: 'flex', fontSize: '26px', color: '#cbd5e1', lineHeight: 1.45 }}>
            초경량 Go 분산 노드로 API·서버 가용성을 감시하고 카카오 알림톡·슬랙으로 즉시 경보합니다.
          </div>
        </div>

        {/* Bottom Stats */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '48px',
            borderTop: '1px solid rgba(255,255,255,0.12)',
            paddingTop: '28px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ fontSize: '28px', fontWeight: 800, color: '#34d399' }}>&lt; 3.0s</span>
            <span style={{ fontSize: '16px', color: '#94a3b8' }}>카카오 알림톡 전파</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ fontSize: '28px', fontWeight: 800 }}>8.2 MB</span>
            <span style={{ fontSize: '16px', color: '#94a3b8' }}>Go 정적 싱글 바이너리</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ fontSize: '28px', fontWeight: 800 }}>Zero-DB</span>
            <span style={{ fontSize: '16px', color: '#94a3b8' }}>토큰 기반 보안 격리</span>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
