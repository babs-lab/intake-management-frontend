"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "../../components/app-shell";
import { getIntakeRequest, type IntakeRequestItem, type StatusHistoryEntry } from "../../lib/api";
import { formatDate, formatDateTime, formatProjectType, formatStatus, shortId, statusTone } from "../../lib/format";
import { readSession } from "../../lib/session";

function badgeClass(status: string) {
  return `status-badge badge-${statusTone(status)}`;
}

function normalizeHistory(item: IntakeRequestItem): StatusHistoryEntry[] {
  const raw = (item.statusHistory || item.status_history || []) as StatusHistoryEntry[];
  return [...raw].sort((a, b) => {
    const ta = new Date(a.created_at).getTime();
    const tb = new Date(b.created_at).getTime();
    return ta - tb;
  });
}

export default function RequestDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const [item, setItem] = useState<IntakeRequestItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const session = readSession();
    if (!session) {
      setLoading(false);
      setError("Your session is missing. Please sign in again.");
      return;
    }
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await getIntakeRequest(id, session.token);
      setItem(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load request detail.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const history = useMemo(() => (item ? normalizeHistory(item) : []), [item]);

  return (
    <AppShell
      title={item ? item.title : "Request detail"}
      subtitle={item ? `Request ${shortId(item.id)} · submitted ${formatDate(item.created_at)}` : "Review request information and status history."}
    >
      <div className="page-stack">
        <div>
          <Link href="/requests" className="back-link">
            <span aria-hidden="true">←</span> Back to my requests
          </Link>
        </div>

        {error ? (
          <div className="content-card">
            <div className="state-error" role="alert">
              <p>{error}</p>
              <button type="button" className="app-retry-btn" onClick={() => void load()}>Try again</button>
            </div>
          </div>
        ) : null}

        {loading ? (
          <div className="detail-grid">
            <section className="content-card">
              <div className="content-card-header"><div><h2 className="content-card-title">Request information</h2></div></div>
              <div className="content-card-body">
                <div className="skeleton-line" style={{ width: "35%", marginBottom: 16 }} />
                <div className="skeleton-line" style={{ width: "100%", marginBottom: 10 }} />
                <div className="skeleton-line" style={{ width: "90%", marginBottom: 10 }} />
                <div className="skeleton-line" style={{ width: "70%" }} />
              </div>
            </section>
            <section className="content-card">
              <div className="content-card-header"><div><h2 className="content-card-title">Status timeline</h2></div></div>
              <div className="content-card-body">
                <div className="skeleton-line" style={{ width: "60%", marginBottom: 16 }} />
                <div className="skeleton-line" style={{ width: "80%", marginBottom: 10 }} />
                <div className="skeleton-line" style={{ width: "50%" }} />
              </div>
            </section>
          </div>
        ) : !error && item ? (
          <div className="detail-grid">
            <section className="content-card" aria-labelledby="request-info-title">
              <div className="content-card-header">
                <div>
                  <h2 id="request-info-title" className="content-card-title">Request information</h2>
                  <p className="content-card-sub">Details submitted for this intake request.</p>
                </div>
                <span className={badgeClass(item.status)}>{formatStatus(item.status)}</span>
              </div>
              <div className="content-card-body">
                <div className="detail-fields">
                  <div className="detail-field">
                    <p className="detail-field-label">Reference</p>
                    <p className="detail-field-value">{shortId(item.id)}</p>
                  </div>
                  <div className="detail-field">
                    <p className="detail-field-label">Project type</p>
                    <p className="detail-field-value">{formatProjectType(item.project_type)}</p>
                  </div>
                  <div className="detail-field">
                    <p className="detail-field-label">Submitted</p>
                    <p className="detail-field-value">{formatDate(item.created_at)}</p>
                  </div>
                  <div className="detail-field">
                    <p className="detail-field-label">Desired delivery</p>
                    <p className="detail-field-value">{formatDate(item.desired_delivery_date)}</p>
                  </div>
                  <div className="detail-divider" />
                  <div className="detail-field detail-field-full">
                    <p className="detail-field-label">Problem statement</p>
                    <p className="detail-field-value">{item.problem_statement || "—"}</p>
                  </div>
                  <div className="detail-field detail-field-full">
                    <p className="detail-field-label">Proposed solution</p>
                    <p className="detail-field-value">{item.proposed_solution || "—"}</p>
                  </div>
                  <div className="detail-field detail-field-full">
                    <p className="detail-field-label">Benefits / value</p>
                    <p className="detail-field-value">{item.benefits_value || "—"}</p>
                  </div>
                  <div className="detail-field detail-field-full">
                    <p className="detail-field-label">Stakeholders</p>
                    <p className="detail-field-value">{item.stakeholders || "—"}</p>
                  </div>
                </div>
              </div>
            </section>

            <section className="content-card" aria-labelledby="timeline-title">
              <div className="content-card-header">
                <div>
                  <h2 id="timeline-title" className="content-card-title">Status timeline</h2>
                  <p className="content-card-sub">How this request has progressed over time.</p>
                </div>
              </div>
              <div className="content-card-body">
                {history.length === 0 ? (
                  <div className="state-block" style={{ padding: "16px 0" }}>
                    <p className="state-title">No history yet</p>
                    <p className="state-text">Status changes will appear here as the request moves forward.</p>
                  </div>
                ) : (
                  <ol className="timeline" aria-label="Request status history">
                    {history.map((entry, index) => {
                      const isCurrent = index === history.length - 1;
                      return (
                        <li key={entry.id} className="timeline-item">
                          <div className="timeline-marker" aria-hidden="true">
                            <span className={"timeline-dot " + (isCurrent ? "is-current" : "")} />
                            <span className="timeline-line" />
                          </div>
                          <div className="timeline-content">
                            <div className="timeline-top">
                              <span className={badgeClass(entry.new_status)}>{formatStatus(entry.new_status)}</span>
                              <span className="timeline-date">{formatDateTime(entry.created_at)}</span>
                            </div>
                            <p className="timeline-title">
                              {entry.old_status
                                ? `${formatStatus(entry.old_status)} -> ${formatStatus(entry.new_status)}`
                                : `Request ${formatStatus(entry.new_status).toLowerCase()}`}
                            </p>
                            <p className="timeline-meta">
                              {entry.user?.name ? `By ${entry.user.name}` : "System update"}
                            </p>
                            {entry.comment ? <p className="timeline-comment">{entry.comment}</p> : null}
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>
            </section>
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}
