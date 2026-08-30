"use client";

const PREDICATES = [
  { key: "cgpa", label: "CGPA", type: "number", ops: [">=", "<=", "==", ">", "<"] },
  { key: "active_backlog_count", label: "Active Backlogs", type: "integer", ops: ["<=", ">=", "=="] },
  { key: "attendance_percent", label: "Attendance %", type: "number", ops: [">=", "<="] },
  { key: "has_active_debarment", label: "Has Debarment", type: "boolean", ops: ["=="] },
  { key: "has_no_offer", label: "No Existing Offer", type: "boolean", ops: ["=="] },
  { key: "current_offer_tier", label: "Offer Tier", type: "tier", ops: ["==", "!=", ">="] },
  { key: "new_ctc_multiplier", label: "CTC Multiplier", type: "number", ops: [">="] },
  { key: "applied_count_in_tier", label: "Applications in Tier", type: "integer", ops: [">=", "<="] },
  { key: "days_since_last_rejection", label: "Days Since Rejection", type: "number", ops: [">="] },
  { key: "department_code_in", label: "Department In", type: "codes", ops: [] },
  { key: "reservation_category_in", label: "Category In", type: "categories", ops: [] },
];

const DEPARTMENTS = ["CSE", "ECE", "IT", "MECH", "EEE", "CE", "CHE", "BT"];
const CATEGORIES = ["GEN", "OBC", "SC", "ST", "EWS", "PwD"];

export interface ConditionNodeData {
  op?: "AND" | "OR" | "NOT";
  children?: ConditionNodeData[];
  predicate?: string;
  value?: number | string;
  op_cmp?: string;
  codes?: string[];
  categories?: string[];
}

interface Props {
  node: ConditionNodeData;
  onChange: (node: ConditionNodeData) => void;
  onRemove: () => void;
  depth?: number;
}

