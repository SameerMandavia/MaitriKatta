import { takeEarly } from './early.js';

export const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8080';

/** Every failed request becomes one of these. `message` is safe to show to the user. */
export class ApiError extends Error {
  constructor({ status = 0, code, message, fieldErrors = {} }) {
    super(message);
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

async function request(path, { method = 'GET', body, signal, headers, asFile } = {}) {
  const isForm = body instanceof FormData; // the browser sets the header of a form by itself
  let response;
  try {
    response = await ((method === 'GET' && takeEarly(path)) || fetch(BASE_URL + path, {
      method,
      signal,
      credentials: 'include', // sends the HTTP-only session cookie
      headers: { ...(body && !isForm && { 'Content-Type': 'application/json' }), ...headers },
      body: body && !isForm ? JSON.stringify(body) : body,
    }));
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError({
      code: 'NETWORK',
      message: 'We could not reach the restaurant. Check your connection and try again.',
    });
  }
  if (asFile && response.ok) return response.blob();
  const data = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError({
      status: response.status,
      code: data?.code ?? 'UNKNOWN',
      message: data?.message ?? 'Something went wrong. Please try again.',
      fieldErrors: data?.fieldErrors,
    });
  }
  return data;
}

export const api = {
  get: (path, options) => request(path, options),
  file: (path) => request(path, { asFile: true }),
  put: (path, body) => request(path, { method: 'PUT', body }),
  delete: (path) => request(path, { method: 'DELETE' }),
  patch: (path, body) => request(path, { method: 'PATCH', body }),
  post: (path, body, options) => request(path, { ...options, method: 'POST', body }),
};
