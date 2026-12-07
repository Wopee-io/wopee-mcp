import { z } from "zod";

export const WopeeCreateBlankSuiteInputSchema = z.object({
  name: z
    .string()
    .trim()
    .max(100)
    .optional()
    .describe(
      'Optional name for the new analysis, as Commander shows it (up to 100 characters), e.g. "mobile-agent · Android". Omit it for the default "Analysis - A0xx".',
    ),
});

export type WopeeCreateBlankSuiteInput = z.infer<
  typeof WopeeCreateBlankSuiteInputSchema
>;
