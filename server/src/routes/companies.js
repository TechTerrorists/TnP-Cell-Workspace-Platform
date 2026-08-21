const { Router } = require("express");
const { supabase } = require("../config/supabase");
const { auth, requireRole } = require("../middleware/auth");
const { validate } = require("../middleware/validate");
const { companySchema } = require("../schemas/company");

const router = Router();
router.use(auth);

router.get("/", async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("companies")
      .select("*")
      .order("name");

    if (error) throw error;
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("companies")
      .select("*")
      .eq("id", req.params.id)
      .single();

    if (error || !data) {
      return res.status(404).json({ error: "Company not found" });
    }
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.post("/", requireRole("admin"), validate(companySchema), async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("companies")
      .insert(req.body)
      .select()
      .single();

    if (error) throw error;
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
});

router.put("/:id", requireRole("admin"), validate(companySchema), async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("companies")
      .update(req.body)
      .eq("id", req.params.id)
      .select()
      .single();

    if (error) throw error;
    if (!data) return res.status(404).json({ error: "Company not found" });
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", requireRole("admin"), async (req, res, next) => {
  try {
    const { error } = await supabase
      .from("companies")
      .delete()
      .eq("id", req.params.id);

    if (error) throw error;
    res.json({ message: "Company deleted" });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
