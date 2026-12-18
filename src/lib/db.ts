import { Pool } from 'pg';
import { createClient, Client as LibSqlClient } from '@libsql/client';

// Determine Database Mode: 'sqlite' (default for dev) or 'postgres'
export const DB_TYPE = (process.env.DATABASE_TYPE || (process.env.NODE_ENV === 'production' ? 'postgres' : 'sqlite')).toLowerCase();

// PostgreSQL Connection Pool (Used in production or when DATABASE_TYPE=postgres)
const connectionString = process.env.DATABASE_URL?.trim() || '';
const isSslDisabled = connectionString.includes('sslmode=disable');

if (DB_TYPE === 'postgres' && !connectionString && process.env.NEXT_PHASE !== 'phase-production-build') {
  console.error('[DB] DATABASE_URL environment variable is not configured.');
}

export const pool = new Pool(
  connectionString
    ? {
        connectionString,
        ssl: isSslDisabled ? false : { rejectUnauthorized: false },
        max: 10,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 5000,
      }
    : {
        // DATABASE_URL 미설정 시 외부 구형 DB로 폴백하지 않도록 안전한 기본 풀 설정
        host: '127.0.0.1',
        port: 5432,
        database: 'watchdogdb',
        max: 1,
        connectionTimeoutMillis: 2000,
      }
);

// SQLite Client (Used in development to prevent Cloud PG rate limits)
let sqliteClient: LibSqlClient | null = null;
let isSqliteInitialized = false;

if (DB_TYPE === 'sqlite') {
  sqliteClient = createClient({
    url: 'file:watchdog.db',
  });
}

/**
 * Initializes local SQLite tables automatically if they do not exist.
 */
