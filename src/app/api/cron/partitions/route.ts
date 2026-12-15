import { NextRequest, NextResponse } from 'next/server';
import { syncHealthLogPartitions } from '@/lib/partitions';

const AUTH_TOKEN = process.env.AUTH_TOKEN || 'watchdog-secret-token';
const CRON_SECRET = process.env.CRON_SECRET || '';

function isAuthorizedCron(request: NextRequest): boolean {
  const authHeader = request.headers.get('authorization') || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';

  if (CRON_SECRET && bearer === CRON_SECRET) return true;
  if (bearer === AUTH_TOKEN) return true;
  if (request.headers.get('x-checker-token') === AUTH_TOKEN) return true;
  if (request.nextUrl.searchParams.get('token') === AUTH_TOKEN) return true;

  return false;
}

export async function GET(request: NextRequest) {
  if (!isAuthorizedCron(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const result = await syncHealthLogPartitions(6, 3);
    return NextResponse.json({
      status: 'ok',
      ...result,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal Server Error', message: (error as Error).message },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  return GET(request);
}
