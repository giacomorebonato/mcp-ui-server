import React, { useState, useEffect, useCallback } from "react";
import FormRenderer from "./FormRenderer";

interface FormData {
  schema: Record<string, unknown>;
  uiOptions: {
    title?: string;
    description?: string;
    submitLabel?: string;
    cancelLabel?: string;
  };
}

const App: React.FC = () => {
  const [formData, setFormData] = useState<FormData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const formId = window.location.pathname.slice(1);

  useEffect(() => {
    fetch(`/api/form/${formId}`)
      .then(async (res) => {
        if (res.status === 410) {
          throw new Error("Form has expired. Please request a new form.");
        }
        if (!res.ok) throw new Error(`Failed to load form: ${res.status}`);
        return res.json();
      })
      .then((data) => {
        setFormData(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [formId]);

  useEffect(() => {
    const handleBeforeUnload = () => {
      navigator.sendBeacon(
        `/api/form/${formId}`,
        JSON.stringify({ action: "cancel" })
      );
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [formId]);

  const handleSubmit = useCallback(
    async (data: Record<string, unknown>) => {
      setSubmitting(true);
      try {
        const res = await fetch(`/api/form/${formId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ data }),
        });

        if (!res.ok) {
          const body = await res.json();
          throw new Error(body.errors?.join("\n") || "Submission failed");
        }

        window.close();
        document.body.innerHTML = `
          <div style="text-align:center;padding:40px;font-family:sans-serif;">
            <h2>Form submitted ✓</h2>
            <p>You can close this tab.</p>
          </div>
        `;
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
        setSubmitting(false);
      }
    },
    [formId]
  );

  const handleCancel = useCallback(async () => {
    await fetch(`/api/form/${formId}`, { method: "DELETE" });
    window.close();
  }, [formId]);

  if (loading) {
    return (
      <div style={styles.container}>
        <p>Loading form...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={styles.container}>
        <div style={styles.errorBox}>
          <h3>Error</h3>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  if (!formData) return null;

  const { schema, uiOptions } = formData;

  return (
    <div style={styles.container}>
      <div style={styles.formCard}>
        <h1 style={styles.title}>{uiOptions.title ?? "Form Input Required"}</h1>
        {uiOptions.description && (
          <p style={styles.description}>{uiOptions.description}</p>
        )}

        <FormRenderer schema={schema} onSubmit={handleSubmit} />

        <div style={styles.buttonRow}>
          <button
            type="button"
            onClick={handleCancel}
            style={styles.cancelButton}
            disabled={submitting}
          >
            {uiOptions.cancelLabel ?? "Cancel"}
          </button>
        </div>
      </div>
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  container: {
    maxWidth: 600,
    margin: "0 auto",
    padding: 20,
  },
  formCard: {
    background: "white",
    borderRadius: 8,
    padding: 24,
    boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
  },
  title: {
    fontSize: 20,
    fontWeight: 600,
    marginBottom: 8,
  },
  description: {
    color: "#666",
    marginBottom: 20,
  },
  buttonRow: {
    display: "flex",
    gap: 12,
    marginTop: 20,
  },
  cancelButton: {
    padding: "10px 16px",
    borderRadius: 6,
    border: "1px solid #ddd",
    background: "#f5f5f5",
    cursor: "pointer",
  },
  errorBox: {
    background: "#fee",
    border: "1px solid #fcc",
    borderRadius: 6,
    padding: 16,
    color: "#c00",
  },
};

export default App;