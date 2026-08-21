const { Router } = require("express");
const { supabase } = require("../config/supabase");
const { auth, requireRole } = require("../middleware/auth");
const { validate } = require("../middleware/validate");
const { reportSchema, reportQuerySchema } = require("../schemas/report");

const router = Router();
router.use(auth);

router.get("/", async (req, res, next) => {
  try {
    const query = reportQuerySchema.parse(req.query);
    const { report_type, academic_year_id, department_id, page, limit } = query;
    const offset = (page - 1) * limit;

    let qb = supabase
      .from("reports")
      .select("*, users(full_name), academic_years(label), departments(name)", {
        count: "exact",
      });

    if (report_type) qb = qb.eq("report_type", report_type);
    if (academic_year_id) qb = qb.eq("academic_year_id", academic_year_id);
    if (department_id) qb = qb.eq("department_id", department_id);

    const { data, count, error } = await qb
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;

    res.json({
      reports: data,
      pagination: { page, limit, total: count, total_pages: Math.ceil(count / limit) },
    });
  } catch (err) {
    next(err);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("reports")
      .select("*, users(full_name), academic_years(label), departments(name)")
      .eq("id", req.params.id)
      .single();

    if (error || !data) {
      return res.status(404).json({ error: "Report not found" });
    }
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.post(
  "/",
  requireRole("admin", "tnp_officer"),
  validate(reportSchema),
  async (req, res, next) => {
    try {
      const { data, error } = await supabase
        .from("reports")
        .insert({ ...req.body, created_by: req.user.id, status: "draft" })
        .select()
        .single();

      if (error) throw error;
      res.status(201).json(data);
    } catch (err) {
      next(err);
    }
  }
);

router.put(
  "/:id",
  requireRole("admin", "tnp_officer"),
  validate(reportSchema),
  async (req, res, next) => {
    try {
      const { data, error } = await supabase
        .from("reports")
        .update({ ...req.body, updated_at: new Date().toISOString() })
        .eq("id", req.params.id)
        .select()
        .single();

      if (error) throw error;
      if (!data) return res.status(404).json({ error: "Report not found" });
      res.json(data);
    } catch (err) {
      next(err);
    }
  }
);

router.post("/:id/generate", requireRole("admin"), async (req, res, next) => {
  try {
    const { data: report, error: fetchError } = await supabase
      .from("reports")
      .select("*, academic_years(label)")
      .eq("id", req.params.id)
      .single();

    if (fetchError || !report) {
      return res.status(404).json({ error: "Report not found" });
    }

    const yearLabel = report.academic_years?.label || "";

    let placementData = {};
    if (report.report_type === "nirf") {
      const { data: students } = await supabase
        .from("students")
        .select("id")
        .eq("academic_year_id", report.academic_year_id);

      const { data: placed } = await supabase
        .from("offers")
        .select("student_id, ctc_lpa")
        .in("status", ["accepted", "locked"]);

      const placedIds = new Set(placed?.map((o) => o.student_id) || []);
      const total = students?.length || 0;
      const totalPlaced = students?.filter((s) => placedIds.has(s.id)).length || 0;
      const ctcs = placed?.map((o) => o.ctc_lpa).filter(Boolean) || [];
      const medianCTC =
        ctcs.length > 0
          ? ctcs.sort((a, b) => a - b)[Math.floor(ctcs.length / 2)]
          : 0;

      placementData = {
        total_students_graduating: total,
        total_placed: totalPlaced,
        placement_percent: total > 0 ? Math.round((totalPlaced / total) * 1000) / 10 : 0,
        median_salary_inr: medianCTC * 100000,
      };
    }

    const updatedData = { ...report.data, ...placementData, generated_at: new Date().toISOString() };

    const { data, error } = await supabase
      .from("reports")
      .update({ data: updatedData, status: "final", updated_at: new Date().toISOString() })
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
