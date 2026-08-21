const { Router } = require("express");
const { supabase } = require("../config/supabase");
const { auth, requireRole } = require("../middleware/auth");
const { validate } = require("../middleware/validate");
const { driveSchema, driveStatusSchema, driveQuerySchema } = require("../schemas/drive");

const router = Router();
router.use(auth);

router.get("/", async (req, res, next) => {
  try {
    const query = driveQuerySchema.parse(req.query);
    const { status, academic_year_id, company_id, page, limit } = query;
    const offset = (page - 1) * limit;

    let qb = supabase
      .from("drives")
      .select("*, companies(name, logo_url), offer_tiers(name)", { count: "exact" });

    if (status) qb = qb.eq("status", status);
    if (academic_year_id) qb = qb.eq("academic_year_id", academic_year_id);
    if (company_id) qb = qb.eq("company_id", company_id);

    const { data, count, error } = await qb
      .order("drive_date", { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;

    res.json({
      drives: data,
      pagination: {
        page,
        limit,
        total: count,
        total_pages: Math.ceil(count / limit),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("drives")
      .select("*, companies(*), offer_tiers(*)")
      .eq("id", req.params.id)
      .single();

    if (error || !data) {
      return res.status(404).json({ error: "Drive not found" });
    }
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.post("/", requireRole("admin"), validate(driveSchema), async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("drives")
      .insert({ ...req.body, status: "draft" })
      .select()
      .single();

    if (error) throw error;
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
});

router.put("/:id", requireRole("admin"), validate(driveSchema), async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("drives")
      .update(req.body)
      .eq("id", req.params.id)
      .select()
      .single();

    if (error) throw error;
    if (!data) return res.status(404).json({ error: "Drive not found" });
    res.json(data);
  } catch (err) {
    next(err);
  }
});

const VALID_TRANSITIONS = {
  draft: ["registration_open"],
  registration_open: ["pre_placement_talk", "closed"],
  pre_placement_talk: ["interviews", "closed"],
  interviews: ["result_declared", "closed"],
  result_declared: ["closed"],
  closed: [],
};

router.put("/:id/status", requireRole("admin"), validate(driveStatusSchema), async (req, res, next) => {
  try {
    const { status: newStatus } = req.body;

    const { data: drive, error: fetchError } = await supabase
      .from("drives")
      .select("status")
      .eq("id", req.params.id)
      .single();

    if (fetchError || !drive) {
      return res.status(404).json({ error: "Drive not found" });
    }

    const allowed = VALID_TRANSITIONS[drive.status] || [];
    if (!allowed.includes(newStatus)) {
      return res.status(400).json({
        error: `Cannot transition from '${drive.status}' to '${newStatus}'. Allowed: ${allowed.join(", ") || "none"}`,
      });
    }

    const { data, error } = await supabase
      .from("drives")
      .update({ status: newStatus })
      .eq("id", req.params.id)
      .select()
      .single();

    if (error) throw error;
    res.json(data);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
