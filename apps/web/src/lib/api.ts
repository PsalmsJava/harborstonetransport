let csrfTokenMemory: string | null = null;

export function setCsrfToken(token: string | null): void {
  csrfTokenMemory = token;
}

export function getCsrfToken(): string | null {
  return csrfTokenMemory;
}

export class ApiError extends Error {
  status: number;
  details?: Record<string, string[]>;
  code?: string;

  constructor(
    message: string,
    status: number,
    details?: Record<string, string[]>,
    code?: string
  ) {
    const fieldHint = details
      ? Object.entries(details)
          .flatMap(([field, msgs]) => (msgs?.length ? [`${field}: ${msgs[0]}`] : []))
          .slice(0, 2)
          .join(' · ')
      : '';
    super(fieldHint ? `${message} — ${fieldHint}` : message);
    this.status = status;
    this.details = details;
    this.code = code;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { json?: unknown } = {}
): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const headers = new Headers(options.headers);

  if (options.json !== undefined) {
    headers.set('Content-Type', 'application/json');
  }

  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) && csrfTokenMemory) {
    headers.set('X-CSRF-Token', csrfTokenMemory);
  }

  const response = await fetch(path, {
    ...options,
    method,
    headers,
    credentials: 'include',
    body: options.json !== undefined ? JSON.stringify(options.json) : options.body
  });

  const text = await response.text();
  let data: Record<string, unknown> = {};
  if (text) {
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      data = { error: text };
    }
  }

  if (!response.ok) {
    throw new ApiError(
      (data.error as string) || `Request failed (${response.status})`,
      response.status,
      data.details as Record<string, string[]> | undefined,
      data.code as string | undefined
    );
  }

  return data as T;
}

export async function uploadDriverPhoto(file: File): Promise<{ photoUrl: string }> {
  const formData = new FormData();
  formData.append('file', file);

  const headers = new Headers();
  if (csrfTokenMemory) {
    headers.set('X-CSRF-Token', csrfTokenMemory);
  }

  const response = await fetch('/api/admin/uploads/driver-photo', {
    method: 'POST',
    credentials: 'include',
    headers,
    body: formData
  });

  const data = (await response.json()) as { photoUrl?: string; error?: string };
  if (!response.ok || !data.photoUrl) {
    throw new ApiError(data.error || 'Driver photo upload failed', response.status);
  }
  return { photoUrl: data.photoUrl };
}
