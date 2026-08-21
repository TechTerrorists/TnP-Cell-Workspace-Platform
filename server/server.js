require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { errorHandler } = require("./src/middleware/errorHandler");

const authRoutes = require("./src/routes/auth");
const studentRoutes = require("./src/routes/students");
const companyRoutes = require("./src/routes/companies");
const driveRoutes = require("./src/routes/drives");
const offerRoutes = require("./src/routes/offers");
const eligibilityRoutes = require("./src/routes/eligibility");
const dashboardRoutes = require("./src/routes/dashboard");
const reportRoutes = require("./src/routes/reports");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use("/api/auth", authRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/companies", companyRoutes);
app.use("/api/drives", driveRoutes);
app.use("/api/offers", offerRoutes);
app.use("/api/eligibility", eligibilityRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/reports", reportRoutes);

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
