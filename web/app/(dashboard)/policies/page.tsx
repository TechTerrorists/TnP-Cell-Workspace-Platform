"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import {
  ConditionNodeBuilder,
  type ConditionNodeData,
} from "@/components/condition-node-builder";

interface Policy {
  id: string;
  season: string;
  rule_key: string;
  version: number;
  trigger: string;
  scope: Record<string, unknown>;
  condition: ConditionNodeData;
  action: string;
  on_fail_action: string | null;
  reason_code: string | null;
  is_active: boolean;
  created_at: string | null;
}

const ACTIONS = [
  { value: "allow", label: "Allow" },
  { value: "deny", label: "Deny" },
  { value: "require_approval", label: "Require Approval" },
  { value: "restrict_to_subset", label: "Restrict to Subset" },
  { value: "flag_for_review", label: "Flag for Review" },
];

const TRIGGERS = [
  { value: "student_apply_attempt", label: "Student Apply" },
  { value: "drive_publish", label: "Drive Publish" },
  { value: "result_declaration", label: "Result Declaration" },
  { value: "offer_acceptance", label: "Offer Acceptance" },
];

const ACTION_COLORS: Record<string, string> = {
  allow: "bg-tertiary-container text-on-tertiary-container",
  deny: "bg-error-container text-on-error-container",
  require_approval: "bg-secondary-container text-on-secondary-container",
  restrict_to_subset: "bg-primary-container text-on-primary-container",
  flag_for_review: "bg-surface-container-high text-on-surface",
};

function EmptyCondition(): ConditionNodeData {
  return {
    op: "AND",
    children: [
      { predicate: "cgpa", value: 7.5, op_cmp: ">=" },
      { predicate: "active_backlog_count", value: 0, op_cmp: "<=" },
    ],
  };
}

