import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import * as progressUtils from "../src/utils/progress.js";

const mockSupervisorAlpha = {
  id: 1,
  name: "Dr. Kittipong (Advisor 1)",
  email: "sup.advisor1@sprintduo.edu",
  role: "SUPERVISOR" as const,
  isActive: true,
};

const mockSupervisorBeta = {
  id: 2,
  name: "Dr. Nattaya (Advisor 2)",
  email: "sup.advisor2@sprintduo.edu",
  role: "SUPERVISOR" as const,
  isActive: true,
};

const mockSupervisorEmpty = {
  id: 9,
  name: "Dr. Somchai (Unassigned)",
  email: "sup.empty@sprintduo.edu",
  role: "SUPERVISOR" as const,
  isActive: true,
};

const mockStudentAlpha = {
  id: 3,
  name: "Phongsatorn (67070501084)",
  email: "stu.jing@sprintduo.edu",
  role: "STUDENT" as const,
  isActive: true,
};

type AnyUser =
  | typeof mockSupervisorAlpha
  | typeof mockSupervisorBeta
  | typeof mockSupervisorEmpty
  | typeof mockStudentAlpha;

let activeUser: AnyUser = mockSupervisorAlpha;
let allTeams: any[] = [];

function setupFixtures() {
  const futureDue = new Date("2026-12-10T12:00:00.000Z");

  // Intentionally put TEAM-GAMMA before TEAM-ALPHA to verify deterministic code ASC sorting.
  const teamGamma = {
    id: 3,
    code: "TEAM-GAMMA",
    name: "Team Gamma",
    projectTitle: "Campus Smart Shuttle Tracker",
    supervisorId: 1,
    members: [{ id: 21 }, { id: 22 }],
    milestones: [
      {
        id: 301,
        teamId: 3,
        title: "Gamma MS 1: Approved",
        dueDate: futureDue,
        isLocked: false,
        submissions: [
          {
            id: 701,
            milestoneId: 301,
            status: "APPROVED",
            isLate: false,
            revisionNumber: 1,
          },
        ],
      },
      {
        id: 302,
        teamId: 3,
        title: "Gamma MS 2: Late Submitted",
        dueDate: futureDue,
        isLocked: false,
        submissions: [
          {
            id: 702,
            milestoneId: 302,
            status: "SUBMITTED",
            isLate: true,
            revisionNumber: 1,
          },
        ],
      },
    ],
  };

  const teamAlpha = {
    id: 1,
    code: "TEAM-ALPHA",
    name: "Team Alpha (SprintDUO)",
    projectTitle: "Course Project Milestone & Supervision Tracker",
    supervisorId: 1,
    members: [{ id: 11 }, { id: 12 }],
    milestones: [
      {
        id: 101,
        teamId: 1,
        title: "Alpha MS 1: Not Started & Locked",
        dueDate: futureDue,
        isLocked: true,
        submissions: [],
      },
      {
        id: 102,
        teamId: 1,
        title: "Alpha MS 2: Late Submitted",
        dueDate: futureDue,
        isLocked: false,
        submissions: [
          {
            id: 501,
            milestoneId: 102,
            status: "SUBMITTED",
            isLate: true,
            revisionNumber: 1,
          },
        ],
      },
      {
        id: 103,
        teamId: 1,
        title: "Alpha MS 3: Changes Requested",
        dueDate: futureDue,
        isLocked: false,
        submissions: [
          {
            id: 502,
            milestoneId: 103,
            status: "CHANGES_REQUESTED",
            isLate: false,
            revisionNumber: 1,
          },
        ],
      },
      {
        id: 104,
        teamId: 1,
        title: "Alpha MS 4: Approved on Rev #2",
        dueDate: futureDue,
        isLocked: false,
        submissions: [
          {
            id: 504,
            milestoneId: 104,
            status: "APPROVED",
            isLate: false,
            revisionNumber: 2,
          },
          {
            id: 503,
            milestoneId: 104,
            status: "CHANGES_REQUESTED",
            isLate: true,
            revisionNumber: 1,
          },
        ],
      },
    ],
  };

  const teamBeta = {
    id: 2,
    code: "TEAM-BETA",
    name: "Team Beta",
    projectTitle: "Smart Campus IoT Monitoring",
    supervisorId: 2,
    members: [{ id: 31 }],
    milestones: [
      {
        id: 201,
        teamId: 2,
        title: "Beta MS 1: Not Started",
        dueDate: futureDue,
        isLocked: false,
        submissions: [],
      },
    ],
  };

  allTeams = [teamGamma, teamAlpha, teamBeta];
}

