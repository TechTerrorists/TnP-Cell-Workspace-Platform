const { z } = require("zod");

const driveSchema = z.object({
  company_id: z.string().uuid(),
  role_title: z.string().min(1),
  tier_id: z.string().uuid(),
  academic_year_id: z.string().uuid(),
  drive_date: z.string().optional(),
  deadline: z.string().datetime().optional(),
});

const driveStatusSchema = z.object({
  status: z.enum([
    "draft",
    "registration_open",
    "pre_placement_talk",
    "interviews",
    "result_declared",
    "closed",
  ]),
});

const driveQuerySchema = z.object({
  status: z.string().optional(),
  academic_year_id: z.string().uuid().optional(),
  company_id: z.string().uuid().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

module.exports = { driveSchema, driveStatusSchema, driveQuerySchema };
