export const fmtDate = (iso?: string | null) => iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
export const fmtDateTime = (iso?: string | null) => iso ? new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';
export const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
export const toLocalInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);

/** Human countdown to a deadline. */
export function timeLeft(iso: string): { text: string; urgent: boolean; closed: boolean } {
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return { text: 'Closed', urgent: false, closed: true };
  const h = Math.floor(ms / 36e5), d = Math.floor(h / 24);
  if (h < 1) return { text: `${Math.max(1, Math.floor(ms / 6e4))} min left`, urgent: true, closed: false };
  if (h < 48) return { text: `${h}h left`, urgent: true, closed: false };
  return { text: `${d} days left`, urgent: false, closed: false };
}
export const monthsToText = (m: number) => m === 0 ? 'Freshers welcome' : m % 12 === 0 ? `${m / 12}+ yr experience` : `${m}+ months experience`;
