"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import { apiFetch } from "@/lib/api";

export interface EligibilityReason {
  rule_id: string;
  reason_code: string;
  human_readable: string;
  source: string;
}

export interface EligibleDrive {
  job_profile_id: string;
  drive_id: string;
  drive_title: string;
  company_name: string | null;
  title: string;
  tier_code: string;
  tier_label: string;
  ctc_amount: number | null;
  eligibility: { result: string; reasons: EligibilityReason[] };
}

export interface Application {
  id: string;
  job_profile_id: string;
  job_profile_title: string;
  company_name: string | null;
  tier_code?: string;
  status: string;
  eligibility_evaluation: Record<string, unknown>;
  applied_at: string;
}

interface EligibilityStoreValue {
  drives: EligibleDrive[];
  applications: Application[];
  loading: boolean;
  error: string | null;
  lastFetchedAt: Date | null;
  refresh: () => void;
  markApplied: (jobProfileId: string) => void;
}

const EligibilityStoreContext = createContext<EligibilityStoreValue | null>(
  null
);

export function EligibilityStoreProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [drives, setDrives] = useState<EligibleDrive[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastFetchedAt, setLastFetchedAt] = useState<Date | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const hasData = useRef(false);

  const refresh = useCallback(() => {
    setLoading(true);
    setReloadKey((k) => k + 1);
  }, []);

  const markApplied = useCallback((jobProfileId: string) => {
    setApplications((prev) => {
      if (prev.some((a) => a.job_profile_id === jobProfileId)) return prev;
      return [
        ...prev,
        {
          id: crypto.randomUUID(),
          job_profile_id: jobProfileId,
          job_profile_title: "",
          company_name: null,
          status: "applied",
          eligibility_evaluation: {},
          applied_at: new Date().toISOString(),
        },
      ];
    });
  }, []);

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      apiFetch<EligibleDrive[]>("/api/v1/me/eligibility"),
      apiFetch<Application[]>("/api/v1/applications"),
    ])
      .then(([elig, apps]) => {
        if (cancelled) return;
        setDrives(elig);
        setApplications(apps);
        setError(null);
        setLastFetchedAt(new Date());
        hasData.current = true;
      })
      .catch((e: unknown) => {
        if (!cancelled)
          setError(
            e instanceof Error ? e.message : "Failed to load placement data"
          );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  return (
    <EligibilityStoreContext.Provider
      value={{
        drives,
        applications,
        loading,
        error,
        lastFetchedAt,
        refresh,
        markApplied,
      }}
    >
      {children}
    </EligibilityStoreContext.Provider>
  );
}

export function useEligibilityStore(): EligibilityStoreValue {
  const ctx = useContext(EligibilityStoreContext);
  if (!ctx) {
    throw new Error(
      "useEligibilityStore must be used inside <EligibilityStoreProvider>"
    );
  }
  return ctx;
}
