import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { queryDB } from '@/lib/db';
import { checkAuthRateLimit, extractClientIp } from '@/lib/rate-limit';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: NextRequest) {
  try {
    const clientIp = extractClientIp(request);
    const rate = await checkAuthRateLimit('register', clientIp, 5, 15 * 60);
    if (!rate.allowed) {
      const waitMin = Math.max(1, Math.ceil(rate.retryAfterSec / 60));
      return NextResponse.json(
        {
          error: 'Too Many Requests',
          message: `회원가입 요청이 너무 많습니다. 약 ${waitMin}분 후에 다시 시도해 주세요.`,
        },
        {
          status: 429,
          headers: { 'Retry-After': String(rate.retryAfterSec) },
        }
      );
    }

    const body = await request.json();
    const { name, email, password, agreedToTerms, website } = body;

    // Honeypot bot trap
    if (typeof website === 'string' && website.trim().length > 0) {
      return NextResponse.json(
        { error: 'Bad Request', message: '비정상적인 회원가입 요청이 감지되었습니다.' },
        { status: 400 }
      );
    }

    if (!agreedToTerms) {
      return NextResponse.json(
        { error: 'Bad Request', message: '이용약관 및 개인정보처리방침에 동의해 주세요.' },
        { status: 400 }
      );
    }

    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
      return NextResponse.json(
        { error: 'Bad Request', message: '이메일과 비밀번호를 모두 입력해 주세요.' },
        { status: 400 }
      );
    }

    const normalizedEmail = email.toLowerCase().trim();
    if (!EMAIL_REGEX.test(normalizedEmail) || normalizedEmail.length > 120) {
      return NextResponse.json(
        { error: 'Bad Request', message: '올바른 이메일 주소 형식을 입력해 주세요.' },
        { status: 400 }
      );
    }

    if (password.length < 6 || password.length > 100) {
      return NextResponse.json(
        { error: 'Bad Request', message: '비밀번호는 6자리 이상 100자리 이하이어야 합니다.' },
        { status: 400 }
      );
    }

    const cleanName =
      typeof name === 'string' && name.trim()
        ? name.trim().slice(0, 50)
        : normalizedEmail.split('@')[0].slice(0, 50);

    // Check if user already exists
    const existingUsers = await queryDB<any>('SELECT id FROM users WHERE email = $1', [
      normalizedEmail,
    ]);

    if (existingUsers && existingUsers.length > 0) {
      return NextResponse.json(
        { error: 'Conflict', message: '이미 가입된 이메일 주소입니다.' },
        { status: 409 }
      );
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert user into DB
    const newUsers = await queryDB<any>(
      'INSERT INTO users (email, name, password_hash, auth_provider) VALUES ($1, $2, $3, $4) RETURNING id, email, name',
      [normalizedEmail, cleanName, hashedPassword, 'credentials']
    );

    if (newUsers && newUsers[0]) {
      const userId = newUsers[0].id;
      // Create default Free subscription
      await queryDB(
        'INSERT INTO subscriptions (user_id, plan_tier, status) VALUES ($1, $2, $3)',
        [userId, 'Free', 'active']
      );

      return NextResponse.json(
        {
          status: 'success',
          user: {
            id: userId,
            email: newUsers[0].email || normalizedEmail,
            name: newUsers[0].name || cleanName,
          },
        },
        { status: 201 }
      );
    }

    throw new Error('데이터베이스 회원가입 처리에 실패했습니다.');
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal Server Error', message: (error as Error).message },
      { status: 500 }
    );
  }
}
