export interface User {
  id: number;
  name: string;
  email: string;
  role: "STUDENT" | "SUPERVISOR";
}

export interface TeamMember {
  id: number;
  name: string;
  email: string;
}

export interface Team {
  id: number;
  code: string;
  name: string;
  projectTitle: string;
  supervisor: { id: number; name: string; email: string };
  members: TeamMember[];
}

export interface Feedback {
  id: number;
  comment: string;
  status: "APPROVED" | "CHANGES_REQUESTED";
  createdAt: string;
  supervisor?: { id: number; name: string; email: string };
}

export interface Submission {
  id: number;
  title: string;
  description: string;
  artifactUrl: string;
  status: "SUBMITTED" | "APPROVED" | "CHANGES_REQUESTED";
  isLate?: boolean;
  revisionNumber?: number;
  parentSubmissionId?: number | null;
  submittedAt: string;
  submittedBy?: { id: number; name: string; email: string };
  feedbacks: Feedback[];
}

export interface Milestone {
  id: number;
  title: string;
  description: string;
  dueDate: string;
  isLocked?: boolean;
  submissions: Submission[];
}

export type MilestoneStatusFilter =
  | "ALL"
  | "NOT_STARTED"
  | "SUBMITTED"
  | "CHANGES_REQUESTED"
  | "APPROVED"
  | "LOCKED";

export type ProgressColumnStatus =
  | "NOT_STARTED"
  | "SUBMITTED"
  | "CHANGES_REQUESTED"
  | "APPROVED";

export interface ProgressBoardItem {
  id: number;
  title: string;
  dueDate: string;
  isLocked: boolean;
  latestRevisionNumber: number;
  latestStatus: ProgressColumnStatus;
  isLate: boolean;
  submissionCount: number;
}

export interface TeamProgressResponse {
  team: {
    id: number;
    code: string;
    name: string;
    projectTitle: string;
  };
  summary: {
    totalMilestones: number;
    totalSubmissions: number;
    lockedCount: number;
    lateSubmissionCount: number;
    completionPercent: number;
    counts: Record<ProgressColumnStatus, number>;
  };
  columns: Record<ProgressColumnStatus, ProgressBoardItem[]>;
}

export interface SupervisorSummaryTeamRow {
  teamId: number;
  code: string;
  name: string;
  projectTitle: string;
  memberCount: number;
  totalMilestones: number;
  approvedCount: number;
  submittedCount: number;
  changesRequestedCount: number;
  notStartedCount: number;
  lockedCount: number;
  lateSubmissionCount: number;
  completionPercent: number;
}

export interface SupervisorSummaryOverall {
  supervisedTeamCount: number;
  totalMilestones: number;
  approvedMilestones: number;
  pendingReviewCount: number;
  changesRequestedCount: number;
  notStartedCount: number;
  lateSubmissionCount: number;
  overallCompletionPercent: number;
}

export interface SupervisorSummaryResponse {
  supervisor: {
    id: number;
    name: string;
    email: string;
  };
  overall: SupervisorSummaryOverall;
  teams: SupervisorSummaryTeamRow[];
}

export const LATE_GRACE_WINDOW_MS = 24 * 60 * 60 * 1000;
