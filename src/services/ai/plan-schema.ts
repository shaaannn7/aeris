import { z } from "zod";

export const StructuredPlanActionSchema = z.object({
  id: z.string().min(1),
  section: z.enum(["routine", "hacks", "alternatives"]),
  title: z.string().min(3).max(160),
  description: z.string().min(8).max(420),
  reason: z.string().min(6).max(260),
});

export const StructuredDailyPlanOutputSchema = z.object({
  headline: z.string().min(4).max(160),
  summary: z.string().min(10).max(400),
  airAdvisory: z.string().min(6).max(260),
  actions: z.array(StructuredPlanActionSchema).min(3).max(12),
});

export type StructuredDailyPlanOutput = z.infer<typeof StructuredDailyPlanOutputSchema>;

export const StructuredChatReplySchema = z.object({
  urgency: z.enum(["normal", "seek_medical_care"]),
  reply: z.string().min(10).max(1400),
  actionBullets: z.array(z.string().min(3).max(200)).max(5).default([]),
});

export type StructuredChatReply = z.infer<typeof StructuredChatReplySchema>;

/**
 * Red-flag clinical symptoms requiring urgent medical attention BEFORE any environmental advice.
 */
export const URGENT_SYMPTOM_REGEX =
  /\b(breathless|breathlessness|shortness of breath|short of breath|can'?t breathe|cannot breathe|difficulty breathing|trouble breathing|chest pain|chest tightness|bluish lips|blue lips|cyanosis|severe wheez\w*|wheezing badly|gasping|fainting|unresponsive|अस्थमा अटैक|साँस फूल|सांस फूल|साँस नहीं|सीने में दर्द|होंठ नीले)\b/i;

export function containsUrgentSymptoms(text: string): boolean {
  return URGENT_SYMPTOM_REGEX.test(text);
}

/**
 * Detects whether a user asks about houseplants as indoor air purifiers.
 */
export const HOUSEPLANT_QUERY_REGEX =
  /\b(houseplants?|house plants?|indoor plants?|potted plants?|snake plants?|money plants?|areca palms?|spider plants?|peace lil(?:y|ies)|plants clean|plants purify|पौधे हवा)\b/i;

export function mentionsHouseplantPurifiers(text: string): boolean {
  return HOUSEPLANT_QUERY_REGEX.test(text);
}
