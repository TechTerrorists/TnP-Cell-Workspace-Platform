const TIER_PRIORITY = {
  "Super Dream": 4,
  Dream: 3,
  Core: 2,
  Mass: 1,
};

function evaluateRule(student, rule) {
  const val = student[rule.field_name];
  if (val === undefined || val === null) return false;

  switch (rule.operator) {
    case ">=":
      return Number(val) >= Number(rule.value);
    case ">":
      return Number(val) > Number(rule.value);
    case "<=":
      return Number(val) <= Number(rule.value);
    case "<":
      return Number(val) < Number(rule.value);
    case "=":
      return Number(val) === Number(rule.value);
    case "IN":
      return Array.isArray(rule.value) && rule.value.includes(String(val));
    case "NOT IN":
      return Array.isArray(rule.value) && !rule.value.includes(String(val));
    default:
      return false;
  }
}

function evaluateEligibility(rules, policies, students, studentOffers = []) {
  const sortedRules = [...rules].sort((a, b) => (a.position ?? 0) - (b.position ?? 0));

  const eligible = [];
  const ineligible = [];

  for (const student of students) {
    const failures = [];

    for (const rule of sortedRules) {
      if (!evaluateRule(student, rule)) {
        let reason = `${rule.field_name} `;
        if (rule.operator === "IN" || rule.operator === "NOT IN") {
          const vals = Array.isArray(rule.value) ? rule.value.join(", ") : rule.value;
          reason += `${rule.operator} (${vals})`;
        } else {
          reason += `${rule.operator} ${rule.value}`;
        }
        failures.push(reason);
      }
    }

    if (policies.enforce_one_offer_per_student) {
      const hasOffer = studentOffers.some(
        (o) => o.student_id === student.id && o.status !== "withdrawn"
      );
      if (hasOffer) {
        failures.push("Already has a standing offer");
      }
    }

    if (failures.length > 0) {
      ineligible.push({
        ...student,
        eligible: false,
        exclusion_reasons: failures,
      });
    } else {
      eligible.push({
        ...student,
        eligible: true,
      });
    }
  }

  return {
    eligible,
    ineligible,
    stats: {
      total: students.length,
      eligible_count: eligible.length,
      ineligible_count: ineligible.length,
      eligibility_percent:
        students.length > 0
          ? Math.round((eligible.length / students.length) * 100)
          : 0,
    },
  };
}

module.exports = { evaluateEligibility, evaluateRule, TIER_PRIORITY };