function PredicateRow({
  node,
  onChange,
  onRemove,
}: {
  node: ConditionNodeData;
  onChange: (n: ConditionNodeData) => void;
  onRemove: () => void;
}) {
  const meta = PREDICATES.find((p) => p.key === node.predicate) ?? PREDICATES[0];

  const updateField = (patch: Partial<ConditionNodeData>) => {
    onChange({ ...node, ...patch });
  };

  return (
    <div className="flex flex-col gap-2 bg-surface-container-low p-3 rounded-2xl border border-surface-container-high group">
      <div className="flex items-center gap-2 flex-wrap">
        <select
          value={node.predicate ?? ""}
          onChange={(e) => {
            const p = PREDICATES.find((x) => x.key === e.target.value);
            if (!p) return;
            const next: ConditionNodeData = { predicate: p.key };
            if (p.type === "codes") next.codes = [];
            else if (p.type === "categories") next.categories = [];
            else if (p.type !== "boolean") {
              next.value = "";
              next.op_cmp = p.ops[0] ?? ">=";
            }
            onChange(next);
          }}
          className="bg-surface border border-outline-variant rounded-full px-3 py-1.5 text-[13px] font-[500] text-primary focus:outline-none focus:border-primary"
        >
          {PREDICATES.map((p) => (
            <option key={p.key} value={p.key}>
              {p.label}
            </option>
          ))}
        </select>

        {meta.type !== "codes" && meta.type !== "categories" && meta.ops.length > 0 && (
          <select
            value={node.op_cmp ?? meta.ops[0]}
            onChange={(e) => updateField({ op_cmp: e.target.value })}
            className="bg-surface-container-high text-on-surface px-2 py-1.5 rounded-full text-[12px] font-[600] font-mono focus:outline-none"
          >
            {meta.ops.map((op) => (
              <option key={op} value={op}>
                {op}
              </option>
            ))}
          </select>
        )}

        {meta.type === "number" || meta.type === "integer" ? (
          <input
            type="number"
            value={node.value ?? ""}
            onChange={(e) => updateField({ value: Number(e.target.value) })}
            className="bg-surface border border-outline-variant px-3 py-1.5 rounded-full text-[13px] font-[500] text-primary font-mono w-24 focus:outline-none focus:border-primary"
            placeholder="value"
          />
        ) : meta.type === "tier" ? (
          <select
            value={String(node.value ?? "")}
            onChange={(e) => updateField({ value: e.target.value })}
            className="bg-surface border border-outline-variant rounded-full px-3 py-1.5 text-[13px] font-[500] text-primary focus:outline-none focus:border-primary"
          >
            <option value="">Select tier...</option>
            <option value="mass">Mass</option>
            <option value="core">Core</option>
            <option value="dream">Dream</option>
            <option value="super_dream">Super Dream</option>
          </select>
        ) : meta.type === "codes" ? (
          <div className="flex flex-wrap gap-1 flex-grow">
            {DEPARTMENTS.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => {
                  const codes = node.codes ?? [];
                  updateField({
                    codes: codes.includes(d) ? codes.filter((c) => c !== d) : [...codes, d],
                  });
                }}
                className={`px-2 py-0.5 rounded-md text-[11px] font-[600] border transition-colors ${
                  (node.codes ?? []).includes(d)
                    ? "bg-primary text-on-primary border-primary"
                    : "bg-surface border-outline-variant text-on-surface-variant hover:border-primary"
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        ) : meta.type === "categories" ? (
          <div className="flex flex-wrap gap-1 flex-grow">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  const cats = node.categories ?? [];
                  updateField({
                    categories: cats.includes(c) ? cats.filter((x) => x !== c) : [...cats, c],
                  });
                }}
                className={`px-2 py-0.5 rounded-md text-[11px] font-[600] border transition-colors ${
                  (node.categories ?? []).includes(c)
                    ? "bg-primary text-on-primary border-primary"
                    : "bg-surface border-outline-variant text-on-surface-variant hover:border-primary"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        ) : null}

        <button
          type="button"
          onClick={onRemove}
          className="ml-auto w-7 h-7 rounded-full text-on-surface-variant hover:text-error hover:bg-error-container flex items-center justify-center transition-colors opacity-0 group-hover:opacity-100 shrink-0"
        >
          <span className="material-symbols-outlined text-[16px]">close</span>
        </button>
      </div>
    </div>
  );
}

export function ConditionNodeBuilder({ node, onChange, onRemove, depth = 0 }: Props) {
  const isLogical = "op" in node && node.op !== undefined;

  if (!isLogical) {
    return (
      <PredicateRow
        node={node}
        onChange={onChange}
        onRemove={onRemove}
      />
    );
  }

  const op = node.op!;
  const children = node.children ?? [];
  const canAddChild = op === "NOT" ? children.length < 1 : true;

  const updateChild = (index: number, child: ConditionNodeData) => {
    const next = [...children];
    next[index] = child;
    onChange({ ...node, children: next });
  };

  const removeChild = (index: number) => {
    const next = children.filter((_, i) => i !== index);
    if (next.length === 0) {
      onRemove();
    } else if (next.length === 1 && op !== "NOT") {
      onChange(next[0]);
    } else {
      onChange({ ...node, children: next });
    }
  };

  const addChild = () => {
    const newChild: ConditionNodeData = { predicate: "cgpa", value: 7.5, op_cmp: ">=" };
    onChange({ ...node, children: [...children, newChild] });
  };

  const switchOp = (newOp: "AND" | "OR" | "NOT") => {
    if (newOp === "NOT") {
      onChange({ op: "NOT", children: children.length > 0 ? [children[0]] : [] });
    } else {
      onChange({
        op: newOp,
        children: children.length === 0 ? [] : children,
      });
    }
  };

  return (
    <div
      className={`flex flex-col gap-1 ${
        depth > 0
          ? "border-l-2 border-outline-variant pl-3 ml-1"
          : ""
      }`}
    >
      <div className="flex items-center gap-2 mb-1">
        <div className="flex rounded-full bg-surface-container-high p-0.5">
          {(["AND", "OR", "NOT"] as const).map((o) => (
            <button
              key={o}
              type="button"
              onClick={() => switchOp(o)}
              className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider transition-colors ${
                op === o
                  ? "bg-secondary-container text-on-secondary-container"
                  : "text-on-surface-variant hover:text-primary"
              }`}
            >
              {o}
            </button>
          ))}
        </div>
        {depth > 0 && (
          <button
            type="button"
            onClick={onRemove}
            className="ml-auto w-7 h-7 rounded-full text-on-surface-variant hover:text-error hover:bg-error-container flex items-center justify-center transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]">close</span>
          </button>
        )}
      </div>

      <div className="flex flex-col gap-2">
        {children.map((child, i) => (
          <ConditionNodeBuilder
            key={i}
            node={child}
            onChange={(updated) => updateChild(i, updated)}
            onRemove={() => removeChild(i)}
            depth={depth + 1}
          />
        ))}
      </div>

      {canAddChild && (
        <button
          type="button"
          onClick={addChild}
          className="mt-1 border border-dashed border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary bg-transparent rounded-full py-1.5 flex items-center justify-center gap-1 transition-colors text-[12px] font-[500]"
        >
          <span className="material-symbols-outlined text-[14px]">add</span>
          Add {op === "NOT" ? "child" : "condition"}
        </button>
      )}
    </div>
  );
}
