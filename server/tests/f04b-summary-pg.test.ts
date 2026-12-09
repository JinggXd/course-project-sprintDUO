import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { app } from "../src/app.js";
import { getPrisma } from "../src/prisma.js";
import { seedDatabase } from "../prisma/seed.js";

process.env.DATABASE_URL =
  process.env.DATABASE_URL_TEST ||
  "postgresql://sprintduo:sprintduo@localhost:5434/sprintduo_test?schema=public";

const prisma = getPrisma();

describe("Sprint 3 F-04b PostgreSQL 16 Integration Tests (TEST-15 & TEST-16)", () => {
  let advisor1Cookie: string;
  let advisor2Cookie: string;
  let studentJingCookie: string;
  let studentBetaCookie: string;
  let alphaTeamId: number;
  let betaTeamId: number;

  beforeAll(async () => {
    await prisma.feedback.deleteMany();
    await prisma.submission.deleteMany();
    await prisma.milestone.deleteMany();
    await prisma.teamMember.deleteMany();
    await prisma.team.deleteMany();
    await prisma.session.deleteMany();
    await prisma.user.deleteMany();

    await seedDatabase(prisma);

    const teamAlpha = await prisma.team.findUniqueOrThrow({ where: { code: "TEAM-ALPHA" } });
    const teamBeta = await prisma.team.findUniqueOrThrow({ where: { code: "TEAM-BETA" } });
    alphaTeamId = teamAlpha.id;
    betaTeamId = teamBeta.id;

    const login = async (email: string) => {
      const res = await request(app)
        .post("/api/auth/login")
        .send({ email, password: "Password123!" });
      return Array.isArray(res.headers["set-cookie"])
        ? res.headers["set-cookie"].join("; ")
        : res.headers["set-cookie"];
    };

    advisor1Cookie = await login("sup.advisor1@sprintduo.edu");
    advisor2Cookie = await login("sup.advisor2@sprintduo.edu");
    studentJingCookie = await login("stu.jing@sprintduo.edu");
    studentBetaCookie = await login("stu.other@sprintduo.edu");

    // Team Alpha: lock past-due milestone, then approve Rev #2 on open milestone
    const alphaMilestones = await prisma.milestone.findMany({ where: { teamId: alphaTeamId } });
    const alphaOpenMs = alphaMilestones.find((m) => m.dueDate.getTime() > Date.now())!;
    const alphaPastMs = alphaMilestones.find((m) => m.dueDate.getTime() < Date.now())!;

    await request(app)
      .patch(`/api/milestones/${alphaPastMs.id}`)
      .set("Cookie", advisor1Cookie)
      .send({ isLocked: true });

    const r1 = await request(app)
      .post(`/api/milestones/${alphaOpenMs.id}/submissions`)
      .set("Cookie", studentJingCookie)
      .send({
        title: "Summary PG Rev 1",
        description: "First revision for course summary report verification",
        artifactUrl: "https://github.com/JinggXd/course-project-sprintDUO/pull/41",
      });

    await request(app)
      .post(`/api/submissions/${r1.body.submission.id}/feedback`)
      .set("Cookie", advisor1Cookie)
      .send({ comment: "Please submit Rev #2 for approval", status: "CHANGES_REQUESTED" });

    const r2 = await request(app)
      .post(`/api/milestones/${alphaOpenMs.id}/submissions`)
      .set("Cookie", studentJingCookie)
      .send({
        title: "Summary PG Rev 2",
        description: "Second revision ready for final approval",
        artifactUrl: "https://github.com/JinggXd/course-project-sprintDUO/releases/tag/v2.1.0-rc1",
      });

    await request(app)
      .post(`/api/submissions/${r2.body.submission.id}/feedback`)
      .set("Cookie", advisor1Cookie)
      .send({ comment: "Approved Rev #2!", status: "APPROVED" });

    // Team Beta: Advisor 2 creates 1 open milestone and Team Beta student submits Rev #1 (SUBMITTED)
    const betaCreated = await request(app)
      .post(`/api/teams/${betaTeamId}/milestones`)
      .set("Cookie", advisor2Cookie)
      .send({
        title: "Beta Milestone 1",
        description: "IoT architecture & sensor telemetry contract",
        dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
      });

    await request(app)
      .post(`/api/milestones/${betaCreated.body.milestone.id}/submissions`)
      .set("Cookie", studentBetaCookie)
      .send({
        title: "Beta Initial Architecture",
        description: "Pending supervisor review for Team Beta",
        artifactUrl: "https://github.com/JinggXd/course-project-sprintDUO",
      });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("TEST-15 (PG 16): returns persisted course summary scoped separately to Advisor 1 (TEAM-ALPHA) and Advisor 2 (TEAM-BETA)", async () => {
    const adv1Res = await request(app)
      .get("/api/supervisor/summary")
      .set("Cookie", advisor1Cookie);

    expect(adv1Res.status).toBe(200);
    expect(adv1Res.body.supervisor.email).toBe("sup.advisor1@sprintduo.edu");
    expect(adv1Res.body.teams).toHaveLength(1);
    expect(adv1Res.body.teams[0]).toMatchObject({
      teamId: alphaTeamId,
      code: "TEAM-ALPHA",
      memberCount: 2,
      totalMilestones: 2,
      approvedCount: 1,
      notStartedCount: 1,
      lockedCount: 1,
      completionPercent: 50,
    });
    expect(adv1Res.body.overall).toMatchObject({
      supervisedTeamCount: 1,
      totalMilestones: 2,
      approvedMilestones: 1,
      notStartedCount: 1,
      overallCompletionPercent: 50,
    });

    const adv2Res = await request(app)
      .get("/api/supervisor/summary")
      .set("Cookie", advisor2Cookie);

    expect(adv2Res.status).toBe(200);
    expect(adv2Res.body.teams).toHaveLength(1);
    expect(adv2Res.body.teams[0]).toMatchObject({
      teamId: betaTeamId,
      code: "TEAM-BETA",
      memberCount: 2,
      totalMilestones: 1,
      submittedCount: 1,
      approvedCount: 0,
      completionPercent: 0,
    });
    expect(adv2Res.body.overall).toMatchObject({
      supervisedTeamCount: 1,
      totalMilestones: 1,
      pendingReviewCount: 1,
      approvedMilestones: 0,
      overallCompletionPercent: 0,
    });
  });

  it("TEST-16 (PG 16): rejects unauthenticated (401) and STUDENT callers (403 BR-02) on GET /api/supervisor/summary", async () => {
    const unauth = await request(app).get("/api/supervisor/summary");
    expect(unauth.status).toBe(401);

    const stuAlpha = await request(app)
      .get("/api/supervisor/summary")
      .set("Cookie", studentJingCookie);
    expect(stuAlpha.status).toBe(403);
    expect(stuAlpha.body.error).toBe("FORBIDDEN");
    expect(stuAlpha.body.teams).toBeUndefined();

    const stuBeta = await request(app)
      .get("/api/supervisor/summary")
      .set("Cookie", studentBetaCookie);
    expect(stuBeta.status).toBe(403);
  });
});
