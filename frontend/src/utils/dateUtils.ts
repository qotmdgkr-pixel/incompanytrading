const KST = 'Asia/Seoul';

function isTodayKST(d: Date): boolean {
  const now = new Date();
  return (
    d.toLocaleDateString('ko-KR', { timeZone: KST }) ===
    now.toLocaleDateString('ko-KR', { timeZone: KST })
  );
}

export function formatChatTimeKST(dateStr: string): string {
  const d = new Date(dateStr);
  const parts = new Intl.DateTimeFormat('ko-KR', {
    timeZone: KST,
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(d);

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  const hour = get('hour');
  const minute = get('minute');

  if (isTodayKST(d)) return `${hour}:${minute}`;
  return `${get('month')}/${get('day')} ${hour}:${minute}`;
}

export function toLocaleDateKST(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('ko-KR', { timeZone: KST });
}
