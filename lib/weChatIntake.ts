export const maincellOrg = 66;
const originalSession = 2;

type Session = {
  id: number;
  is_active: boolean;
  status: string;
  message_listener_ready: boolean;
  group_ids: string[];
  last_error?: string | null;
};

export function intakeWarning(items?: Session[]) {
  const session = items?.find(row => row.id === originalSession && row.is_active);
  if (!session || session.status === 'unavailable') return 'unknown';
  if (session.status === 'disconnected' ||
      (session.status === 'error' && session.last_error?.includes('Weixin.exe'))) return 'offline';
  if (session.status !== 'connected') return 'interrupted';
  if (!session.group_ids?.length) return 'groups';
  return session.message_listener_ready === true ? null : 'listener';
}
