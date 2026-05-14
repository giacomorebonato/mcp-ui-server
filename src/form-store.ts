export interface FormEntry {
  formId: string;
  schema: object;
  uiOptions: UIOptions;
  resolve: (value: FormResult) => void;
  reject: (reason?: Error) => void;
  createdAt: number;
}

export interface UIOptions {
  title?: string;
  description?: string;
  submitLabel?: string;
  cancelLabel?: string;
  timeout?: number;
}

export interface FormResult {
  action: "accept" | "cancel";
  data?: Record<string, unknown> | null;
  isError?: boolean;
}

const store = new Map<string, FormEntry>();

export function createFormEntry(
  schema: object,
  uiOptions: UIOptions
): { formId: string; promise: Promise<FormResult> } {
  const formId = crypto.randomUUID();
  let wrappedResolve!: (value: FormResult) => void;
  let wrappedReject!: (reason?: Error) => void;

  const promise = new Promise<FormResult>((resolve, reject) => {
    const entry: FormEntry = {
      formId,
      schema,
      uiOptions: {
        title: uiOptions.title ?? "Form Input Required",
        description: uiOptions.description,
        submitLabel: uiOptions.submitLabel ?? "Submit",
        cancelLabel: uiOptions.cancelLabel ?? "Cancel",
        timeout: (uiOptions.timeout ?? 300) * 1000,
      },
      resolve,
      reject,
      createdAt: Date.now(),
    };
    store.set(formId, entry);

    const timer = setTimeout(() => {
      const e = store.get(formId);
      if (e) {
        store.delete(formId);
        e.resolve({ action: "cancel", data: null, isError: true });
      }
    }, entry.uiOptions.timeout);

    wrappedResolve = (value: FormResult) => {
      clearTimeout(timer);
      store.delete(formId);
      resolve(value);
    };
    wrappedReject = (reason?: Error) => {
      clearTimeout(timer);
      store.delete(formId);
      reject(reason);
    };

    entry.resolve = wrappedResolve;
    entry.reject = wrappedReject;
  });

  return { formId, promise };
}

export function getFormEntry(formId: string): FormEntry | undefined {
  return store.get(formId);
}

export function deleteFormEntry(formId: string): boolean {
  return store.delete(formId);
}

export function getAllFormEntries(): FormEntry[] {
  return Array.from(store.values());
}