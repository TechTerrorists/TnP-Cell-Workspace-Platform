import { Principal } from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export interface PrincipalResult {
  principal?: Principal;
  errorCode?: string;
  errorMessage?: string;
}

export async function fetchPrincipal(
  accessToken: string | undefined
): Promise<PrincipalResult> {
  if (!accessToken) {
    return { errorCode: "AUTH_INVALID_TOKEN", errorMessage: "No session token" };
  }
  try {
    const res = await fetch(`${API_URL}/api/v1/auth/me`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      return {
        errorCode: body?.error?.code ?? `HTTP_${res.status}`,
        errorMessage: body?.error?.message,
      };
    }
    return { principal: (await res.json()) as Principal };
  } catch {
    return {
      errorCode: "NETWORK_ERROR",
      errorMessage: "Cannot reach the PlacementOS API",
    };
  }
}
