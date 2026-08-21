const { z } = require("zod");

const studentSchema = z.object({
  name: z.string().min(1),
  roll_number: z.string().min(1),
  department_id: z.string().uuid(),
  cgpa: z.number().min(0).max(10),
  active_backlogs: z.number().int().min(0).default(0),
  academic_year_id: z.string().uuid(),
  is_registered: z.boolean().default(true),
});

const studentQuerySchema = z.object({
  department_id: z.string().uuid().optional(),
  academic_year_id: z.string().uuid().optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

module.exports = { studentSchema, studentQuerySchema };
