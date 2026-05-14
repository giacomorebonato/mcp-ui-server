// Lightweight client-side validation from JSON Schema
export interface ValidationError {
  path: string;
  message: string;
}

export function validateData(data: Record<string, unknown>, schema: Record<string, unknown>): ValidationError[] {
  const errors: ValidationError[] = [];
  const properties = schema.properties as Record<string, Record<string, unknown>> | undefined;
  const required = (schema.required as string[]) ?? [];

  if (!properties) return errors;

  for (const key of required) {
    if (data[key] === undefined || data[key] === "" || data[key] === null) {
      errors.push({ path: key, message: "This field is required" });
    }
  }

  for (const [key, fieldSchema] of Object.entries(properties)) {
    const value = data[key];
    if (value === undefined || value === null) continue;

    const type = fieldSchema.type as string;

    if (type === "string" && typeof value !== "string") errors.push({ path: key, message: "Must be a string" });
    if (type === "number" && typeof value !== "number") errors.push({ path: key, message: "Must be a number" });
    if (type === "integer" && (!Number.isInteger(value))) errors.push({ path: key, message: "Must be an integer" });
    if (type === "boolean" && typeof value !== "boolean") errors.push({ path: key, message: "Must be a boolean" });
    if (type === "array" && !Array.isArray(value)) errors.push({ path: key, message: "Must be an array" });

    if (type === "string" && typeof value === "string") {
      const minLength = fieldSchema.minLength as number | undefined;
      const maxLength = fieldSchema.maxLength as number | undefined;
      const pattern = fieldSchema.pattern as string | undefined;

      if (minLength !== undefined && value.length < minLength) errors.push({ path: key, message: `Minimum length is ${minLength}` });
      if (maxLength !== undefined && value.length > maxLength) errors.push({ path: key, message: `Maximum length is ${maxLength}` });
      if (pattern && !new RegExp(pattern).test(value)) errors.push({ path: key, message: "Invalid format" });
    }

    if ((type === "number" || type === "integer") && typeof value === "number") {
      const minimum = fieldSchema.minimum as number | undefined;
      const maximum = fieldSchema.maximum as number | undefined;
      if (minimum !== undefined && value < minimum) errors.push({ path: key, message: `Minimum value is ${minimum}` });
      if (maximum !== undefined && value > maximum) errors.push({ path: key, message: `Maximum value is ${maximum}` });
    }

    if (type === "object" && typeof value === "object" && value !== null) {
      const nestedErrors = validateData(value as Record<string, unknown>, fieldSchema);
      for (const err of nestedErrors) errors.push({ path: `${key}.${err.path}`, message: err.message });
    }

    if (type === "array" && Array.isArray(value)) {
      const items = fieldSchema.items as Record<string, unknown> | undefined;
      if (items) {
        for (let i = 0; i < value.length; i++) {
          const itemErrors = validateData({ value: value[i] }, { properties: { value: items } });
          for (const err of itemErrors) errors.push({ path: `${key}[${i}]`, message: err.message });
        }
      }
    }
  }

  return errors;
}
