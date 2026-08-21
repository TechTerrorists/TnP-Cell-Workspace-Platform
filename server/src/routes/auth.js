const { Router } = require("express");
const { supabase, supabaseAdmin } = require("../config/supabase");
const { validate } = require("../middleware/validate");
const { auth } = require("../middleware/auth");
const { registerSchema, loginSchema } = require("../schemas/auth");

const router = Router();

router.post("/register", validate(registerSchema), async (req, res, next) => {
  try {
    const { email, password, full_name, role } = req.body;

    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name, role },
    });

    if (authError) throw Object.assign(authError, { status: 400 });

    await supabaseAdmin.from("users").insert({
      id: authData.user.id,
      email,
      full_name,
      role,
    });

    res.status(201).json({
      user: {
        id: authData.user.id,
        email,
        full_name,
        role,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post("/login", validate(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const { data: profile } = await supabase
      .from("users")
      .select("*")
      .eq("id", data.user.id)
      .single();

    res.json({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
      user: profile || {
        id: data.user.id,
        email: data.user.email,
        full_name: data.user.user_metadata?.full_name,
        role: data.user.user_metadata?.role,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post("/logout", auth, async (req, res, next) => {
  try {
    const { error } = await supabase.auth.admin.signOut(req.token);
    if (error) throw error;
    res.json({ message: "Logged out successfully" });
  } catch (err) {
    next(err);
  }
});

router.get("/me", auth, async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("users")
      .select("*")
      .eq("id", req.user.id)
      .single();

    if (error || !data) {
      return res.json({
        id: req.user.id,
        email: req.user.email,
        full_name: req.user.user_metadata?.full_name,
        role: req.user.user_metadata?.role,
      });
    }

    res.json(data);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
