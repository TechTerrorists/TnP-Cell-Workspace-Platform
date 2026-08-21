const { Router } = require("express");
const { supabase } = require("../config/supabase");
const { auth, requireRole } = require("../middleware/auth");
const { validate } = require("../middleware/validate");
const { studentSchema, studentQuerySchema } = require("../schemas/student");

const router = Router();
router.use(auth);

router.get("/", async (req, res, next) => {
  try {
    const query = studentQuerySchema.parse(req.query);
    const { department_id, academic_year_id, search, page, limit } = query;
    const offset = (page - 1) * limit;

    let qb = supabase
      .from("students")
      .select("*, departments(name)", { count: "exact" });

    if (department_id) qb = qb.eq("department_id", department_id);
    if (academic_year_id) qb = qb.eq("academic_year_id", academic_year_id);
    if (search) qb = qb.or(`name.ilike.%${search}%,roll_number.ilike.%${search}%`);

    const { data, count, error } = await qb
      .order("name")
      .range(offset, offset + limit - 1);

    if (error) throw error;

    res.json({
      students: data,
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
      .from("students")
      .select("*, departments(name)")
      .eq("id", req.params.id)
      .single();

    if (error || !data) {
      return res.status(404).json({ error: "Student not found" });
    }

    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.post("/", requireRole("admin"), validate(studentSchema), async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("students")
      .insert(req.body)
      .select()
      .single();

    if (error) throw error;
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
});

router.put("/:id", requireRole("admin"), validate(studentSchema), async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("students")
      .update(req.body)
      .eq("id", req.params.id)
      .select()
      .single();

    if (error) throw error;
    if (!data) return res.status(404).json({ error: "Student not found" });
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", requireRole("admin"), async (req, res, next) => {
  try {
    const { error } = await supabase
      .from("students")
      .delete()
      .eq("id", req.params.id);

    if (error) throw error;
    res.json({ message: "Student deleted" });
  } catch (err) {
    next(err);
  }
});

router.get("/:id/offers", async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("offers")
      .select("*, drives(role_title, companies(name))")
      .eq("student_id", req.params.id)
      .order("created_at", { ascending: false });

    if (error) throw error;
    res.json(data);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
