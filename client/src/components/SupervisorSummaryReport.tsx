import React, { useState } from "react";
import type { SupervisorSummaryResponse, SupervisorSummaryTeamRow } from "../types";

interface SupervisorSummaryReportProps {
  summary: SupervisorSummaryResponse | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
}

type SortKey = "code" | "completionPercent" | "totalMilestones" | "lateSubmissionCount";
type SortDir = "asc" | "desc";

const CSV_HEADER = [
  "Team Code",
  "Team Name",
  "Project Title",
  "Members",
  "Total Milestones",
  "Approved",
  "Submitted",
  "Changes Requested",
  "Not Started",
  "Locked",
  "Late Submissions",
  "Completion %",
];

/**
 * RFC-4180 CSV cell escaping with formula-injection neutralization for string values.
 */
export function escapeCsvCell(val: string | number): string {
  if (typeof val === "number") {
    return String(val);
  }
  const safe = /^[=+\-@]/.test(val) ? `'${val}` : val;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

/**
 * Build sanitized CSV containing only synthetic/project metrics (zero emails, passwords, or secrets).
 */
export function buildSupervisorSummaryCsv(report: SupervisorSummaryResponse): string {
  const rows = report.teams.map((t) =>
    [
      t.code,
      t.name,
      t.projectTitle,
      t.memberCount,
      t.totalMilestones,
      t.approvedCount,
      t.submittedCount,
      t.changesRequestedCount,
      t.notStartedCount,
      t.lockedCount,
      t.lateSubmissionCount,
      t.completionPercent,
    ]
      .map(escapeCsvCell)
      .join(","),
  );
  return [CSV_HEADER.map(escapeCsvCell).join(","), ...rows].join("\r\n");
}

export function SupervisorSummaryReport({
  summary,
  loading,
  error,
  onRefresh,
}: SupervisorSummaryReportProps) {
  const [sortKey, setSortKey] = useState<SortKey>("code");
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  function handleSort(nextKey: SortKey) {
    if (sortKey === nextKey) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
      return;
    }
    setSortKey(nextKey);
    // Numeric metrics sort descending on first click; Team Code sorts ascending by default
    setSortDir(nextKey === "code" ? "asc" : "desc");
  }

  function handleExportCsv() {
    if (!summary) return;
    const csv = buildSupervisorSummaryCsv(summary);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "sprintduo-supervisor-summary.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  if (loading && !summary) {
    return (
      <div className="card shadow-sm border-0 p-4 text-center" data-testid="supervisor-summary-loading">
        <div className="spinner-border spinner-border-sm text-primary me-2" role="status" />
        <span>Loading Course Summary Report...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert alert-danger d-flex justify-content-between align-items-center" role="alert">
        <span>{error}</span>
        <button type="button" className="btn btn-sm btn-outline-danger" onClick={onRefresh}>
          Retry
        </button>
      </div>
    );
  }

  if (!summary) {
    return null;
  }

  const sortedTeams: SupervisorSummaryTeamRow[] = [...summary.teams].sort((a, b) => {
    const dir = sortDir === "asc" ? 1 : -1;
    if (sortKey === "code") {
      return a.code.localeCompare(b.code) * dir;
    }
    return (a[sortKey] - b[sortKey]) * dir || a.code.localeCompare(b.code);
  });

  const { overall } = summary;

  return (
    <div className="card shadow-sm mb-4 border-0" data-testid="supervisor-summary-report">
      <div className="card-body">
        <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
          <div>
            <h4 className="fw-bold mb-0">Course Summary Report</h4>
            <small className="text-muted">
              Supervised teams overview for {summary.supervisor.name}
            </small>
          </div>
          <div className="d-flex gap-2">
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              onClick={onRefresh}
              disabled={loading}
            >
              {loading ? "Refreshing..." : "Refresh"}
            </button>
            <button
              type="button"
              className="btn btn-success btn-sm"
              data-testid="export-summary-csv-btn"
              onClick={handleExportCsv}
              disabled={summary.teams.length === 0}
            >
              Export CSV
            </button>
          </div>
        </div>

        {/* Overall KPI Cards */}
        <div className="row g-2 mb-3">
          <div className="col-6 col-md-4 col-lg-2">
            <div className="border rounded p-2 bg-light text-center h-100">
              <div className="text-muted small">Supervised Teams</div>
              <div className="fs-4 fw-bold text-primary" data-testid="summary-kpi-teams">
                {overall.supervisedTeamCount}
              </div>
            </div>
          </div>
          <div className="col-6 col-md-4 col-lg-2">
            <div className="border rounded p-2 bg-light text-center h-100">
              <div className="text-muted small">Total Milestones</div>
              <div className="fs-4 fw-bold" data-testid="summary-kpi-milestones">
                {overall.totalMilestones}
              </div>
            </div>
          </div>
          <div className="col-6 col-md-4 col-lg-2">
            <div className="border rounded p-2 bg-light text-center h-100">
              <div className="text-muted small">Approved</div>
              <div className="fs-4 fw-bold text-success" data-testid="summary-kpi-approved">
                {overall.approvedMilestones}
              </div>
            </div>
          </div>
          <div className="col-6 col-md-4 col-lg-2">
            <div className="border rounded p-2 bg-light text-center h-100">
              <div className="text-muted small">Pending Review</div>
              <div className="fs-4 fw-bold text-primary" data-testid="summary-kpi-pending">
                {overall.pendingReviewCount}
              </div>
            </div>
          </div>
          <div className="col-6 col-md-4 col-lg-2">
            <div className="border rounded p-2 bg-light text-center h-100">
              <div className="text-muted small">Late Revisions</div>
              <div className="fs-4 fw-bold text-warning" data-testid="summary-kpi-late">
                {overall.lateSubmissionCount}
              </div>
            </div>
          </div>
          <div className="col-6 col-md-4 col-lg-2">
            <div className="border rounded p-2 bg-light text-center h-100">
              <div className="text-muted small">Course Completion</div>
              <div className="fs-4 fw-bold text-success" data-testid="summary-kpi-completion">
                {overall.overallCompletionPercent}%
              </div>
            </div>
          </div>
        </div>

        {/* Overall Approval Progress Bar */}
        <div className="mb-3">
          <div className="d-flex justify-content-between small mb-1">
            <span>Course-Wide Approval Progress</span>
            <strong>
              {overall.overallCompletionPercent}% ({overall.approvedMilestones} /{" "}
              {overall.totalMilestones} Approved)
            </strong>
          </div>
          <div className="progress" style={{ height: "12px" }}>
            <div
              className="progress-bar bg-success"
              role="progressbar"
              style={{ width: `${overall.overallCompletionPercent}%` }}
              aria-valuenow={overall.overallCompletionPercent}
              aria-valuemin={0}
              aria-valuemax={100}
            />
          </div>
        </div>

        {sortedTeams.length === 0 ? (
          <div className="alert alert-secondary mb-0">No supervised teams assigned yet.</div>
        ) : (
          <div className="table-responsive">
            <table
              className="table table-hover table-bordered align-middle small mb-0"
              data-testid="supervisor-summary-table"
            >
              <thead className="table-light">
                <tr>
                  <th>
                    <button
                      type="button"
                      className="btn btn-link btn-sm p-0 fw-bold text-decoration-none text-dark"
                      data-testid="sort-summary-code"
                      onClick={() => handleSort("code")}
                    >
                      Team {sortKey === "code" ? (sortDir === "asc" ? "▲" : "▼") : ""}
                    </button>
                  </th>
                  <th>Project Title</th>
                  <th className="text-center">Members</th>
                  <th className="text-center">
                    <button
                      type="button"
                      className="btn btn-link btn-sm p-0 fw-bold text-decoration-none text-dark"
                      data-testid="sort-summary-milestones"
                      onClick={() => handleSort("totalMilestones")}
                    >
                      Milestones{" "}
                      {sortKey === "totalMilestones" ? (sortDir === "asc" ? "▲" : "▼") : ""}
                    </button>
                  </th>
                  <th className="text-center">Approved</th>
                  <th className="text-center">Submitted</th>
                  <th className="text-center">Changes Req.</th>
                  <th className="text-center">Not Started</th>
                  <th className="text-center">Locked</th>
                  <th className="text-center">
                    <button
                      type="button"
                      className="btn btn-link btn-sm p-0 fw-bold text-decoration-none text-dark"
                      data-testid="sort-summary-late"
                      onClick={() => handleSort("lateSubmissionCount")}
                    >
                      Late{" "}
                      {sortKey === "lateSubmissionCount" ? (sortDir === "asc" ? "▲" : "▼") : ""}
                    </button>
                  </th>
                  <th className="text-center">
                    <button
                      type="button"
                      className="btn btn-link btn-sm p-0 fw-bold text-decoration-none text-dark"
                      data-testid="sort-summary-completion"
                      onClick={() => handleSort("completionPercent")}
                    >
                      Completion{" "}
                      {sortKey === "completionPercent" ? (sortDir === "asc" ? "▲" : "▼") : ""}
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody>
                {sortedTeams.map((row) => (
                  <tr key={row.teamId}>
                    <td>
                      <span className="fw-bold">{row.code}</span>
                      <div className="text-muted" style={{ fontSize: "0.75rem" }}>
                        {row.name}
                      </div>
                    </td>
                    <td>{row.projectTitle}</td>
                    <td className="text-center">{row.memberCount}</td>
                    <td className="text-center fw-semibold">{row.totalMilestones}</td>
                    <td className="text-center">
                      <span className="badge bg-success">{row.approvedCount}</span>
                    </td>
                    <td className="text-center">
                      <span className="badge bg-primary">{row.submittedCount}</span>
                    </td>
                    <td className="text-center">
                      <span className="badge bg-warning text-dark">{row.changesRequestedCount}</span>
                    </td>
                    <td className="text-center">
                      <span className="badge bg-secondary">{row.notStartedCount}</span>
                    </td>
                    <td className="text-center">
                      <span className="badge bg-dark">{row.lockedCount}</span>
                    </td>
                    <td className="text-center">{row.lateSubmissionCount}</td>
                    <td className="text-center fw-bold">{row.completionPercent}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
