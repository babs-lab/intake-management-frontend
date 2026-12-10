export function formatDate(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatDateTime(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatStatus(status?: string | null): string {
  const map: Record<string, string> = {
    submitted: "Submitted",
    enriched: "Enriched",
    scored: "Scored",
    pending: "Pending",
    approved: "Approved",
    rejected: "Rejected",
    rework: "Rework requested",
    rework_resubmitted: "Resubmitted",
  };
  if (!status) return "Unknown";
  return map[status] || status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export type StatusTone = "blue" | "gray" | "green" | "amber" | "red" | "slate";

export function statusTone(status?: string | null): StatusTone {
  switch (status) {
    case "submitted":
      return "blue";
    case "enriched":
    case "scored":
      return "slate";
    case "pending":
      return "amber";
    case "approved":
      return "green";
    case "rejected":
      return "red";
    case "rework":
      return "amber";
    case "rework_resubmitted":
      return "blue";
    default:
      return "gray";
  }
}

export function formatProjectType(value?: string | null): string {
  const map: Record<string, string> = {
    strategic: "Strategic",
    innovative: "Innovative",
    process_improvement: "Process improvement",
    change_request: "Change request",
  };
  if (!value) return "—";
  return map[value] || value;
}

export function shortId(id: number): string {
  return `#${String(id).padStart(4, "0")}`;
}
