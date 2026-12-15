import { NextRequest, NextResponse } from 'next/server';
import { DB_TYPE, pool, queryDB } from '@/lib/db';
import { recordAdminAuditLog, requireOpsAdmin } from '@/lib/ops-auth';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireOpsAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 });
  }

  const { id } = await context.params;
  const targetId = Number(id);
  if (!Number.isFinite(targetId)) {
    return NextResponse.json({ error: 'Bad Request' }, { status: 400 });
  }

  try {
    const body = await request.json();
    if (typeof body?.is_active !== 'boolean') {
      return NextResponse.json({ error: 'Bad Request' }, { status: 400 });
    }

    if (DB_TYPE === 'postgres') {
      const updated = await pool.query<{ name: string; url: string; is_active: boolean }>(
        `UPDATE health_targets
         SET is_active = $1
         WHERE id = $2
         RETURNING name, url, is_active`,
        [body.is_active, targetId]
      );
      if (updated.rowCount === 0) {
        return NextResponse.json({ error: 'Not Found' }, { status: 404 });
      }

      await recordAdminAuditLog({
        adminUserId: admin.userId,
        adminEmail: admin.email,
        action: body.is_active ? 'ENABLE_TARGET' : 'DISABLE_TARGET',
        targetType: 'health_target',
        targetId,
        detail: updated.rows[0],
        ipAddress: admin.ipAddress,
      });

      return NextResponse.json({ status: 'updated', id: targetId, is_active: body.is_active });
    }

    await queryDB('UPDATE health_targets SET is_active = $1 WHERE id = $2', [
      body.is_active,
      targetId,
    ]);
    return NextResponse.json({ status: 'updated', id: targetId, is_active: body.is_active });
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal Server Error', message: (error as Error).message },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireOpsAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 });
  }

  const { id } = await context.params;
  const targetId = Number(id);
  if (!Number.isFinite(targetId)) {
    return NextResponse.json({ error: 'Bad Request' }, { status: 400 });
  }

  try {
    if (DB_TYPE === 'postgres') {
      const deleted = await pool.query<{ name: string; url: string }>(
        'DELETE FROM health_targets WHERE id = $1 RETURNING name, url',
        [targetId]
      );
      if (deleted.rowCount === 0) {
        return NextResponse.json({ error: 'Not Found' }, { status: 404 });
      }

      await recordAdminAuditLog({
        adminUserId: admin.userId,
        adminEmail: admin.email,
        action: 'DELETE_TARGET',
        targetType: 'health_target',
        targetId,
        detail: deleted.rows[0],
        ipAddress: admin.ipAddress,
      });

      return NextResponse.json({ status: 'deleted', id: targetId });
    }

    await queryDB('DELETE FROM health_targets WHERE id = $1', [targetId]);
    return NextResponse.json({ status: 'deleted', id: targetId });
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal Server Error', message: (error as Error).message },
      { status: 500 }
    );
  }
}
