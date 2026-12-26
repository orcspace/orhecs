function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function formatClock(date: Date): string {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
}

export function formatDateTime(date: Date): string {
  const dd = pad2(date.getDate());
  const mm = pad2(date.getMonth() + 1);
  const yyyy = date.getFullYear();
  return `${dd}.${mm}.${yyyy}, ${formatClock(date)}`;
}

/** 2с · 1м 12с · 1ч 04м · 2д 03ч */
export function formatAge(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  if (s < 60) return `${s}с`;
  const minutes = Math.floor(s / 60);
  if (minutes < 60) return `${minutes}м ${pad2(s % 60)}с`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}ч ${pad2(minutes % 60)}м`;
  return `${Math.floor(hours / 24)}д ${pad2(hours % 24)}ч`;
}
