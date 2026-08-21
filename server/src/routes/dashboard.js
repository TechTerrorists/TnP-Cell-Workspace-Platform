const { Router } = require("express");
const { supabase } = require("../config/supabase");
const { auth } = require("../middleware/auth");

const router = Router();
router.use(auth);

router.get("/stats", async (req, res, next) => {
  try {
    const { data: students, error: studentsError } = await supabase
      .from("students")
      .select("id, department_id, departments(name)")
      .eq("is_registered", true);

    if (studentsError) throw studentsError;

    const { data: offers, error: offersError } = await supabase
      .from("offers")
      .select("id, ctc_lpa, status, drives(offer_tiers(name))")
      .in("status", ["accepted", "locked"]);

    if (offersError) throw offersError;

    const { data: allDrives, error: drivesError } = await supabase
      .from("drives")
      .select("id, status")
      .eq("is_active", true);

    if (drivesError) throw drivesError;

    const placedStudentIds = new Set(offers.map((o) => o.student_id));
    const totalStudents = students.length;
    const totalPlaced = placedStudentIds.size;
    const placementPercent =
      totalStudents > 0 ? Math.round((totalPlaced / totalStudents) * 100) : 0;

    const ctcValues = offers.map((o) => o.ctc_lpa).filter(Boolean);
    const highestCTC = ctcValues.length > 0 ? Math.max(...ctcValues) : 0;
    const medianCTC =
      ctcValues.length > 0
        ? ctcValues.sort((a, b) => a - b)[Math.floor(ctcValues.length / 2)]
        : 0;

    const activeDrives = allDrives.filter(
      (d) => d.status !== "draft" && d.status !== "closed"
    ).length;

    const pendingOffers = offers.filter((o) => o.status === "pending").length;

    res.json({
      total_students: totalStudents,
      total_placed: totalPlaced,
      placement_percent: placementPercent,
      highest_ctc_lpa: highestCTC,
      median_ctc_lpa: medianCTC,
      active_drives: activeDrives,
      pending_offers: pendingOffers,
    });
  } catch (err) {
    next(err);
  }
});

router.get("/drives/live", async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("drives")
      .select("id, role_title, status, companies(name, logo_url), offer_tiers(name)")
      .not("status", "in", '("draft","closed")')
      .order("created_at", { ascending: false })
      .limit(10);

    if (error) throw error;

    const formatted = data.map((d) => ({
      id: d.id,
      company: d.companies?.name,
      role: d.role_title,
      status: d.status,
      tier: d.offer_tiers?.name,
    }));

    res.json(formatted);
  } catch (err) {
    next(err);
  }
});

router.get("/offers/recent", async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("offers")
      .select("id, ctc_lpa, status, students(name), drives(companies(name))")
      .in("status", ["accepted", "locked"])
      .order("created_at", { ascending: false })
      .limit(10);

    if (error) throw error;

    const formatted = data.map((o) => ({
      id: o.id,
      student_name: o.students?.name,
      company: o.drives?.companies?.name,
      ctc_lpa: o.ctc_lpa,
      status: o.status,
    }));

    res.json(formatted);
  } catch (err) {
    next(err);
  }
});

router.get("/branch-snapshot", async (req, res, next) => {
  try {
    const { data: students, error: sErr } = await supabase
      .from("students")
      .select("id, department_id, departments(name)")
      .eq("is_registered", true);

    if (sErr) throw sErr;

    const { data: placedOffers, error: oErr } = await supabase
      .from("offers")
      .select("student_id")
      .in("status", ["accepted", "locked"]);

    if (oErr) throw oErr;

    const placedIds = new Set(placedOffers.map((o) => o.student_id));

    const branchMap = {};
    for (const s of students) {
      const dept = s.departments?.name || "Unknown";
      if (!branchMap[dept]) branchMap[dept] = { total: 0, placed: 0 };
      branchMap[dept].total++;
      if (placedIds.has(s.id)) branchMap[dept].placed++;
    }

    const snapshot = Object.entries(branchMap).map(([branch, counts]) => ({
      branch,
      placed: counts.placed,
      total: counts.total,
      placement_percent:
        counts.total > 0 ? Math.round((counts.placed / counts.total) * 100) : 0,
    }));

    res.json(snapshot);
  } catch (err) {
    next(err);
  }
});

router.get("/trends", async (req, res, next) => {
  try {
    const months = [
      "Jan", "Feb", "Mar", "Apr", "May", "Jun",
      "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
    ];

    const { data, error } = await supabase
      .from("offers")
      .select("id, created_at")
      .in("status", ["accepted", "locked"]);

    if (error) throw error;

    const monthlyCounts = months.map((month, i) => {
      const count = data.filter((o) => {
        const d = new Date(o.created_at);
        return d.getMonth() === i;
      }).length;
      return { month, count };
    });

    const maxCount = Math.max(...monthlyCounts.map((m) => m.count), 1);
    const trends = monthlyCounts.map((m) => ({
      ...m,
      height_percent: Math.round((m.count / maxCount) * 100),
    }));

    res.json(trends);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