async function initSqliteTables() {
  if (!sqliteClient || isSqliteInitialized) return;

  try {
    await sqliteClient.batch([
      `CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE NOT NULL,
        password TEXT,
        password_hash TEXT,
        name TEXT,
        role TEXT DEFAULT 'user',
        auth_provider TEXT DEFAULT 'credentials',
        plan_tier TEXT DEFAULT 'Free',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );`,
      `CREATE TABLE IF NOT EXISTS subscriptions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        plan_tier TEXT DEFAULT 'Free',
        status TEXT DEFAULT 'active',
        expires_at DATETIME,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );`,
      `CREATE TABLE IF NOT EXISTS health_targets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        name TEXT NOT NULL,
        url TEXT NOT NULL,
        interval_seconds INTEGER DEFAULT 60,
        timeout_seconds INTEGER DEFAULT 5,
        fail_threshold INTEGER DEFAULT 2,
        consecutive_failures INTEGER DEFAULT 0,
        is_down_alerted INTEGER DEFAULT 0,
        is_active INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );`,
      `CREATE TABLE IF NOT EXISTS health_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        target_id INTEGER NOT NULL,
        status_code INTEGER,
        latency_ms INTEGER DEFAULT 0,
        is_success INTEGER DEFAULT 1,
        error_message TEXT DEFAULT '',
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
      );`,
      `CREATE TABLE IF NOT EXISTS alert_channels (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        channel_type TEXT NOT NULL,
        webhook_url TEXT NOT NULL,
        is_active INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );`,
      `CREATE TABLE IF NOT EXISTS health_hourly_stats (
        target_id INTEGER NOT NULL,
        bucket_hour TEXT NOT NULL,
        total_checks INTEGER NOT NULL DEFAULT 0,
        success_checks INTEGER NOT NULL DEFAULT 0,
        sum_latency_ms INTEGER NOT NULL DEFAULT 0,
        max_latency_ms INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (target_id, bucket_hour)
      );`,
      `CREATE TABLE IF NOT EXISTS alert_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        target_id INTEGER,
        user_id TEXT,
        channel_type TEXT NOT NULL,
        destination TEXT NOT NULL,
        event_type TEXT NOT NULL,
        is_success INTEGER DEFAULT 0,
        error_message TEXT DEFAULT '',
        sent_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );`,
      `CREATE TABLE IF NOT EXISTS plan_policies (
        plan_key TEXT PRIMARY KEY,
        display_name TEXT NOT NULL,
        max_targets INTEGER NOT NULL,
        min_interval_seconds INTEGER NOT NULL,
        max_alert_channels INTEGER NOT NULL,
        allow_kakao_alert INTEGER DEFAULT 0,
        monthly_kakao_quota INTEGER DEFAULT 0,
        monthly_price_krw INTEGER NOT NULL DEFAULT 0,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );`,
      `CREATE TABLE IF NOT EXISTS payment_orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_id TEXT UNIQUE NOT NULL,
        user_id INTEGER NOT NULL,
        plan_key TEXT NOT NULL,
        duration_months INTEGER NOT NULL DEFAULT 1,
        amount INTEGER NOT NULL,
        order_name TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'READY',
        payment_key TEXT,
        method TEXT,
        receipt_url TEXT,
        fail_reason TEXT DEFAULT '',
        raw_response TEXT,
        approved_at DATETIME,
        canceled_at DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );`,
      `CREATE TABLE IF NOT EXISTS password_reset_tokens (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        token_hash TEXT NOT NULL UNIQUE,
        expires_at DATETIME NOT NULL,
        used_at DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );`,
      `CREATE TABLE IF NOT EXISTS auth_rate_limits (
        rate_key TEXT PRIMARY KEY,
        attempt_count INTEGER NOT NULL DEFAULT 1,
        window_start DATETIME DEFAULT CURRENT_TIMESTAMP
      );`,
      `INSERT OR IGNORE INTO plan_policies (plan_key, display_name, max_targets, min_interval_seconds, max_alert_channels, allow_kakao_alert, monthly_kakao_quota, monthly_price_krw) VALUES ('Free', 'Free', 2, 300, 2, 0, 0, 0);`,
      `INSERT OR IGNORE INTO plan_policies (plan_key, display_name, max_targets, min_interval_seconds, max_alert_channels, allow_kakao_alert, monthly_kakao_quota, monthly_price_krw) VALUES ('Starter', 'Starter Team', 10, 60, 10, 1, 50, 6900);`,
      `INSERT OR IGNORE INTO plan_policies (plan_key, display_name, max_targets, min_interval_seconds, max_alert_channels, allow_kakao_alert, monthly_kakao_quota, monthly_price_krw) VALUES ('Business', 'Business', 50, 30, 30, 1, 300, 27000);`,
      `CREATE TABLE IF NOT EXISTS admin_audit_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        admin_user_id TEXT,
        admin_email TEXT NOT NULL,
        action TEXT NOT NULL,
        target_type TEXT NOT NULL,
        target_id TEXT,
        detail TEXT,
        ip_address TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );`,
    ]);

    isSqliteInitialized = true;
    console.log('✅ Local SQLite database (watchdog.db) initialized successfully.');

    // Migration helpers for existing watchdog.db files
    try {
      await sqliteClient.execute('ALTER TABLE users ADD COLUMN password_hash TEXT;');
    } catch {
      // Column already exists
    }
    try {
      await sqliteClient.execute("ALTER TABLE users ADD COLUMN role TEXT DEFAULT 'user';");
    } catch {
      // Column already exists
    }
    try {
      await sqliteClient.execute("ALTER TABLE users ADD COLUMN auth_provider TEXT DEFAULT 'credentials';");
    } catch {
      // Column already exists
    }
    try {
      await sqliteClient.execute('ALTER TABLE health_targets ADD COLUMN fail_threshold INTEGER DEFAULT 2;');
    } catch {
      // Column already exists
    }
    try {
      await sqliteClient.execute('ALTER TABLE health_targets ADD COLUMN consecutive_failures INTEGER DEFAULT 0;');
    } catch {
      // Column already exists
    }
    try {
      await sqliteClient.execute('ALTER TABLE health_targets ADD COLUMN is_down_alerted INTEGER DEFAULT 0;');
    } catch {
      // Column already exists
    }
    try {
      await sqliteClient.execute('ALTER TABLE subscriptions ADD COLUMN expires_at DATETIME;');
    } catch {
      // Column already exists
    }
    try {
      await sqliteClient.execute('ALTER TABLE subscriptions ADD COLUMN updated_at DATETIME;');
    } catch {
      // Column already exists
    }
    try {
      await sqliteClient.execute('ALTER TABLE plan_policies ADD COLUMN monthly_price_krw INTEGER NOT NULL DEFAULT 0;');
      await sqliteClient.execute("UPDATE plan_policies SET monthly_price_krw = 6900 WHERE plan_key = 'Starter' AND monthly_price_krw = 0;");
      await sqliteClient.execute("UPDATE plan_policies SET monthly_price_krw = 27000 WHERE plan_key = 'Business' AND monthly_price_krw = 0;");
    } catch {
      // Column already exists
    }
  } catch (error) {
    console.error('❌ Failed to initialize SQLite tables:', error);
  }
}

// In-memory fallback storage
export interface MemoryTarget {
  id: number;
  name: string;
  url: string;
  interval_seconds: number;
  timeout_seconds: number;
  fail_threshold: number;
  consecutive_failures: number;
  is_down_alerted: boolean;
  is_active: boolean;
  created_at: Date;
}

export interface MemoryLog {
  id: number;
  target_id: number;
  status_code: number;
  latency_ms: number;
  is_success: boolean;
  error_message: string;
  timestamp: Date;
}

class MemoryStore {
  targets: MemoryTarget[] = [];
  logs: MemoryLog[] = [];
  private nextTargetId = 1;
  private nextLogId = 1;

  getTargets(): MemoryTarget[] {
    return this.targets.filter((t) => t.is_active);
  }

