const { z } = require("zod");

const eligibilityRuleSchema = z.object({
  field_name: z.enum(["cgpa", "active_backlogs", "branch"]),
  operator: z.enum([">=", ">", "<=", "<", "=", "IN", "NOT IN"]),
  value: z.union([z.number(), z.string(), z.array(z.string())]),
  position: z.number().int().min(0).optional(),
});

const eligibilityRulesBatchSchema = z.object({
  rules: z.array(eligibilityRuleSchema).min(1),
});

const globalPolicySchema = z.object({
  enforce_one_offer_per_student: z.boolean().optional(),
  block_dream_reapplication: z.boolean().optional(),
  auto_freeze_eligibility: z.boolean().optional(),
});

module.exports = { eligibilityRuleSchema, eligibilityRulesBatchSchema, globalPolicySchema };
