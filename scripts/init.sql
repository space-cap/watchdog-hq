-- ============================================================
-- watchdog-hq PostgreSQL Schema Initialization Script
-- ============================================================

-- 1. Users Table
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(100),
    password_hash VARCHAR(255),
    role VARCHAR(20) NOT NULL DEFAULT 'user',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(20) NOT NULL DEFAULT 'user';

-- 2. Subscriptions Table
CREATE TABLE IF NOT EXISTS subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    stripe_customer_id VARCHAR(255),
    plan_tier VARCHAR(50) DEFAULT 'Free' NOT NULL,
    status VARCHAR(50) DEFAULT 'active' NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 3. Health Targets Table
CREATE TABLE IF NOT EXISTS health_targets (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    url TEXT NOT NULL,
    interval_seconds INTEGER DEFAULT 60 NOT NULL,
    timeout_seconds INTEGER DEFAULT 5 NOT NULL,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_health_targets_user_id ON health_targets(user_id);

-- 4. Alert Channels Table
CREATE TABLE IF NOT EXISTS alert_channels (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    channel_type VARCHAR(20) NOT NULL,
    destination TEXT NOT NULL,
    is_verified BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_alert_channels_user_id ON alert_channels(user_id);

-- 5. Health Logs Table (Partitioning by Range Timestamp)
CREATE TABLE IF NOT EXISTS health_logs (
    id BIGSERIAL,
    target_id BIGINT NOT NULL REFERENCES health_targets(id) ON DELETE CASCADE,
    status_code INTEGER,
    latency_ms INTEGER DEFAULT 0 NOT NULL,
    is_success BOOLEAN NOT NULL,
    error_message TEXT,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    PRIMARY KEY (id, timestamp)
) PARTITION BY RANGE (timestamp);

-- Composite Index for fast dashboard history queries
CREATE INDEX IF NOT EXISTS idx_health_logs_target_time ON health_logs(target_id, timestamp DESC);

-- 6. Hourly Aggregated Health Stats Table (Long-term downsampled analytics)
CREATE TABLE IF NOT EXISTS health_hourly_stats (
    target_id BIGINT NOT NULL REFERENCES health_targets(id) ON DELETE CASCADE,
    bucket_hour TIMESTAMP WITH TIME ZONE NOT NULL,
    total_checks INTEGER NOT NULL DEFAULT 0,
    success_checks INTEGER NOT NULL DEFAULT 0,
    sum_latency_ms BIGINT NOT NULL DEFAULT 0,
    max_latency_ms INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (target_id, bucket_hour)
);

CREATE INDEX IF NOT EXISTS idx_health_hourly_stats_bucket ON health_hourly_stats(bucket_hour DESC);

-- 7. Admin Audit Logs Table (Immutable operator action trail)
CREATE TABLE IF NOT EXISTS admin_audit_logs (
    id BIGSERIAL PRIMARY KEY,
    admin_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    admin_email VARCHAR(255) NOT NULL,
    action VARCHAR(100) NOT NULL,
    target_type VARCHAR(50) NOT NULL,
    target_id VARCHAR(100),
    detail JSONB,
    ip_address VARCHAR(64),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created ON admin_audit_logs(created_at DESC);

-- 8. Plan Policies Table
CREATE TABLE IF NOT EXISTS plan_policies (
    plan_key VARCHAR(30) PRIMARY KEY,
    display_name VARCHAR(64) NOT NULL,
    max_targets INTEGER NOT NULL,
    min_interval_seconds INTEGER NOT NULL,
    max_alert_channels INTEGER NOT NULL,
    allow_kakao_alert BOOLEAN DEFAULT FALSE NOT NULL,
    monthly_kakao_quota INTEGER DEFAULT 0 NOT NULL,
    monthly_price_krw INTEGER DEFAULT 0 NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

INSERT INTO plan_policies (plan_key, display_name, max_targets, min_interval_seconds, max_alert_channels, allow_kakao_alert, monthly_kakao_quota, monthly_price_krw)
VALUES
  ('Free', 'Free', 2, 300, 2, FALSE, 0, 0),
  ('Starter', 'Starter Team', 10, 60, 10, TRUE, 50, 6900),
  ('Business', 'Business', 50, 30, 30, TRUE, 300, 27000)
ON CONFLICT (plan_key) DO NOTHING;

-- 9. Payment Orders Table (Toss Payments 기간제 단건 결제 이력)
CREATE TABLE IF NOT EXISTS payment_orders (
    id BIGSERIAL PRIMARY KEY,
    order_id VARCHAR(64) UNIQUE NOT NULL,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    plan_key VARCHAR(30) NOT NULL,
    duration_months INTEGER NOT NULL DEFAULT 1,
    amount INTEGER NOT NULL,
    order_name VARCHAR(120) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'READY',
    payment_key VARCHAR(200),
    method VARCHAR(50),
    receipt_url TEXT,
    fail_reason TEXT DEFAULT '',
    raw_response JSONB,
    approved_at TIMESTAMP WITH TIME ZONE,
    canceled_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_payment_orders_user_created ON payment_orders(user_id, created_at DESC);
