export type ApiValidationErrors = Record<string, string[]>;

export class ApiError extends Error {
  status: number;
  errors: ApiValidationErrors;
  data: unknown;

  constructor(message: string, status: number, errors: ApiValidationErrors = {}, data: unknown = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
    this.data = data;
  }
}

const RAW_API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

export const API_BASE_URL = RAW_API_BASE_URL.replace(/\/$/, "");

type RequestOptions = RequestInit & {
  token?: string | null;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function normalizeErrors(value: unknown): ApiValidationErrors {
  if (!isRecord(value)) return {};

  const errors: ApiValidationErrors = {};
  for (const [key, messages] of Object.entries(value)) {
    if (Array.isArray(messages)) {
      errors[key] = messages.filter((message): message is string => typeof message === "string");
    } else if (typeof messages === "string") {
      errors[key] = [messages];
    }
  }
  return errors;
}

function pickMessage(data: unknown, fallback: string): string {
  if (isRecord(data) && typeof data.message === "string" && data.message.trim()) {
    return data.message;
  }
  return fallback;
}

export function getFieldError(errors: ApiValidationErrors | undefined, field: string): string | undefined {
  const value = errors?.[field];
  if (!value || value.length === 0) return undefined;
  return value[0];
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { token, headers, body, ...rest } = options;
  const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;

  const requestHeaders = new Headers(headers);
  if (token) requestHeaders.set("Authorization", `Bearer ${token}`);
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  if (body !== undefined && !isFormData && !requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }
  if (!requestHeaders.has("Accept")) {
    requestHeaders.set("Accept", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...rest,
      method: rest.method ?? (body !== undefined ? "POST" : "GET"),
      headers: requestHeaders,
      body,
    });
  } catch {
    throw new ApiError(
      "Unable to reach the server. Check that the API is running and try again.",
      0,
    );
  }

  const contentType = response.headers.get("content-type") || "";
  const isJson = contentType.includes("application/json");
  const data: unknown = isJson ? await response.json().catch(() => null) : await response.text().catch(() => null);

  if (!response.ok) {
    const errors = isRecord(data) ? normalizeErrors(data.errors) : {};
    const message = pickMessage(data, response.statusText || "Request failed.");
    throw new ApiError(message, response.status, errors, data);
  }

  return data as T;
}

export type AuthUser = {
  id: number;
  name: string;
  email: string;
  employee_id?: string | null;
  department?: string | null;
  lang?: string | null;
  email_verified_at?: string | null;
  roles?: Array<{ name: string }>;
};

export type LoginResponse = {
  user: AuthUser;
  token: string;
};

export type RegisterResponse = {
  message: string;
  user: AuthUser;
};

export type RegisterPayload = {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
  employee_id?: string;
  department?: string;
  lang?: string;
};

export type StatusHistoryEntry = {
  id: number;
  intake_request_id: number;
  user_id?: number | null;
  old_status?: string | null;
  new_status: string;
  comment?: string | null;
  rework_target?: string | null;
  created_at: string;
  updated_at?: string;
  user?: {
    id: number;
    name: string;
    email?: string;
  } | null;
};

export type IntakeRequestItem = {
  id: number;
  user_id: number;
  title: string;
  problem_statement?: string;
  proposed_solution?: string;
  benefits_value?: string;
  stakeholders?: string;
  desired_delivery_date?: string | null;
  regulatory_requirement?: boolean;
  estimated_budget?: string | number | null;
  status: string;
  attachment_path?: string | null;
  project_type?: string | null;
  strategic_pillar?: string | null;
  created_at: string;
  updated_at: string;
  user?: AuthUser;
  pmoEnrichment?: unknown;
  scores?: unknown[];
  status_history?: StatusHistoryEntry[];
  statusHistory?: StatusHistoryEntry[];
};

export type ProjectType = "strategic" | "innovative" | "process_improvement" | "change_request";

export type IntakeRequestFormValues = {
  title: string;
  problem_statement: string;
  proposed_solution: string;
  benefits_value: string;
  stakeholders: string;
  desired_delivery_date: string;
  project_type: ProjectType | "";
  strategic_pillar: string;
  regulatory_requirement: boolean;
  estimated_budget: string;
  attachment: File | null;
};

export const initialIntakeRequestForm: IntakeRequestFormValues = {
  title: "",
  problem_statement: "",
  proposed_solution: "",
  benefits_value: "",
  stakeholders: "",
  desired_delivery_date: "",
  project_type: "",
  strategic_pillar: "",
  regulatory_requirement: false,
  estimated_budget: "",
  attachment: null,
};

export function login(payload: { email: string; password: string }) {
  return apiRequest<LoginResponse>("/api/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function register(payload: RegisterPayload) {
  return apiRequest<RegisterResponse>("/api/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getIntakeRequests(token: string) {
  return apiRequest<IntakeRequestItem[]>("/api/intake-requests", { token });
}

export function getIntakeRequest(id: string | number, token: string) {
  return apiRequest<IntakeRequestItem>(`/api/intake-requests/${id}`, { token });
}

export function createIntakeRequest(token: string, values: IntakeRequestFormValues) {
  const form = new FormData();
  form.append("title", values.title.trim());
  form.append("problem_statement", values.problem_statement.trim());
  form.append("proposed_solution", values.proposed_solution.trim());
  form.append("benefits_value", values.benefits_value.trim());
  form.append("stakeholders", values.stakeholders.trim());
  form.append("desired_delivery_date", values.desired_delivery_date);
  form.append("project_type", values.project_type);
  form.append("regulatory_requirement", values.regulatory_requirement ? "1" : "0");
  if (values.strategic_pillar.trim()) form.append("strategic_pillar", values.strategic_pillar.trim());
  if (values.estimated_budget.trim()) form.append("estimated_budget", values.estimated_budget.trim());
  if (values.attachment) form.append("attachment", values.attachment);

  return apiRequest<IntakeRequestItem>("/api/intake-requests", {
    method: "POST",
    token,
    body: form,
  });
}
