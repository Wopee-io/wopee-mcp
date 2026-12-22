import { z } from "zod";

const text = () => z.string().trim().min(1);

export const DEFAULT_CHECK_TIMEOUT_MS = 180_000;

export const WopeeCheckVisualInputSchema = z.object({
  runId: text().describe("The runId wopee_start_visual_run returned."),
  scenario: text().describe(
    "Scenario the screenshot belongs to, e.g. 'Checkout'. Checks with the same scenario name are grouped in the run.",
  ),
  step: text().describe(
    "Name of this screenshot within the scenario, e.g. 'Payment form'.",
  ),
  imagePath: text().describe(
    "Path of the PNG screenshot, absolute or relative to the workspace folder. Only files inside the workspace are read. The image is uploaded to Wopee.io.",
  ),
  trackName: text()
    .optional()
    .describe(
      "Which baseline the screenshot is compared with; default '<scenario>-<step>', as the Wopee.io SDKs build it. Use the same value on every run to compare with the same baseline.",
    ),
  baselineBranch: text()
    .optional()
    .describe(
      "Compare with this branch's baseline, e.g. 'main' for a feature branch (WOPEE_BASELINE_BRANCH_NAME). Default: the run's own branch.",
    ),
  os: text()
    .optional()
    .describe(
      "Operating system label (WOPEE_OS). A baseline is kept per os, browser, device and viewport.",
    ),
  browser: text().optional().describe("Browser label (WOPEE_BROWSER)."),
  device: text().optional().describe("Device label (WOPEE_DEVICE)."),
  viewport: text()
    .optional()
    .describe("Viewport label, e.g. '1280x720' (WOPEE_VIEWPORT)."),
  customTags: text()
    .optional()
    .describe("Free-form tags kept with the baseline (WOPEE_CUSTOM_TAGS)."),
  comment: text()
    .optional()
    .describe(
      "Comment shown with the screenshot in Commander (WOPEE_COMMENT).",
    ),
  tolerance: z
    .number()
    .min(0)
    .max(100)
    .optional()
    .describe(
      "Difference in percent of pixels allowed before the screenshot counts as changed. Default: none (any difference).",
    ),
  ignoreAreas: z
    .array(
      z.object({
        x: z.number().int().min(0),
        y: z.number().int().min(0),
        width: z.number().int().min(1),
        height: z.number().int().min(1),
      }),
    )
    .optional()
    .describe(
      "Rectangles in pixels left out of the comparison, e.g. a clock or an ad.",
    ),
  htmlPath: text()
    .optional()
    .describe(
      "Path of the page's HTML saved next to the screenshot (WOPEE_COLLECT_PAGE_CONTENT), inside the workspace. Uploaded to Wopee.io with the image.",
    ),
  timeoutMs: z
    .number()
    .int()
    .min(10_000)
    .max(300_000)
    .optional()
    .describe(
      `How long to wait for the comparison, in milliseconds; default ${DEFAULT_CHECK_TIMEOUT_MS} (WOPEE_API_TIMEOUT_MS).`,
    ),
});

export type WopeeCheckVisualInput = z.infer<typeof WopeeCheckVisualInputSchema>;

/** Over a remote connection the server cannot read the files, so the check names an upload. */
export const WopeeCheckVisualRemoteInputSchema = WopeeCheckVisualInputSchema.omit({
  imagePath: true,
  htmlPath: true,
}).extend({
  index: z
    .number()
    .int()
    .min(1)
    .max(999)
    .describe(
      "The index the PNG was uploaded to in this run: 3 for <url>/3.png. Upload the file before this call, with the command wopee_start_visual_run returned. A new upload to the same index replaces the file.",
    ),
  withHtml: z
    .boolean()
    .optional()
    .describe(
      "Also keep the page's HTML, uploaded to the same index as <url>/<index>.html (WOPEE_COLLECT_PAGE_CONTENT). Default false.",
    ),
});

export type WopeeCheckVisualRemoteInput = z.infer<
  typeof WopeeCheckVisualRemoteInputSchema
>;
