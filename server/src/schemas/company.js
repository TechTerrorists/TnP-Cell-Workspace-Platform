const { z } = require("zod");

const companySchema = z.object({
  name: z.string().min(1),
  logo_url: z.string().url().optional(),
});

module.exports = { companySchema };
