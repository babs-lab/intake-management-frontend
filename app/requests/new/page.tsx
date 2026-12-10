"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AppShell } from "../../components/app-shell";
import {
  ApiError,
  createIntakeRequest,
  getFieldError,
  initialIntakeRequestForm,
  type IntakeRequestFormValues,
} from "../../lib/api";
import { readSession } from "../../lib/session";

type FieldErrors = Record<string, string | undefined>;

const PROJECT_TYPES = [
  { value: "strategic", label: "Strategic" },
  { value: "innovative", label: "Innovative" },
  { value: "process_improvement", label: "Process improvement" },
  { value: "change_request", label: "Change request" },
] as const;

function validate(values: IntakeRequestFormValues): FieldErrors {
  const errors: FieldErrors = {};
  if (!values.title.trim()) errors.title = "Title is required.";
  if (!values.problem_statement.trim()) errors.problem_statement = "Problem statement is required.";
  if (!values.proposed_solution.trim()) errors.proposed_solution = "Proposed solution is required.";
  if (!values.benefits_value.trim()) errors.benefits_value = "Benefits / value is required.";
  if (!values.stakeholders.trim()) errors.stakeholders = "Stakeholders are required.";
  if (!values.desired_delivery_date) errors.desired_delivery_date = "Desired delivery date is required.";
  if (!values.project_type) errors.project_type = "Project type is required.";
  if (values.project_type === "strategic" && !values.strategic_pillar.trim()) {
    errors.strategic_pillar = "Strategic pillar is required when project type is Strategic.";
  }
  if (values.estimated_budget.trim()) {
    const n = Number(values.estimated_budget);
    if (Number.isNaN(n) || n < 0) errors.estimated_budget = "Estimated budget must be a number greater than or equal to 0.";
  }
  if (values.attachment) {
    const allowed = ["application/pdf", "image/png", "image/jpeg"];
    if (!allowed.includes(values.attachment.type)) {
      errors.attachment = "Attachment must be a PDF, PNG, JPG, or JPEG file.";
    } else if (values.attachment.size > 5 * 1024 * 1024) {
      errors.attachment = "Attachment must be 5 MB or smaller.";
    }
  }
  return errors;
}

function hasErrors(errors: FieldErrors): boolean {
  return Object.values(errors).some(Boolean);
}

function firstErrorKey(errors: FieldErrors): string | null {
  for (const [k, v] of Object.entries(errors)) {
    if (v) return k;
  }
  return null;
}

