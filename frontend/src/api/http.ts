export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const extractMessage = (body: unknown): string | undefined => {
  if (!body || typeof body !== 'object' || !('message' in body)) return undefined;
  const { message } = body as { message: unknown };
  if (Array.isArray(message)) return message.join(', ');
  return typeof message === 'string' ? message : undefined;
};

/** fetch + JSON con errores tipados. Status 0 = sin conexión. */
export async function request<T>(url: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...init.headers },
    });
  } catch {
    throw new ApiError(0, 'No pudimos conectarnos. Revisa tu conexión e inténtalo de nuevo.');
  }

  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(response.status, extractMessage(body) ?? `Error ${response.status}`);
  }
  return body as T;
}
