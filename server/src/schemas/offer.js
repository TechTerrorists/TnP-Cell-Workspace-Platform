const { z } = require("zod");

const offerSchema = z.object({
  student_id: z.string().uuid(),
  drive_id: z.string().uuid(),
  ctc_lpa: z.number().positive(),
});

const offerResolveSchema = z.object({
  resolution: z.string().min(1),
  status: z.enum(["accepted", "locked", "withdrawn"]),
});

const offerQuerySchema = z.object({
  drive_id: z.string().uuid().optional(),
  student_id: z.string().uuid().optional(),
  status: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

module.exports = { offerSchema, offerResolveSchema, offerQuerySchema };
