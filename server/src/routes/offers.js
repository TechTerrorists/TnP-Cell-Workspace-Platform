const { Router } = require("express");
const { supabase } = require("../config/supabase");
const { auth, requireRole } = require("../middleware/auth");
const { validate } = require("../middleware/validate");
const { offerSchema, offerResolveSchema, offerQuerySchema } = require("../schemas/offer");
const {
  detectConflicts,
  resolveConflict,
  simulateResolution,
} = require("../utils/offerResolver");

const router = Router();
router.use(auth);

router.get("/", async (req, res, next) => {
  try {
    const query = offerQuerySchema.parse(req.query);
    const { drive_id, student_id, status, page, limit } = query;
    const offset = (page - 1) * limit;

    let qb = supabase
      .from("offers")
      .select(
        "*, students(name, roll_number), drives(role_title, companies(name), offer_tiers(name))",
        { count: "exact" }
      );

    if (drive_id) qb = qb.eq("drive_id", drive_id);
    if (student_id) qb = qb.eq("student_id", student_id);
    if (status) qb = qb.eq("status", status);

    const { data, count, error } = await qb
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;

    res.json({
      offers: data,
      pagination: { page, limit, total: count, total_pages: Math.ceil(count / limit) },
    });
  } catch (err) {
    next(err);
  }
});

router.get("/pending", async (req, res, next) => {
  try {
    const { data: offers, error } = await supabase
      .from("offers")
      .select(
        "*, students(name, roll_number), drives(role_title, companies(name), offer_tiers(name))"
      )
      .in("status", ["pending", "conflict"]);

    if (error) throw error;

    const formatted = offers.map((o) => ({
      id: o.id,
      student_name: o.students?.name,
      roll_number: o.students?.roll_number,
      tier: o.drives?.offer_tiers?.name,
      ctc_lpa: o.ctc_lpa,
      status: o.status,
      resolution: o.resolution,
      company: o.drives?.companies?.name,
      role: o.drives?.role_title,
    }));

    res.json(formatted);
  } catch (err) {
    next(err);
  }
});

router.get("/stats", async (req, res, next) => {
  try {
    const { data: allOffers, error } = await supabase
      .from("offers")
      .select("id, status, drive_id, drives(offer_tiers(name))");

    if (error) throw error;

    const totalConflicts = allOffers.filter((o) => o.status === "conflict").length;
    const pendingAction = allOffers.filter((o) => o.status === "pending").length;

    res.json({
      total_conflicts: totalConflicts,
      auto_resolvable: Math.max(0, totalConflicts - pendingAction),
      pending_action: pendingAction,
    });
  } catch (err) {
    next(err);
  }
});

router.get("/deadlines", async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("drives")
      .select("id, deadline, status, companies(name), offer_tiers(name)")
      .not("deadline", "is", null)
      .gte("deadline", new Date().toISOString())
      .order("deadline")
      .limit(10);

    if (error) throw error;

    const deadlines = data.map((d) => {
      const now = new Date();
      const deadline = new Date(d.deadline);
      const hoursLeft = Math.round((deadline - now) / (1000 * 60 * 60));

      return {
        drive_id: d.id,
        company: d.companies?.name,
        tier: d.offer_tiers?.name,
        deadline: d.deadline,
        hours_remaining: hoursLeft,
        urgency: hoursLeft <= 24 ? "critical" : hoursLeft <= 72 ? "warning" : "normal",
      };
    });

    res.json(deadlines);
  } catch (err) {
    next(err);
  }
});

router.post("/", requireRole("admin", "tnp_officer"), validate(offerSchema), async (req, res, next) => {
  try {
    const { data: existing, error: fetchError } = await supabase
      .from("offers")
      .select("id, drive_id, status")
      .eq("student_id", req.body.student_id)
      .eq("drive_id", req.body.drive_id)
      .single();

    if (existing) {
      return res.status(409).json({ error: "Offer already exists for this student and drive" });
    }

    const { data: studentOffers } = await supabase
      .from("offers")
      .select("id, drive_id, status, drives(offer_tiers(name))")
      .eq("student_id", req.body.student_id)
      .in("status", ["pending", "accepted"]);

    const hasConflict = studentOffers && studentOffers.length > 0;

    const { data, error } = await supabase
      .from("offers")
      .insert({
        ...req.body,
        status: hasConflict ? "conflict" : "pending",
      })
      .select()
      .single();

    if (error) throw error;
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
});

router.put(
  "/:id/resolve",
  requireRole("admin", "tnp_officer"),
  validate(offerResolveSchema),
  async (req, res, next) => {
    try {
      const { resolution, status } = req.body;

      const { data, error } = await supabase
        .from("offers")
        .update({ status, resolution })
        .eq("id", req.params.id)
        .select()
        .single();

      if (error) throw error;
      if (!data) return res.status(404).json({ error: "Offer not found" });
      res.json(data);
    } catch (err) {
      next(err);
    }
  }
);

router.post("/simulate", async (req, res, next) => {
  try {
    const { student_id } = req.body;
    if (!student_id) {
      return res.status(400).json({ error: "student_id is required" });
    }

    const { data: offers, error } = await supabase
      .from("offers")
      .select("*, drives(offer_tiers(name))")
      .eq("student_id", student_id)
      .in("status", ["pending", "conflict"]);

    if (error) throw error;

    const formatted = offers.map((o) => ({
      id: o.id,
      company: o.drives?.companies?.name,
      tier_name: o.drives?.offer_tiers?.name,
      ctc_lpa: o.ctc_lpa,
      status: o.status,
    }));

    const simulation = simulateResolution(formatted);
    res.json({ student_id, offers: simulation });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
