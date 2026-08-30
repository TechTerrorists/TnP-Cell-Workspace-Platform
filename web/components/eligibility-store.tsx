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

export interface StudentProfile {
  id: string;
  user_id: string;
  roll_number: string;
  full_name: string;
  email: string;
  phone: string | null;
  gender: string | null;
  reservation_category: string | null;
  cgpa: number | null;
  active_backlog_count: number;
  attendance_percent: number | null;
  department_id: string;
  batch_id: string;
  department_code: string;
  department_name: string;
  batch_label: string;
  graduation_year: number;
  season: string;
}

export interface StudentOffer {
  id: string;
  ctc_amount: number;
  offer_type: string;
  status: string;
  company_name: string;
  job_profile_title: string;
  tier_code: string;
  tier_label: string;
  job_profile_id: string;
  created_at: string;
  decided_at: string | null;
}

interface DashboardResponse {
  profile: StudentProfile;
  eligibility: EligibleDrive[];
  applications: Application[];
  offers: StudentOffer[];
}

interface EligibilityStoreValue {
  profile: StudentProfile | null;
  drives: EligibleDrive[];
  applications: Application[];
  offers: StudentOffer[];
  loading: boolean;
  error: string | null;
  lastFetchedAt: Date | null;
  refresh: () => void;
  markApplied: (jobProfileId: string) => void;
  saveProfile: (data: Partial<StudentProfile>) => Promise<void>;
  respondToOffer: (offerId: string, decision: "accepted" | "declined") => Promise<void>;
}

const EligibilityStoreContext = createContext<EligibilityStoreValue | null>(
  null
);

export function EligibilityStoreProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [drives, setDrives] = useState<EligibleDrive[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [offers, setOffers] = useState<StudentOffer[]>([]);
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

  const saveProfile = useCallback(async (data: Partial<StudentProfile>) => {
    const updated = await apiFetch<StudentProfile>("/api/v1/me/profile", {
      method: "PATCH",
      body: JSON.stringify(data),
    });
    setProfile(updated);
  }, []);

  const respondToOffer = useCallback(async (offerId: string, decision: "accepted" | "declined") => {
    await apiFetch(`/api/v1/me/offers/${offerId}`, {
      method: "PATCH",
      body: JSON.stringify({ decision }),
    });
    setOffers((prev) =>
      prev.map((o) =>
        o.id === offerId
          ? { ...o, status: decision, decided_at: new Date().toISOString() }
          : o
      )
    );
  }, []);

  useEffect(() => {
    let cancelled = false;

    apiFetch<DashboardResponse>("/api/v1/me/dashboard")
      .then((res) => {
        if (cancelled) return;
        setProfile(res.profile);
        setDrives(res.eligibility);
        setApplications(res.applications);
        setOffers(res.offers ?? []);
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
        profile,
        drives,
        applications,
        offers,
        loading,
        error,
        lastFetchedAt,
        refresh,
        markApplied,
        saveProfile,
        respondToOffer,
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
