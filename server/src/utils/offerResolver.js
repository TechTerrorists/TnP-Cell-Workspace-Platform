const { TIER_PRIORITY } = require("./eligibilityEngine");

function detectConflicts(offers) {
  const byStudent = {};
  for (const offer of offers) {
    if (!byStudent[offer.student_id]) {
      byStudent[offer.student_id] = [];
    }
    byStudent[offer.student_id].push(offer);
  }

  const conflicts = [];
  for (const [studentId, studentOffers] of Object.entries(byStudent)) {
    const activeOffers = studentOffers.filter(
      (o) => o.status !== "withdrawn" && o.status !== "locked"
    );
    if (activeOffers.length > 1) {
      conflicts.push({
        student_id: studentId,
        offers: activeOffers,
        conflict_type: "Multiple Offers Conflict",
      });
    }
  }
  return conflicts;
}

function resolveConflict(conflict, policies = {}) {
  const { offers } = conflict;
  const sorted = [...offers].sort((a, b) => {
    const tierA = TIER_PRIORITY[a.drive?.tier_name] || 0;
    const tierB = TIER_PRIORITY[b.drive?.tier_name] || 0;
    return tierB - tierA;
  });

  const winner = sorted[0];
  const losers = sorted.slice(1);

  const resolved = [
    {
      offer_id: winner.id,
      status: "locked",
      resolution: "Auto: Higher tier wins",
    },
    ...losers.map((o) => ({
      offer_id: o.id,
      status: "withdrawn",
      resolution: `Auto: Lower tier than ${winner.drive?.tier_name || "higher tier"} offer`,
    })),
  ];

  return {
    student_id: conflict.student_id,
    winner: winner.id,
    resolved_offers: resolved,
    auto_resolvable: true,
  };
}

function simulateResolution(offers, policies = {}) {
  const sorted = [...offers].sort((a, b) => {
    const tierA = TIER_PRIORITY[a.tier_name] || 0;
    const tierB = TIER_PRIORITY[b.tier_name] || 0;
    return tierB - tierA;
  });

  const winner = sorted[0];
  return sorted.map((o) => ({
    ...o,
    simulated_status: o.id === winner.id ? "locked" : "withdrawn",
    simulated_resolution:
      o.id === winner.id
        ? "Kept — highest tier"
        : `Withdrawn — superseded by ${winner.tier_name}`,
  }));
}

module.exports = { detectConflicts, resolveConflict, simulateResolution };
