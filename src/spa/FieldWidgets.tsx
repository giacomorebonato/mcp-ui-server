import React from "react";

interface FieldProps {
  name: string;
  schema: Record<string, unknown>;
  value: unknown;
  onChange: (value: unknown) => void;
  error?: string;
  required?: boolean;
}

const FieldWidgets: React.FC<FieldProps> = ({
  name,
  schema,
  value,
  onChange,
  error,
  required,
}) => {
  const title = (schema.title as string) ?? name;
  const description = schema.description as string | undefined;
  const type = schema.type as string;
  const format = schema.format as string | undefined;
  const widget = (schema["x-widget"] as string) ?? format;
  const enumValues = schema.enum as string[] | undefined;

  const labelStyle: React.CSSProperties = {
    display: "block",
    fontWeight: 500,
    marginBottom: 4,
    fontSize: 14,
  };
  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "8px 12px",
    borderRadius: 4,
    border: error ? "1px solid #cc0000" : "1px solid #ddd",
    fontSize: 14,
  };
  const errorStyle: React.CSSProperties = {
    color: "#cc0000",
    fontSize: 12,
    marginTop: 4,
  };

  const renderInput = () => {
    if (type === "boolean") {
      return (
        <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
          <input
            type="checkbox"
            checked={!!value}
            onChange={(e) => onChange(e.target.checked)}
          />
          <span>{title}</span>
        </label>
      );
    }

    if (enumValues) {
      return (
        <select
          value={(value as string) ?? ""}
          onChange={(e) => onChange(e.target.value)}
          style={inputStyle}
        >
          <option value="">-- Select --</option>
          {enumValues.map((opt) => (
            <option key={opt} value={opt}>{opt}</option>
          ))}
        </select>
      );
    }

    if (type === "number" || type === "integer") {
      if (widget === "range") {
        const min = schema.minimum as number;
        const max = schema.maximum as number;
        return (
          <div>
            <input
              type="range"
              min={min}
              max={max}
              value={(value as number) ?? min ?? 0}
              onChange={(e) => onChange(Number(e.target.value))}
              style={{ width: "100%" }}
            />
            <span style={{ fontSize: 12, color: "#666" }}>{String(value ?? min ?? 0)}</span>
          </div>
        );
      }
      return (
        <input
          type="number"
          value={(value as number) ?? ""}
          onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))}
          style={inputStyle}
        />
      );
    }

    if (type === "string" || !type) {
      if (widget === "color") {
        return (
          <input
            type="color"
            value={(value as string) ?? "#000000"}
            onChange={(e) => onChange(e.target.value)}
            style={{ ...inputStyle, height: 40, padding: 2 }}
          />
        );
      }
      if (widget === "textarea") {
        return (
          <textarea
            value={(value as string) ?? ""}
            onChange={(e) => onChange(e.target.value)}
            style={{ ...inputStyle, minHeight: 80, resize: "vertical" }}
          />
        );
      }
      if (format === "email") {
        return <input type="email" value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value)} style={inputStyle} />;
      }
      if (format === "uri") {
        return <input type="url" value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value)} style={inputStyle} />;
      }
      if (format === "date") {
        return <input type="date" value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value)} style={inputStyle} />;
      }
      if (format === "date-time") {
        return <input type="datetime-local" value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value)} style={inputStyle} />;
      }
      return <input type="text" value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value)} style={inputStyle} />;
    }

    if (type === "array") {
      const items = schema.items as Record<string, unknown> | undefined;
      const arr = (value as unknown[]) ?? [];

      const addItem = () => {
        const defaultVal = getDefaultValue(items);
        onChange([...arr, defaultVal]);
      };
      const removeItem = (idx: number) => {
        onChange(arr.filter((_, i) => i !== idx));
      };
      const updateItem = (idx: number, val: unknown) => {
        const next = [...arr];
        next[idx] = val;
        onChange(next);
      };

      return (
        <div>
          {arr.map((item, idx) => (
            <div key={idx} style={{ display: "flex", gap: 8, marginBottom: 8, alignItems: "flex-start" }}>
              <div style={{ flex: 1 }}>
                {items && items.type === "object" ? (
                  <div style={{ border: "1px solid #eee", borderRadius: 4, padding: 8 }}>
                    <FieldWidgets
                      name={`${name}[${idx}]`}
                      schema={items}
                      value={item}
                      onChange={(val) => updateItem(idx, val)}
                    />
                  </div>
                ) : (
                  <FieldWidgets
                    name={`${name}[${idx}]`}
                    schema={items ?? { type: "string" }}
                    value={item}
                    onChange={(val) => updateItem(idx, val)}
                  />
                )}
              </div>
              <button
                type="button"
                onClick={() => removeItem(idx)}
                style={{ padding: "6px 10px", borderRadius: 4, border: "1px solid #ddd", background: "#fee", color: "#c00", cursor: "pointer" }}
              >
                Remove
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={addItem}
            style={{ padding: "6px 12px", borderRadius: 4, border: "1px solid #ddd", background: "#f0f0f0", cursor: "pointer", fontSize: 13 }}
          >
            + Add
          </button>
        </div>
      );
    }

    if (type === "object") {
      const obj = (value as Record<string, unknown>) ?? {};
      const nestedProps = (schema.properties as Record<string, Record<string, unknown>>) ?? {};
      const nestedRequired = (schema.required as string[]) ?? [];

      const updateField = (key: string, val: unknown) => {
        onChange({ ...obj, [key]: val });
      };

      return (
        <div style={{ border: "1px solid #eee", borderRadius: 4, padding: 12 }}>
          {Object.entries(nestedProps).map(([key, fieldSchema]) => (
            <div key={key} style={{ marginBottom: 12 }}>
              <FieldWidgets
                name={key}
                schema={fieldSchema}
                value={obj[key]}
                onChange={(val) => updateField(key, val)}
                required={nestedRequired.includes(key)}
              />
            </div>
          ))}
        </div>
      );
    }

    return <input type="text" value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} style={inputStyle} />;
  };

  return (
    <div>
      <label style={labelStyle}>
        {title}
        {required && <span style={{ color: "#cc0000" }}> *</span>}
      </label>
      {description && (
        <p style={{ fontSize: 12, color: "#666", marginBottom: 4 }}>{description}</p>
      )}
      {renderInput()}
      {error && <span style={errorStyle}>{error}</span>}
    </div>
  );
};

function getDefaultValue(schema: Record<string, unknown> | undefined): unknown {
  if (!schema) return "";
  const type = schema.type as string;
  if (type === "boolean") return false;
  if (type === "number" || type === "integer") return 0;
  if (type === "array") return [];
  if (type === "object") return {};
  return "";
}

export default FieldWidgets;