const mockPrisma: any = {
  $queryRaw: vi.fn(),
  session: {
    findUnique: vi.fn(async () => ({
      id: "hashed-session-id",
      userId: activeUser.id,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      user: activeUser,
    })),
    delete: vi.fn(),
  },
  team: {
    findMany: vi.fn(async (args?: any) => {
      const supId = args?.where?.supervisorId;
      const filtered =
        typeof supId === "number"
          ? allTeams.filter((t) => t.supervisorId === supId)
          : [...allTeams];
      return filtered.sort((a, b) => a.code.localeCompare(b.code));
    }),
  },
};

vi.mock("../src/prisma.js", () => ({
  getPrisma: () => mockPrisma,
}));

import { createApp } from "../src/app.js";

describe("Sprint 3 F-04b — Supervisor Course-Wide Summary Report (TEST-15 & TEST-16)", () => {
  const testApp = createApp({ serveStatic: false });
  const authCookie = "sprintduo_session=valid-f04b-token";

  beforeEach(() => {
    vi.clearAllMocks();
    setupFixtures();
    activeUser = mockSupervisorAlpha;
  });

  // ---------------------------------------------------------------------------
  // TEST-15 (Unit): computeSupervisorSummary pure domain helper
  // ---------------------------------------------------------------------------
  it("TEST-15 (unit): computeSupervisorSummary computes empty and multi-team metrics sorted by code ASC", () => {
    const computeSupervisorSummary = (progressUtils as any).computeSupervisorSummary;
    expect(typeof computeSupervisorSummary).toBe("function");

    const emptySummary = computeSupervisorSummary([]);
    expect(emptySummary).toEqual({
      overall: {
        supervisedTeamCount: 0,
        totalMilestones: 0,
        approvedMilestones: 0,
        pendingReviewCount: 0,
        changesRequestedCount: 0,
        notStartedCount: 0,
        lateSubmissionCount: 0,
        overallCompletionPercent: 0,
      },
      teams: [],
    });

    const advisor1Teams = allTeams.filter((t) => t.supervisorId === 1);
    const summary = computeSupervisorSummary(advisor1Teams);

    expect(summary.teams.map((t: any) => t.code)).toEqual(["TEAM-ALPHA", "TEAM-GAMMA"]);
    expect(summary.overall).toEqual({
      supervisedTeamCount: 2,
      totalMilestones: 6,
      approvedMilestones: 2,
      pendingReviewCount: 2,
      changesRequestedCount: 1,
      notStartedCount: 1,
      lateSubmissionCount: 3,
      overallCompletionPercent: 33, // Math.round(2 / 6 * 100)
    });
  });

  // ---------------------------------------------------------------------------
  // TEST-15 (AC-14 API): Supervisor summary scoped strictly to Advisor 1
  // ---------------------------------------------------------------------------
  it("TEST-15 (AC-14 API): GET /api/supervisor/summary returns 200 with supervisor, overall, and teams scoped strictly to Advisor 1 (code ASC)", async () => {
    const res = await request(testApp)
      .get("/api/supervisor/summary")
      .set("Cookie", authCookie);

    expect(res.status).toBe(200);
    expect(res.body.supervisor).toEqual({
      id: 1,
      name: mockSupervisorAlpha.name,
      email: mockSupervisorAlpha.email,
    });
    expect(res.body.overall).toEqual({
      supervisedTeamCount: 2,
      totalMilestones: 6,
      approvedMilestones: 2,
      pendingReviewCount: 2,
      changesRequestedCount: 1,
      notStartedCount: 1,
      lateSubmissionCount: 3,
      overallCompletionPercent: 33,
    });
    expect(res.body.teams).toHaveLength(2);
    expect(res.body.teams[0]).toEqual({
      teamId: 1,
      code: "TEAM-ALPHA",
      name: "Team Alpha (SprintDUO)",
      projectTitle: "Course Project Milestone & Supervision Tracker",
      memberCount: 2,
      totalMilestones: 4,
      approvedCount: 1,
      submittedCount: 1,
      changesRequestedCount: 1,
      notStartedCount: 1,
      lockedCount: 1,
      lateSubmissionCount: 2,
      completionPercent: 25,
    });
    expect(res.body.teams[1]).toEqual({
      teamId: 3,
      code: "TEAM-GAMMA",
      name: "Team Gamma",
      projectTitle: "Campus Smart Shuttle Tracker",
      memberCount: 2,
      totalMilestones: 2,
      approvedCount: 1,
      submittedCount: 1,
      changesRequestedCount: 0,
      notStartedCount: 0,
      lockedCount: 0,
      lateSubmissionCount: 1,
      completionPercent: 50,
    });
  });

  // ---------------------------------------------------------------------------
  // TEST-15 (AC-14 Isolation & Empty Edge Case)
  // ---------------------------------------------------------------------------
  it("TEST-15 (AC-14 isolation & empty edge case): returns ONLY Advisor 2 teams for Advisor 2 and empty zeros for unassigned supervisor", async () => {
    activeUser = mockSupervisorBeta;
    const betaRes = await request(testApp)
      .get("/api/supervisor/summary")
      .set("Cookie", authCookie);

    expect(betaRes.status).toBe(200);
    expect(betaRes.body.teams).toHaveLength(1);
    expect(betaRes.body.teams[0].code).toBe("TEAM-BETA");
    expect(betaRes.body.overall).toEqual({
      supervisedTeamCount: 1,
      totalMilestones: 1,
      approvedMilestones: 0,
      pendingReviewCount: 0,
      changesRequestedCount: 0,
      notStartedCount: 1,
      lateSubmissionCount: 0,
      overallCompletionPercent: 0,
    });

    activeUser = mockSupervisorEmpty;
    const emptyRes = await request(testApp)
      .get("/api/supervisor/summary")
      .set("Cookie", authCookie);

    expect(emptyRes.status).toBe(200);
    expect(emptyRes.body.teams).toEqual([]);
    expect(emptyRes.body.overall.supervisedTeamCount).toBe(0);
    expect(emptyRes.body.overall.overallCompletionPercent).toBe(0);
  });

  // ---------------------------------------------------------------------------
  // TEST-16 (AC-15 API): Unauthenticated (401) & STUDENT blocked (403 BR-02)
  // ---------------------------------------------------------------------------
  it("TEST-16 (AC-15 API): rejects unauthenticated (401) and STUDENT callers (403 BR-02) with zero summary data leaked", async () => {
    const unauth = await request(testApp).get("/api/supervisor/summary");
    expect(unauth.status).toBe(401);
    expect(unauth.body.error).toBe("UNAUTHENTICATED");
    expect(unauth.body.teams).toBeUndefined();
    expect(unauth.body.overall).toBeUndefined();

    activeUser = mockStudentAlpha;
    const studentRes = await request(testApp)
      .get("/api/supervisor/summary")
      .set("Cookie", authCookie);
    expect(studentRes.status).toBe(403);
    expect(studentRes.body.error).toBe("FORBIDDEN");
    expect(studentRes.body.teams).toBeUndefined();
    expect(studentRes.body.overall).toBeUndefined();
  });
});