  addTarget(
    name: string,
    url: string,
    interval_seconds: number,
    timeout_seconds: number,
    fail_threshold = 2
  ): MemoryTarget {
    const newTarget: MemoryTarget = {
      id: this.nextTargetId++,
      name,
      url,
      interval_seconds: interval_seconds || 60,
      timeout_seconds: timeout_seconds || 5,
      fail_threshold: Math.min(5, Math.max(1, fail_threshold || 2)),
      consecutive_failures: 0,
      is_down_alerted: false,
      is_active: true,
      created_at: new Date(),
    };
    this.targets.push(newTarget);
    return newTarget;
  }

  deleteTarget(id: number): boolean {
    const index = this.targets.findIndex((t) => t.id === id);
    if (index !== -1) {
      this.targets[index].is_active = false;
      return true;
    }
    return false;
  }

  updateTarget(
    id: number,
    name: string,
    url: string,
    interval_seconds: number,
    timeout_seconds: number,
    fail_threshold?: number
  ): boolean {
    const target = this.targets.find((t) => t.id === id && t.is_active);
    if (!target) return false;
    target.name = name;
    target.url = url;
    target.interval_seconds = interval_seconds;
    target.timeout_seconds = timeout_seconds;
    if (fail_threshold !== undefined) {
      target.fail_threshold = Math.min(5, Math.max(1, fail_threshold));
    }
    return true;
  }

  addLogs(reports: Array<{ target_id: number; status_code: number; latency_ms: number; is_success: boolean; error_message: string; timestamp?: string }>) {
    reports.forEach((r) => {
      this.logs.push({
        id: this.nextLogId++,
        target_id: r.target_id,
        status_code: r.status_code,
        latency_ms: r.latency_ms,
        is_success: r.is_success,
        error_message: r.error_message || '',
        timestamp: r.timestamp ? new Date(r.timestamp) : new Date(),
      });
    });
  }

  getStatusList(isAdmin: boolean = true) {
    return this.targets.filter((t) => t.is_active).map((target) => {
      const targetLogs = this.logs
        .filter((l) => l.target_id === target.id)
        .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

      const latestLog = targetLogs[0];
      const history = targetLogs.slice(0, 10).map((l) => (l.is_success ? 1 : 0)).reverse();

      let status = 'PENDING';
      if (latestLog) {
        status = latestLog.is_success ? 'ONLINE' : 'OFFLINE';
      }

      return {
        id: target.id,
        name: target.name,
        url: isAdmin ? target.url : 'Hidden (Admin Only)',
        interval_seconds: target.interval_seconds,
        timeout_seconds: target.timeout_seconds,
        fail_threshold: target.fail_threshold,
        status,
        last_check: latestLog ? latestLog.timestamp.toISOString() : null,
        last_latency_ms: latestLog ? latestLog.latency_ms : 0,
        last_status_code: latestLog ? latestLog.status_code : 0,
        error_message: latestLog ? latestLog.error_message : '',
        history,
      };
    });
  }
}

export const memoryStore = new MemoryStore();

/**
 * Universal Database Query Helper (Dual Engine: SQLite for Dev, PostgreSQL for Prod)
 */
export async function queryDB<T>(text: string, params: any[] = []): Promise<T[]> {
  // 1. SQLite Driver Mode
  if (DB_TYPE === 'sqlite' && sqliteClient) {
    try {
      await initSqliteTables();

      // Convert PG style placeholders ($1, $2) to SQLite style (?)
      const sqliteSql = text.replace(/\$\d+/g, '?');

      // Convert boolean params (true/false) to SQLite integers (1/0)
      const formattedParams = params.map((p) => {
        if (typeof p === 'boolean') return p ? 1 : 0;
        if (p instanceof Date) return p.toISOString();
        return p;
      });

      const res = await sqliteClient.execute({
        sql: sqliteSql,
        args: formattedParams,
      });

      // Map rows to plain objects
      const rows = res.rows.map((row) => {
        const obj: any = {};
        for (const col of res.columns) {
          let val = (row as any)[col];
          // Convert SQLite integer boolean representation to JS boolean for consistency
          if (
            col === 'is_active' ||
            col === 'is_success' ||
            col === 'is_down_alerted' ||
            col === 'is_verified' ||
            col === 'allow_kakao_alert'
          ) {
            val = val === 1 || val === true;
          }
          obj[col] = val;
        }
        return obj;
      });

      // If INSERT query and RETURNING was requested but rows is empty, return lastInsertRowid
      if (rows.length === 0 && res.lastInsertRowid !== undefined && res.lastInsertRowid !== null) {
        return [{ id: Number(res.lastInsertRowid) }] as T[];
      }

      return rows as T[];
    } catch (err) {
      console.error('SQLite query error:', err);
      return [] as T[];
    }
  }

  // 2. PostgreSQL Driver Mode (Production)
  if (!connectionString) {
    console.error('PostgreSQL query error: DATABASE_URL is not configured.');
    return [] as T[];
  }
  try {
    const res = await pool.query(text, params);
    return res.rows;
  } catch (err) {
    console.error('PostgreSQL query error:', err);
    return [] as T[];
  }
}
