import * as z from "zod";

// Zod schema for the render_form tool input
export const RenderFormInputSchema = z.object({
  schema: z.record(z.unknown()),
  uiOptions: z
    .object({
      title: z.string().optional(),
      description: z.string().optional(),
      submitLabel: z.string().optional(),
      cancelLabel: z.string().optional(),
      timeout: z.number().optional(),
    })
    .optional(),
});

export type RenderFormInput = z.infer<typeof RenderFormInputSchema>;

// Validate submitted form data against the original JSON Schema
// We convert JSON Schema to Zod for validation
export function validateSubmission(
  data: unknown,
  jsonSchema: object
): { success: true; data: Record<string, unknown> } | { success: false; errors: string[] } {
  try {
    const zodSchema = z.fromJSONSchema(jsonSchema);
    const result = zodSchema.parse(data);
    return { success: true, data: result as Record<string, unknown> };
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errors = error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`);
      return { success: false, errors };
    }
    return { success: false, errors: [String(error)] };
  }
}
