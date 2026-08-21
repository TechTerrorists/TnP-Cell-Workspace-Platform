const { Router } = require("express");
const { supabase } = require("../config/supabase");
const { auth, requireRole } = require("../middleware/auth");
const { validate } = require("../middleware/validate");
const {
  eligibilityRulesBatchSchema,
  globalPolicySchema,
} = require("../schemas/eligibility");
const { evaluateEligibility } = require("../utils/eligibilityEngine");

const router = Router();
router.use(auth);

router.get("/:driveId/rules", async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("eligibility_rules")
      .select("*")
      .eq("drive_id", req.params.driveId)
      .order("position");

    if (error) throw error;
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.put(
  "/:driveId/rules",
  requireRole("admin", "tnp_officer"),
  validate(eligibilityRulesBatchSchema),
  async (req, res, next) => {
    try {
      const { rules } = req.body;
      const driveId = req.params.driveId;

      await supabase
        .from("eligibility_rules")
        .delete()
        .eq("drive_id", driveId);

      const rulesWithDrive = rules.map((r, i) => ({
        ...r,
        drive_id: driveId,
        position: r.position ?? i,
      }));

      const { data, error } = await supabase
        .from("eligibility_rules")
        .insert(rulesWithDrive)
        .select();

      if (error) throw error;

      await supabase.from("audit_trail").insert({
        action: "update_eligibility_rules",
        entity_type: "drive",
        entity_id: driveId,
        user_id: req.user.id,
        details: { rules_count: rules.length },
      });

      res.json(data);
    } catch (err) {
      next(err);
    }
  }
);

router.get("/:driveId/policies", async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("global_policies")
      .select("*")
      .eq("drive_id", req.params.driveId)
      .single();

    if (error && error.code !== "PGRST116") throw error;

    res.json(
      data || {
        drive_id: req.params.driveId,
        enforce_one_offer_per_student: true,
        block_dream_reapplication: false,
        auto_freeze_eligibility: true,
      }
    );
  } catch (err) {
    next(err);
  }
});

router.put(
  "/:driveId/policies",
  requireRole("admin", "tnp_officer"),
  validate(globalPolicySchema),
  async (req, res, next) => {
    try {
      const { data, error } = await supabase
        .from("global_policies")
        .upsert(
          { drive_id: req.params.driveId, ...req.body },
          { onConflict: "drive_id" }
        )
        .select()
        .single();

      if (error) throw error;
      res.json(data);
    } catch (err) {
      next(err);
    }
  }
);

router.get("/:driveId/evaluate", async (req, res, next) => {
  try {
    const driveId = req.params.driveId;

    const [rulesRes, policiesRes, studentsRes, offersRes] = await Promise.all([
      supabase
        .from("eligibility_rules")
        .select("*")
        .eq("drive_id", driveId)
        .order("position"),
      supabase
        .from("global_policies")
        .select("*")
        .eq("drive_id", driveId)
        .single(),
      supabase.from("students").select("*").eq("is_registered", true),
      supabase
        .from("offers")
        .select("student_id, status")
        .eq("drive_id", driveId),
    ]);

    if (rulesRes.error) throw rulesRes.error;
    if (studentsRes.error) throw studentsRes.error;

    const rules = rulesRes.data || [];
    const policies = policiesRes.data || {
      enforce_one_offer_per_student: true,
      block_dream_reapplication: false,
      auto_freeze_eligibility: true,
    };
    const students = studentsRes.data || [];
    const studentOffers = offersRes.data || [];

    const result = evaluateEligibility(rules, policies, students, studentOffers);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
