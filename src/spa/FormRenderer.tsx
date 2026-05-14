import React, { useState } from "react";
import FieldWidgets from "./FieldWidgets";

interface Props {
  schema: Record<string, unknown>;
  onSubmit: (data: Record<string, unknown>) => void;
}

const FormRenderer: React.FC<Props> = ({ schema, onSubmit }) => {
  const [data, setData] = useState<Record<string, unknown>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  const properties = (schema.properties as Record<string, Record<string, unknown>>) ?? {};
  const required = (schema.required as string[]) ?? [];

  const handleChange = (key: string, value: unknown) => {
    setData((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};
    for (const key of required) {
      if (data[key] === undefined || data[key] === "" || data[key] === null) {
        nextErrors[key] = "This field is required";
      }
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) {
      onSubmit(data);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {Object.entries(properties).map(([key, fieldSchema]) => (
        <div key={key} style={{ marginBottom: 16 }}>
          <FieldWidgets
            name={key}
            schema={fieldSchema}
            value={data[key]}
            onChange={(val) => handleChange(key, val)}
            error={errors[key]}
            required={required.includes(key)}
          />
        </div>
      ))}

      <button
        type="submit"
        style={{
          padding: "10px 16px",
          borderRadius: 6,
          border: "none",
          background: "#0066cc",
          color: "white",
          cursor: "pointer",
          fontSize: 14,
        }}
      >
        Submit
      </button>
    </form>
  );
};

export default FormRenderer;
