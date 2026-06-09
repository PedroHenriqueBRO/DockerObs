import type { ApiResponse } from '../types/docker';

const BASE = '';

export async function apiGet(url: string): Promise<ApiResponse> {
  try {
    const res = await fetch(`${BASE}${url}`);
    return await res.json();
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export async function apiPost(url: string, data: unknown): Promise<ApiResponse> {
  try {
    const res = await fetch(`${BASE}${url}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return await res.json();
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}
