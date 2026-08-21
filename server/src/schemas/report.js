const { z } = require("zod");

const reportSchema = z.object({
  title: z.string().min(1),
  report_type: z.enum(["nirf", "internal", "recruiter"]),
  academic_year_id: z.string().uuid(),
  department_id: z.string().uuid().optional(),
  data: z.record(z.any()).optional(),
});

const reportQuerySchema = z.object({
  report_type: z.string().optional(),
  academic_year_id: z.string().uuid().optional(),
  department_id: z.string().uuid().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

module.exports = { reportSchema, reportQuerySchema };
