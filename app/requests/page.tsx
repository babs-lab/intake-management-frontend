"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "../components/app-shell";
import { getIntakeRequests, type IntakeRequestItem } from "../lib/api";
import { formatDate, formatProjectType, formatStatus, shortId, statusTone } from "../lib/format";
import { readSession } from "../lib/session";

function badgeClass(status: string) {
  return `status-badge badge-${statusTone(status)}`;
}

export default function RequestsPage() {
  const [items, setItems] = useState<IntakeRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const session = readSession();
    if (!session) {
      setLoading(false);
      setError("Your session is missing. Please sign in again.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await getIntakeRequests(session.token);
      setItems(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load requests.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const stats = useMemo(() => {
    const total = items.length;
    const by = (s: string[]) => items.filter((i) => s.includes(i.status)).length;
    return {
      total,
      inReview: by(["submitted", "enriched", "scored", "pending"]),
      approved: by(["approved"]),
      actionNeeded: by(["rework", "rework_resubmitted", "rejected"]),
    };
  }, [items]);

  return (
    <AppShell
      title="My requests"
      subtitle="Track your intake requests and follow their progress."
    >
      <div className="page-stack">
        <section className="stats-grid" aria-label="Request summary">
          <div className="stat-card">
            <p className="stat-label">Total requests</p>
            <p className="stat-value">{loading ? "—" : stats.total}</p>
            <p className="stat-meta">All requests in your space</p>
          </div>
          <div className="stat-card">
            <p className="stat-label">In review</p>
            <p className="stat-value">{loading ? "—" : stats.inReview}</p>
            <p className="stat-meta">Submitted, enriched, scored, or pending</p>
          </div>
          <div className="stat-card">
            <p className="stat-label">Approved</p>
            <p className="stat-value">{loading ? "—" : stats.approved}</p>
            <p className="stat-meta">Requests approved by committee</p>
          </div>
          <div className="stat-card">
            <p className="stat-label">Needs attention</p>
            <p className="stat-value">{loading ? "—" : stats.actionNeeded}</p>
            <p className="stat-meta">Rework, resubmitted, or rejected</p>
          </div>
        </section>

        <section className="content-card" aria-labelledby="requests-table-title">
          <div className="content-card-header">
            <div>
              <h2 id="requests-table-title" className="content-card-title">Request list</h2>
              <p className="content-card-sub">Your submitted intake requests and their current status.</p>
            </div>
            <Link href="/requests/new" className="btn-primary-link">New request</Link>
          </div>

          {error ? (
            <div className="state-error" role="alert">
              <p>{error}</p>
              <button type="button" className="app-retry-btn" onClick={() => void load()}>Try again</button>
            </div>
          ) : null}

          {loading ? (
            <div className="table-wrap">
              <table className="data-table" aria-label="Loading requests">
                <thead>
                  <tr>
                    <th>Request</th>
                    <th>Type</th>
                    <th>Submitted</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {[0, 1, 2, 3].map((i) => (
                    <tr key={i} className="skeleton-row">
                      <td><div className="skeleton-line" style={{ width: "70%" }} /></td>
                      <td><div className="skeleton-line" style={{ width: "60%" }} /></td>
                      <td><div className="skeleton-line" style={{ width: "55%" }} /></td>
                      <td><div className="skeleton-line" style={{ width: "80px" }} /></td>
                      <td><div className="skeleton-line" style={{ width: "50px" }} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : !error && items.length === 0 ? (
            <div className="state-block">
              <p className="state-title">No requests yet</p>
              <p className="state-text">
                When you submit an intake request, it will appear here with its status and history.
              </p>
              <div style={{ marginTop: 16 }}>
                <Link href="/requests/new" className="btn-primary-link">Create your first request</Link>
              </div>
            </div>
          ) : !error ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Request</th>
                    <th>Type</th>
                    <th>Submitted</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div className="cell-primary">{item.title}</div>
                        <div className="cell-muted">{shortId(item.id)}</div>
                      </td>
                      <td>{formatProjectType(item.project_type)}</td>
                      <td>{formatDate(item.created_at)}</td>
                      <td>
                        <span className={badgeClass(item.status)}>{formatStatus(item.status)}</span>
                      </td>
                      <td>
                        <Link className="table-link" href={`/requests/${item.id}`}>
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </section>
      </div>
    </AppShell>
  );
}
