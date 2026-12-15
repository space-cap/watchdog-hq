import React from 'react';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import {
  OPS_COOKIE_NAME,
  isValidPortalKey,
  verifyBaseOpsAdmin,
  verifyOpsSessionToken,
} from '@/lib/ops-auth';
import { OpsConsoleClient } from '@/components/ops/OpsConsoleClient';

export const dynamic = 'force-dynamic';

export default async function OpsPortalPage({
  params,
}: {
  params: Promise<{ portalKey: string }>;
}) {
  const { portalKey } = await params;

  if (!isValidPortalKey(portalKey)) {
    notFound();
  }

  const base = await verifyBaseOpsAdmin();
  if (!base.ok || !base.userId || !base.email) {
    notFound();
  }

  const cookieStore = await cookies();
  const opsToken = cookieStore.get(OPS_COOKIE_NAME)?.value;
  const initialUnlocked = verifyOpsSessionToken(opsToken, base.userId, base.email);

  return (
    <OpsConsoleClient
      portalKey={portalKey}
      adminEmail={base.email}
      adminName={base.name || base.email}
      initialUnlocked={initialUnlocked}
    />
  );
}