export default function NewRequestPage() {
  const router = useRouter();
  const [values, setValues] = useState<IntakeRequestFormValues>(initialIntakeRequestForm);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function setField<K extends keyof IntakeRequestFormValues>(key: K, value: IntakeRequestFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key as string]) return prev;
      const next = { ...prev };
      delete next[key as string];
      return next;
    });
  }

  function focusFirstError(nextErrors: FieldErrors) {
    const key = firstErrorKey(nextErrors);
    if (!key) return;
    const el = document.getElementById(`req-${key}`);
    if (el instanceof HTMLElement) el.focus();
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setFormError(null);

    const nextErrors = validate(values);
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) {
      focusFirstError(nextErrors);
      return;
    }

    const session = readSession();
    if (!session) {
      setFormError("Your session is missing. Please sign in again.");
      return;
    }

    setBusy(true);
    try {
      const created = await createIntakeRequest(session.token, values);
      router.push(`/requests/${created.id}`);
    } catch (err) {
      if (err instanceof ApiError) {
        const fieldErrors: FieldErrors = {
          title: getFieldError(err.errors, "title"),
          problem_statement: getFieldError(err.errors, "problem_statement"),
          proposed_solution: getFieldError(err.errors, "proposed_solution"),
          benefits_value: getFieldError(err.errors, "benefits_value"),
          stakeholders: getFieldError(err.errors, "stakeholders"),
          desired_delivery_date: getFieldError(err.errors, "desired_delivery_date"),
          project_type: getFieldError(err.errors, "project_type"),
          strategic_pillar: getFieldError(err.errors, "strategic_pillar"),
          regulatory_requirement: getFieldError(err.errors, "regulatory_requirement"),
          estimated_budget: getFieldError(err.errors, "estimated_budget"),
          attachment: getFieldError(err.errors, "attachment"),
        };
        if (hasErrors(fieldErrors)) setErrors(fieldErrors);
        setFormError(err.message || "Unable to submit the request.");
      } else {
        setFormError("Unable to submit the request. Please try again.");
      }
    } finally {
      setBusy(false);
    }
  }

  const showStrategicPillar = values.project_type === "strategic";

  return (
    <AppShell
      title="New intake request"
      subtitle="Submit a request for review. Provide clear business context so the team can evaluate it."
    >
      <div className="page-stack">
        <div>
          <Link href="/requests" className="back-link">
            <span aria-hidden="true">←</span> Back to my requests
          </Link>
        </div>

        <form className="content-card" onSubmit={handleSubmit} noValidate>
          <div className="content-card-header">
            <div>
              <h2 className="content-card-title">Request details</h2>
              <p className="content-card-sub">Fields marked with * are required.</p>
            </div>
          </div>

          {formError ? (
            <div className="form-alert form-alert-error" role="alert" style={{ margin: "20px 24px 0" }}>
              <span className="form-alert-title">There was a problem</span>
              <span>{formError}</span>
            </div>
          ) : null}

          <div className="content-card-body">
            <div className="form-grid">
              <div className="form-section-title full-span">Basics</div>

              <div className="field full-span">
                <label className="field-label" htmlFor="req-title">Title <span className="req">*</span></label>
                <input
                  id="req-title"
                  className="field-input"
                  type="text"
                  maxLength={255}
                  required
                  value={values.title}
                  onChange={(e) => setField("title", e.target.value)}
                  aria-invalid={Boolean(errors.title)}
                  aria-describedby={errors.title ? "req-title-error" : undefined}
                  disabled={busy}
                />
                {errors.title ? <p className="field-error" id="req-title-error" role="alert">{errors.title}</p> : null}
              </div>

              <div className="field">
                <label className="field-label" htmlFor="req-project_type">Project type <span className="req">*</span></label>
                <select
                  id="req-project_type"
                  className="field-input"
                  required
                  value={values.project_type}
                  onChange={(e) => setField("project_type", e.target.value as IntakeRequestFormValues["project_type"])}
                  aria-invalid={Boolean(errors.project_type)}
                  aria-describedby={errors.project_type ? "req-project_type-error" : undefined}
                  disabled={busy}
                >
                  <option value="">Select a project type</option>
                  {PROJECT_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
                {errors.project_type ? <p className="field-error" id="req-project_type-error" role="alert">{errors.project_type}</p> : null}
              </div>

              <div className="field">
                <label className="field-label" htmlFor="req-desired_delivery_date">Desired delivery date <span className="req">*</span></label>
                <input
                  id="req-desired_delivery_date"
                  className="field-input"
                  type="date"
                  required
                  value={values.desired_delivery_date}
                  onChange={(e) => setField("desired_delivery_date", e.target.value)}
                  aria-invalid={Boolean(errors.desired_delivery_date)}
                  aria-describedby={errors.desired_delivery_date ? "req-desired_delivery_date-error" : undefined}
                  disabled={busy}
                />
                {errors.desired_delivery_date ? <p className="field-error" id="req-desired_delivery_date-error" role="alert">{errors.desired_delivery_date}</p> : null}
              </div>

              {showStrategicPillar ? (
                <div className="field full-span">
                  <label className="field-label" htmlFor="req-strategic_pillar">Strategic pillar <span className="req">*</span></label>
                  <textarea
                    id="req-strategic_pillar"
                    className="field-input field-textarea"
                    rows={3}
                    required
                    value={values.strategic_pillar}
                    onChange={(e) => setField("strategic_pillar", e.target.value)}
                    aria-invalid={Boolean(errors.strategic_pillar)}
                    aria-describedby={errors.strategic_pillar ? "req-strategic_pillar-error" : "req-strategic_pillar-hint"}
                    disabled={busy}
                  />
                  <p className="field-hint" id="req-strategic_pillar-hint">Required for strategic requests. Describe the strategic pillar this request supports.</p>
                  {errors.strategic_pillar ? <p className="field-error" id="req-strategic_pillar-error" role="alert">{errors.strategic_pillar}</p> : null}
                </div>
              ) : null}

              <div className="form-section-title full-span">Business case</div>

              <div className="field full-span">
                <label className="field-label" htmlFor="req-problem_statement">Problem statement <span className="req">*</span></label>
                <textarea
                  id="req-problem_statement"
                  className="field-input field-textarea"
                  rows={4}
                  required
                  value={values.problem_statement}
                  onChange={(e) => setField("problem_statement", e.target.value)}
                  aria-invalid={Boolean(errors.problem_statement)}
                  aria-describedby={errors.problem_statement ? "req-problem_statement-error" : undefined}
                  disabled={busy}
                />
                {errors.problem_statement ? <p className="field-error" id="req-problem_statement-error" role="alert">{errors.problem_statement}</p> : null}
              </div>

              <div className="field full-span">
                <label className="field-label" htmlFor="req-proposed_solution">Proposed solution <span className="req">*</span></label>
                <textarea
                  id="req-proposed_solution"
                  className="field-input field-textarea"
                  rows={4}
                  required
                  value={values.proposed_solution}
                  onChange={(e) => setField("proposed_solution", e.target.value)}
                  aria-invalid={Boolean(errors.proposed_solution)}
                  aria-describedby={errors.proposed_solution ? "req-proposed_solution-error" : undefined}
                  disabled={busy}
                />
                {errors.proposed_solution ? <p className="field-error" id="req-proposed_solution-error" role="alert">{errors.proposed_solution}</p> : null}
              </div>

              <div className="field full-span">
                <label className="field-label" htmlFor="req-benefits_value">Benefits / value <span className="req">*</span></label>
                <textarea
                  id="req-benefits_value"
                  className="field-input field-textarea"
                  rows={4}
                  required
                  value={values.benefits_value}
                  onChange={(e) => setField("benefits_value", e.target.value)}
                  aria-invalid={Boolean(errors.benefits_value)}
                  aria-describedby={errors.benefits_value ? "req-benefits_value-error" : undefined}
                  disabled={busy}
                />
                {errors.benefits_value ? <p className="field-error" id="req-benefits_value-error" role="alert">{errors.benefits_value}</p> : null}
              </div>

              <div className="field full-span">
                <label className="field-label" htmlFor="req-stakeholders">Stakeholders <span className="req">*</span></label>
                <textarea
                  id="req-stakeholders"
                  className="field-input field-textarea"
                  rows={3}
                  required
                  value={values.stakeholders}
                  onChange={(e) => setField("stakeholders", e.target.value)}
                  aria-invalid={Boolean(errors.stakeholders)}
                  aria-describedby={errors.stakeholders ? "req-stakeholders-error" : undefined}
                  disabled={busy}
                />
                {errors.stakeholders ? <p className="field-error" id="req-stakeholders-error" role="alert">{errors.stakeholders}</p> : null}
              </div>

              <div className="form-section-title full-span">Additional information</div>

              <div className="field">
                <label className="field-label" htmlFor="req-estimated_budget">Estimated budget (optional)</label>
                <input
                  id="req-estimated_budget"
                  className="field-input"
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  value={values.estimated_budget}
                  onChange={(e) => setField("estimated_budget", e.target.value)}
                  aria-invalid={Boolean(errors.estimated_budget)}
                  aria-describedby={errors.estimated_budget ? "req-estimated_budget-error" : "req-estimated_budget-hint"}
                  disabled={busy}
                />
                <p className="field-hint" id="req-estimated_budget-hint">Leave blank if not known yet.</p>
                {errors.estimated_budget ? <p className="field-error" id="req-estimated_budget-error" role="alert">{errors.estimated_budget}</p> : null}
              </div>

              <div className="field">
                <label className="field-label" htmlFor="req-attachment">Attachment (optional)</label>
                <input
                  id="req-attachment"
                  className="field-input field-file"
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                  onChange={(e) => setField("attachment", e.target.files?.[0] ?? null)}
                  aria-invalid={Boolean(errors.attachment)}
                  aria-describedby={errors.attachment ? "req-attachment-error" : "req-attachment-hint"}
                  disabled={busy}
                />
                <p className="field-hint" id="req-attachment-hint">PDF, PNG, JPG or JPEG. Max 5 MB.</p>
                {errors.attachment ? <p className="field-error" id="req-attachment-error" role="alert">{errors.attachment}</p> : null}
              </div>

              <div className="field full-span">
                <label className="checkbox-row" htmlFor="req-regulatory_requirement">
                  <input
                    id="req-regulatory_requirement"
                    type="checkbox"
                    checked={values.regulatory_requirement}
                    onChange={(e) => setField("regulatory_requirement", e.target.checked)}
                    disabled={busy}
                  />
                  <span>
                    <span className="checkbox-label">Regulatory requirement</span>
                    <span className="checkbox-hint">Check this if the request is driven by a regulatory or compliance obligation.</span>
                  </span>
                </label>
              </div>
            </div>
          </div>

          <div className="form-actions">
            <p className="form-actions-note">The request will be submitted with status <strong>Submitted</strong>.</p>
            <div className="form-actions-buttons">
              <Link href="/requests" className="btn-secondary-link">Cancel</Link>
              <button type="submit" className="btn-primary" disabled={busy}>
                {busy ? "Submitting…" : "Submit request"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
