const fmt = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const esc = (s: string) => (s || '').replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');

export function buildIcs(events: { id: number; title: string; start: string; end: string; location?: string; description?: string }[]) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//XRecruit//XIME//EN', 'CALSCALE:GREGORIAN'];
  for (const e of events) {
    lines.push('BEGIN:VEVENT', `UID:xrecruit-${e.id}@xime`, `DTSTAMP:${fmt(new Date().toISOString())}`,
      `DTSTART:${fmt(e.start)}`, `DTEND:${fmt(e.end)}`, `SUMMARY:${esc(e.title)}`,
      `LOCATION:${esc(e.location || '')}`, `DESCRIPTION:${esc(e.description || '')}`, 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}
