export class ApiError extends Error {
  status: number; data: any;
  constructor(message: string, status: number, data: any) { super(message); this.status = status; this.data = data; }
}

export const getToken = () => localStorage.getItem('xr_token');

export async function api<T = any>(path: string, opts: { method?: string; body?: unknown; form?: FormData } = {}): Promise<T> {
  const headers: Record<string, string> = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (opts.body) headers['Content-Type'] = 'application/json';
  let res: Response;
  try {
    res = await fetch(`/api${path}`, { method: opts.method || 'GET', headers, body: opts.form ?? (opts.body ? JSON.stringify(opts.body) : undefined) });
  } catch {
    throw new ApiError('Cannot reach the server. Check that it is running.', 0, null);
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && token) { localStorage.removeItem('xr_token'); window.location.href = '/login'; }
    throw new ApiError(data.error || 'Something went wrong. Try again.', res.status, data);
  }
  return res.json();
}

export async function download(path: string, filename: string) {
  const res = await fetch(`/api${path}`, { headers: { Authorization: `Bearer ${getToken()}` } });
  if (!res.ok) throw new ApiError('Could not download the file.', res.status, null);
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}
