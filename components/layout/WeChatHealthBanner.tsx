'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useOrganization } from '@/lib/OrganizationContext';
import { intakeWarning, maincellOrg } from '@/lib/weChatIntake';
import { getScopedHeaders } from '@/services/apiHelpers';
import { BASE_URL } from '@/services/config';

const messages = {
  offline: 'WeChat is offline. Open WeChat on the Original PC and make sure you are logged in.',
  interrupted: 'WeChat intake interrupted. Check WeChat on the Original PC.',
  listener: 'WeChat is connected but not listening. Ask an admin to restore the listener.',
  groups: 'No WeChat groups are monitored. Ask an admin to check the group settings.',
  unknown: 'Cannot verify WeChat status. Check the Original PC and its network connection.',
};

export function WeChatHealthBanner() {
  const { selectedOrganizationId } = useOrganization();
  return selectedOrganizationId === maincellOrg ? <OriginalIntakeAlert /> : null;
}

function OriginalIntakeAlert() {
  const [warning, setWarning] = useState<ReturnType<typeof intakeWarning>>(null);
  useEffect(() => {
    let stopped = false;
    let active: AbortController | undefined;
    let timer: ReturnType<typeof setTimeout>;
    async function refresh() {
      if (stopped || active || document.hidden) return;
      clearTimeout(timer);
      const controller = new AbortController();
      active = controller;
      const timeout = setTimeout(() => controller.abort(), 12000);
      try {
        const headers = getScopedHeaders();
        if (headers['X-Organization-Id'] !== String(maincellOrg)) return;
        const response = await fetch(BASE_URL + '/wechat/connections', {
          headers, signal: controller.signal, cache: 'no-store',
        });
        if (!response.ok) throw new Error('WeChat status unavailable');
        const result = await response.json();
        if (!stopped) setWarning(intakeWarning(result.items));
      } catch {
        if (!stopped) setWarning('unknown');
      } finally {
        clearTimeout(timeout);
        active = undefined;
        if (!stopped) timer = setTimeout(refresh, 60000);
      }
    }
    document.addEventListener('visibilitychange', refresh);
    void refresh();
    return () => {
      stopped = true;
      document.removeEventListener('visibilitychange', refresh);
      clearTimeout(timer);
      active?.abort();
    };
  }, []);
  if (!warning) return null;
  return (
    <div role="alert" className="shrink-0 border-b border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
      <strong>{messages[warning]}</strong>{' '}
      New payment slips may be delayed.{' '}
      <Link prefetch={false} className="font-medium underline" href="/integrations/wechat">Check WeChat</Link>
    </div>
  );
}
