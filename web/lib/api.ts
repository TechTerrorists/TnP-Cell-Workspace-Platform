"use client";

import { createClient } from "@/lib/supabase/client";

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

async function authorizedFetch<T>(
  path: string,
  token: string | undefined,
  init?: RequestInit
): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      ...(init?.headers ?? {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
    },
    cache: "no-store",
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new ApiError(
      res.status,
      body?.error?.code ?? `HTTP_${res.status}`,
      body?.error?.message ?? `Request failed with status ${res.status}`,
      body?.error?.details
    );
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const supabase = createClient();
  const { data } = await supabase.auth.getSession();
  try {
    return await authorizedFetch<T>(path, data.session?.access_token, init);
  } catch (err) {
    // Token may have expired between requests — refresh once and retry.
    if (err instanceof ApiError && err.status === 401) {
      await supabase.auth.refreshSession();
      const retryed = (await supabase.auth.getSession()).data.session;
      return await authorizedFetch<T>(path, retryed?.access_token, init);
    }
    throw err;
  }
}