function PolicyForm({
  initial,
  onSave,
  onCancel,
}: {
  initial?: Policy;
  onSave: (data: Record<string, unknown>) => Promise<void>;
  onCancel: () => void;
}) {
  const [season, setSeason] = useState(initial?.season ?? "2026-27");
  const [ruleKey, setRuleKey] = useState(initial?.rule_key ?? "");
  const [trigger, setTrigger] = useState(initial?.trigger ?? "student_apply_attempt");
  const [action, setAction] = useState(initial?.action ?? "allow");
  const [onFailAction, setOnFailAction] = useState(initial?.on_fail_action ?? "deny");
  const [reasonCode, setReasonCode] = useState(initial?.reason_code ?? "");
  const [condition, setCondition] = useState<ConditionNodeData>(
    initial?.condition ?? EmptyCondition()
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const body: Record<string, unknown> = {
        season,
        rule_key: ruleKey,
        trigger,
        action,
        on_fail_action: onFailAction || null,
        reason_code: reasonCode || null,
        condition,
      };
      if (!initial) {
        body.scope = {};
      }
      await onSave(body);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Save failed";
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-surface rounded-[28px] w-full max-w-2xl max-h-[90vh] overflow-y-auto card-shadow border border-surface-container-high"
      >
        <div className="p-8">
          <h2 className="text-[24px] leading-[32px] font-[600] text-primary mb-6">
            {initial ? "Edit Policy" : "Create Policy"}
          </h2>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-error-container/20 text-error border border-error-container/30 text-[13px]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4 mb-6">
            <div>
              <label className="block text-[12px] font-[600] text-on-surface-variant mb-1 uppercase tracking-wider">
                Season
              </label>
              <input
                value={season}
                onChange={(e) => setSeason(e.target.value)}
                className="w-full bg-surface border border-outline-variant rounded-xl px-4 py-2.5 text-[14px] text-primary focus:outline-none focus:border-primary"
                required
              />
            </div>
            <div>
              <label className="block text-[12px] font-[600] text-on-surface-variant mb-1 uppercase tracking-wider">
                Rule Key
              </label>
              <input
                value={ruleKey}
                onChange={(e) => setRuleKey(e.target.value)}
                placeholder="e.g. cse_min_cgpa"
                className="w-full bg-surface border border-outline-variant rounded-xl px-4 py-2.5 text-[14px] text-primary font-mono focus:outline-none focus:border-primary"
                required
                minLength={2}
                maxLength={64}
                disabled={!!initial}
              />
            </div>
            <div>
              <label className="block text-[12px] font-[600] text-on-surface-variant mb-1 uppercase tracking-wider">
                Trigger
              </label>
              <select
                value={trigger}
                onChange={(e) => setTrigger(e.target.value)}
                className="w-full bg-surface border border-outline-variant rounded-xl px-4 py-2.5 text-[14px] text-primary focus:outline-none focus:border-primary"
              >
                {TRIGGERS.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-[600] text-on-surface-variant mb-1 uppercase tracking-wider">
                Action
              </label>
              <select
                value={action}
                onChange={(e) => setAction(e.target.value)}
                className="w-full bg-surface border border-outline-variant rounded-xl px-4 py-2.5 text-[14px] text-primary focus:outline-none focus:border-primary"
              >
                {ACTIONS.map((a) => (
                  <option key={a.value} value={a.value}>
                    {a.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-[600] text-on-surface-variant mb-1 uppercase tracking-wider">
                On Fail
              </label>
              <select
                value={onFailAction}
                onChange={(e) => setOnFailAction(e.target.value)}
                className="w-full bg-surface border border-outline-variant rounded-xl px-4 py-2.5 text-[14px] text-primary focus:outline-none focus:border-primary"
              >
                <option value="">None</option>
                {ACTIONS.map((a) => (
                  <option key={a.value} value={a.value}>
                    {a.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-[600] text-on-surface-variant mb-1 uppercase tracking-wider">
                Reason Code
              </label>
              <input
                value={reasonCode}
                onChange={(e) => setReasonCode(e.target.value)}
                placeholder="e.g. LOW_CGPA"
                className="w-full bg-surface border border-outline-variant rounded-xl px-4 py-2.5 text-[14px] text-primary font-mono focus:outline-none focus:border-primary"
                maxLength={64}
              />
            </div>
          </div>

          <div className="mb-6">
            <label className="block text-[12px] font-[600] text-on-surface-variant mb-2 uppercase tracking-wider">
              Condition Tree
            </label>
            <div className="bg-surface-container-low rounded-2xl p-4 border border-surface-container-high">
              <ConditionNodeBuilder
                node={condition}
                onChange={setCondition}
                onRemove={() => setCondition(EmptyCondition())}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="px-6 py-2.5 rounded-full text-[14px] font-[500] text-on-surface-variant hover:bg-surface-container-high transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-full bg-primary text-on-primary text-[14px] font-[500] hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {saving ? "Saving..." : initial ? "Update Policy" : "Create Policy"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

function ConditionSummary({ node }: { node: ConditionNodeData }) {
  if ("predicate" in node && node.predicate) {
    const labels: Record<string, string> = {
      cgpa: "CGPA",
      active_backlog_count: "Backlogs",
      attendance_percent: "Attendance",
      has_active_debarment: "Debarred",
      has_no_offer: "No Offer",
      current_offer_tier: "Offer Tier",
      new_ctc_multiplier: "CTC Mult.",
      applied_count_in_tier: "Apps in Tier",
      days_since_last_rejection: "Days Since Reject",
      department_code_in: "Dept In",
      reservation_category_in: "Category In",
    };
    const val =
      "codes" in node
        ? (node.codes ?? []).join(", ")
        : "categories" in node
          ? (node.categories ?? []).join(", ")
          : node.value?.toString() ?? "";
    return (
      <span className="text-[11px] font-mono text-on-surface-variant">
        {labels[node.predicate!] ?? node.predicate} {node.op_cmp ?? ""} {val}
      </span>
    );
  }
  if ("op" in node && node.op) {
    const kids = (node.children ?? []).map((c, i) => (
      <span key={i} className="flex items-center gap-1">
        {i > 0 && <span className="text-[10px] font-bold text-on-surface-variant">{node.op}</span>}
        <ConditionSummary node={c} />
      </span>
    ));
    return <span className="flex flex-wrap items-center gap-1">{kids}</span>;
  }
  return <span className="text-[11px] text-on-surface-variant italic">empty</span>;
}

export default function PoliciesPage() {
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [loading, setLoading] = useState(true);
  const [seasonFilter, setSeasonFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Policy | null>(null);
  const [deactivating, setDeactivating] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const qs = seasonFilter ? `?season=${encodeURIComponent(seasonFilter)}` : "";
        const data: Policy[] = await apiFetch(`/policies${qs}`);
        if (!cancelled) setPolicies(data);
      } catch {
        // ignore
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [seasonFilter, refreshKey]);

  const refresh = () => setRefreshKey((k) => k + 1);

  const handleCreate = async (body: Record<string, unknown>) => {
    await apiFetch("/policies", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setShowForm(false);
    refresh();
  };

  const handleUpdate = async (body: Record<string, unknown>) => {
    if (!editing) return;
    await apiFetch(`/policies/${editing.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setEditing(null);
    refresh();
  };

  const handleDeactivate = async (id: string) => {
    setDeactivating(id);
    try {
      await apiFetch(`/policies/${id}`, { method: "DELETE" });
      refresh();
    } finally {
      setDeactivating(null);
    }
  };

  const seasons = [...new Set(policies.map((p) => p.season))].sort().reverse();

  return (
    <div className="flex flex-col flex-grow">
      {/* Header */}
      <div className="mb-8 flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 text-on-surface-variant mb-2">
            <span className="text-[12px] leading-[16px] font-[600] uppercase tracking-wider">
              Policy Engine
            </span>
          </div>
          <h1 className="text-[48px] leading-[56px] tracking-[-0.02em] font-[300] font-display-kpi text-primary">
            Eligibility Policies
          </h1>
          <p className="text-[14px] text-on-surface-variant mt-2">
            Define rules that control which students can apply to each drive.
          </p>
        </div>
        <button
          onClick={() => {
            setEditing(null);
            setShowForm(true);
          }}
          className="bg-primary text-on-primary px-5 py-2.5 rounded-full text-[14px] font-[500] hover:opacity-90 transition-opacity flex items-center gap-2 mt-4"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          New Policy
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 mb-6">
        <select
          value={seasonFilter}
          onChange={(e) => setSeasonFilter(e.target.value)}
          className="bg-surface border border-outline-variant rounded-full px-4 py-2 text-[13px] text-primary focus:outline-none focus:border-primary"
        >
          <option value="">All Seasons</option>
          {seasons.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <span className="text-[12px] text-on-surface-variant">
          {policies.length} policies
        </span>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : policies.length === 0 ? (
        <div className="bg-surface rounded-[28px] p-12 card-shadow border border-surface-container-high text-center">
          <span className="material-symbols-outlined text-[48px] text-on-surface-variant mb-4 block">
            policy
          </span>
          <p className="text-[16px] text-on-surface-variant mb-2">No policies yet</p>
          <p className="text-[13px] text-on-surface-variant mb-6">
            Create your first eligibility policy to control who can apply to drives.
          </p>
          <button
            onClick={() => {
              setEditing(null);
              setShowForm(true);
            }}
            className="bg-primary text-on-primary px-5 py-2.5 rounded-full text-[14px] font-[500] hover:opacity-90 transition-opacity"
          >
            Create Policy
          </button>
        </div>
      ) : (
        <div className="bg-surface rounded-[28px] card-shadow border border-surface-container-high overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-surface-container-high">
                <th className="text-left px-6 py-4 text-[11px] font-[600] uppercase tracking-wider text-on-surface-variant">
                  Rule Key
                </th>
                <th className="text-left px-4 py-4 text-[11px] font-[600] uppercase tracking-wider text-on-surface-variant">
                  Season
                </th>
                <th className="text-left px-4 py-4 text-[11px] font-[600] uppercase tracking-wider text-on-surface-variant">
                  Condition
                </th>
                <th className="text-left px-4 py-4 text-[11px] font-[600] uppercase tracking-wider text-on-surface-variant">
                  Action
                </th>
                <th className="text-left px-4 py-4 text-[11px] font-[600] uppercase tracking-wider text-on-surface-variant">
                  Trigger
                </th>
                <th className="text-left px-4 py-4 text-[11px] font-[600] uppercase tracking-wider text-on-surface-variant">
                  Status
                </th>
                <th className="text-right px-6 py-4 text-[11px] font-[600] uppercase tracking-wider text-on-surface-variant">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {policies.map((policy) => (
                <tr
                  key={policy.id}
                  className="border-b border-surface-container-high last:border-0 hover:bg-surface-container-low/50 transition-colors"
                >
                  <td className="px-6 py-4">
                    <span className="font-mono text-[13px] font-[600] text-primary">
                      {policy.rule_key}
                    </span>
                    <span className="ml-2 text-[11px] text-on-surface-variant">
                      v{policy.version}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-[13px] text-on-surface-variant">
                    {policy.season}
                  </td>
                  <td className="px-4 py-4 max-w-[280px]">
                    <ConditionSummary node={policy.condition} />
                  </td>
                  <td className="px-4 py-4">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-[600] ${
                        ACTION_COLORS[policy.action] ?? "bg-surface-container-high text-on-surface"
                      }`}
                    >
                      {policy.action}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-[12px] text-on-surface-variant">
                    {TRIGGERS.find((t) => t.value === policy.trigger)?.label ?? policy.trigger}
                  </td>
                  <td className="px-4 py-4">
                    <span
                      className={`inline-block w-2 h-2 rounded-full ${
                        policy.is_active ? "bg-tertiary" : "bg-outline-variant"
                      }`}
                    />
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex justify-end gap-1">
                      <button
                        onClick={() => setEditing(policy)}
                        className="w-8 h-8 rounded-full text-on-surface-variant hover:text-primary hover:bg-primary-container flex items-center justify-center transition-colors"
                        title="Edit"
                      >
                        <span className="material-symbols-outlined text-[16px]">edit</span>
                      </button>
                      {policy.is_active && (
                        <button
                          onClick={() => handleDeactivate(policy.id)}
                          disabled={deactivating === policy.id}
                          className="w-8 h-8 rounded-full text-on-surface-variant hover:text-error hover:bg-error-container flex items-center justify-center transition-colors disabled:opacity-50"
                          title="Deactivate"
                        >
                          <span className="material-symbols-outlined text-[16px]">pause</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <PolicyForm
          onSave={handleCreate}
          onCancel={() => setShowForm(false)}
        />
      )}
      {editing && (
        <PolicyForm
          initial={editing}
          onSave={handleUpdate}
          onCancel={() => setEditing(null)}
        />
      )}
    </div>
  );
}
