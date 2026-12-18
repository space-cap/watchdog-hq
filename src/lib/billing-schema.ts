import { DB_TYPE, pool } from '@/lib/db';

let pgBillingSchemaPromise: Promise<void> | null = null;

/**
 * PostgreSQL 환경에서 결제 주문 테이블(payment_orders) 및 요금제 가격 컬럼(monthly_price_krw)이
 * 존재하는지 1회 멱등하게 보장합니다. (SQLite는 db.ts initSqliteTables에서 자동 생성됨)
 */
export async function ensureBillingSchema(): Promise<void> {
  if (DB_TYPE !== 'postgres') return;
  if (pgBillingSchemaPromise) return pgBillingSchemaPromise;

  pgBillingSchemaPromise = (async () => {
    try {
      await pool.query(`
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
      `);

      await pool.query(
        'ALTER TABLE plan_policies ADD COLUMN IF NOT EXISTS monthly_price_krw INTEGER DEFAULT 0 NOT NULL;'
      );

      await pool.query(`
        INSERT INTO plan_policies (
          plan_key, display_name, max_targets, min_interval_seconds,
          max_alert_channels, allow_kakao_alert, monthly_kakao_quota, monthly_price_krw
        ) VALUES
          ('Free', 'Free', 2, 300, 2, FALSE, 0, 0),
          ('Starter', 'Starter Team', 10, 60, 10, TRUE, 50, 6900),
          ('Business', 'Business', 50, 30, 30, TRUE, 300, 27000)
        ON CONFLICT (plan_key) DO NOTHING;
      `);

      await pool.query(
        "UPDATE plan_policies SET monthly_price_krw = 6900 WHERE plan_key = 'Starter' AND monthly_price_krw = 0;"
      );
      await pool.query(
        "UPDATE plan_policies SET monthly_price_krw = 27000 WHERE plan_key = 'Business' AND monthly_price_krw = 0;"
      );

      await pool.query(`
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
      `);

      await pool.query(
        'CREATE INDEX IF NOT EXISTS idx_payment_orders_user_created ON payment_orders(user_id, created_at DESC);'
      );
    } catch (err) {
      pgBillingSchemaPromise = null;
      throw err;
    }
  })();

  return pgBillingSchemaPromise;
}
