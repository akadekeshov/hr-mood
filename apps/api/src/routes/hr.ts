import { Router } from "express";
import { prisma } from "../lib/prisma";
import { requireAuth, requireRole } from "../middleware/auth";
import { buildRecommendations } from "../utils/recommendations";
import { computeRiskForUser, getThreshold } from "../utils/risk";
import { createCsvReport, createExcelReport, createPdfReport } from "../utils/reports";

const router = Router();

const parseDateRange = (from?: string, to?: string) => {
  const now = new Date();
  const start = from ? new Date(from) : new Date(now);
  if (!from) {
    start.setDate(now.getDate() - 6);
  }
  start.setHours(0, 0, 0, 0);

  const end = to ? new Date(to) : new Date(now);
  end.setHours(23, 59, 59, 999);

  return { start, end };
};

router.get("/dashboard", requireAuth, requireRole("HR"), async (req, res) => {
  const { from, to, department, risk } = req.query as {
    from?: string;
    to?: string;
    department?: string;
    risk?: string;
  };

  const { start, end } = parseDateRange(from, to);

  const entries = await prisma.moodEntry.findMany({
    where: {
      createdAt: { gte: start, lte: end },
      user: department ? { department } : undefined
    },
    include: { user: true },
    orderBy: { createdAt: "asc" }
  });

  const daily = new Map<string, { mood: number; motivation: number; workload: number; count: number }>();
  entries.forEach((entry) => {
    const dateKey = entry.createdAt.toISOString().slice(0, 10);
    if (!daily.has(dateKey)) {
      daily.set(dateKey, { mood: 0, motivation: 0, workload: 0, count: 0 });
    }
    const current = daily.get(dateKey)!;
    current.mood += entry.mood;
    current.motivation += entry.motivation;
    current.workload += entry.workload;
    current.count += 1;
  });

  const trend = Array.from(daily.entries())
    .map(([date, agg]) => ({
      date,
      mood: Number((agg.mood / agg.count).toFixed(2)),
      motivation: Number((agg.motivation / agg.count).toFixed(2)),
      workload: Number((agg.workload / agg.count).toFixed(2))
    }))
    .sort((a, b) => (a.date > b.date ? 1 : -1));

  const employees = await prisma.user.findMany({
    where: {
      role: "EMPLOYEE",
      department: department || undefined
    }
  });

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date();
  todayEnd.setHours(23, 59, 59, 999);

  const todayEntries = await prisma.moodEntry.findMany({
    where: {
      createdAt: { gte: todayStart, lte: todayEnd },
      user: department ? { department } : undefined
    },
    include: { user: true },
    orderBy: { createdAt: "desc" }
  });

  const todayByUser = new Map<string, typeof todayEntries[number]>();
  todayEntries.forEach((entry) => {
    if (!todayByUser.has(entry.userId)) {
      todayByUser.set(entry.userId, entry);
    }
  });

  const todayMood = Array.from(todayByUser.values()).map((entry) => ({
    userId: entry.userId,
    name: entry.user.name,
    department: entry.user.department,
    mood: entry.mood
  }));

  const settings = await getThreshold();
  const riskFilter = risk && risk !== "all" ? risk : null;
  const highRisk = [] as any[];

  for (const employee of employees) {
    const since = new Date();
    since.setDate(since.getDate() - 7);
    const userEntries = await prisma.moodEntry.findMany({
      where: { userId: employee.id, createdAt: { gte: since } },
      orderBy: { createdAt: "asc" }
    });

    const riskInfo = await computeRiskForUser(employee.id, settings.thresholdPercent);
    if (riskFilter && riskInfo.level !== riskFilter) {
      continue;
    }

    const latest = userEntries[userEntries.length - 1] || null;
    const recommendations = buildRecommendations(userEntries);

    highRisk.push({
      user: {
        id: employee.id,
        name: employee.name,
        email: employee.email,
        role: employee.role,
        department: employee.department,
        tenureMonths: employee.tenureMonths
      },
      latestEntry: latest,
      risk: riskInfo,
      recommendations
    });
  }

  return res.json({ trend, highRisk, settings, todayMood });
});

router.get("/employees/:id", requireAuth, requireRole("HR"), async (req, res) => {
  const { id } = req.params;
  const employee = await prisma.user.findUnique({ where: { id } });
  if (!employee || employee.role !== "EMPLOYEE") {
    return res.status(404).json({ error: "Employee not found" });
  }

  const entries = await prisma.moodEntry.findMany({
    where: { userId: id },
    orderBy: { createdAt: "asc" }
  });

  const settings = await getThreshold();
  const riskInfo = await computeRiskForUser(id, settings.thresholdPercent);
  const recommendations = buildRecommendations(entries);

  return res.json({
    employee: {
      id: employee.id,
      name: employee.name,
      email: employee.email,
      role: employee.role,
      department: employee.department,
      tenureMonths: employee.tenureMonths
    },
    entries,
    risk: riskInfo,
    recommendations
  });
});

router.get("/settings", requireAuth, requireRole("HR"), async (_req, res) => {
  const settings = await getThreshold();
  return res.json(settings);
});

router.put("/settings", requireAuth, requireRole("HR"), async (req, res) => {
  const { thresholdPercent } = req.body as { thresholdPercent?: number };
  if (typeof thresholdPercent !== "number" || thresholdPercent < 5 || thresholdPercent > 80) {
    return res.status(400).json({ error: "thresholdPercent must be 5-80" });
  }
  const existing = await getThreshold();
  const updated = await prisma.hrSettings.update({
    where: { id: existing.id },
    data: { thresholdPercent }
  });
  return res.json(updated);
});

router.get("/reports/weekly/pdf", requireAuth, requireRole("HR"), async (req, res) => {
  const { from, to } = req.query as { from?: string; to?: string };
  const { start, end } = parseDateRange(from, to);

  const entries = await prisma.moodEntry.findMany({
    where: { createdAt: { gte: start, lte: end } },
    include: { user: true },
    orderBy: { createdAt: "asc" }
  });

  const summariesMap = new Map<string, { mood: number; motivation: number; workload: number; count: number }>();
  entries.forEach((entry) => {
    const dept = entry.user.department;
    if (!summariesMap.has(dept)) {
      summariesMap.set(dept, { mood: 0, motivation: 0, workload: 0, count: 0 });
    }
    const agg = summariesMap.get(dept)!;
    agg.mood += entry.mood;
    agg.motivation += entry.motivation;
    agg.workload += entry.workload;
    agg.count += 1;
  });

  const summaries = Array.from(summariesMap.entries()).map(([department, agg]) => ({
    department,
    averageMood: agg.count ? agg.mood / agg.count : 0,
    averageMotivation: agg.count ? agg.motivation / agg.count : 0,
    averageWorkload: agg.count ? agg.workload / agg.count : 0,
    count: agg.count
  }));

  const employees = await prisma.user.findMany({ where: { role: "EMPLOYEE" } });
  const settings = await getThreshold();
  const highRisk = [] as { name: string; department: string; dropPercent: number }[];

  for (const employee of employees) {
    const riskInfo = await computeRiskForUser(employee.id, settings.thresholdPercent);
    if (riskInfo.level === "high") {
      highRisk.push({
        name: employee.name,
        department: employee.department,
        dropPercent: riskInfo.dropPercent
      });
    }
  }

  const buffer = await createPdfReport(summaries, highRisk);
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", "attachment; filename=timely-report.pdf");
  return res.send(buffer);
});

router.get("/reports/weekly/excel", requireAuth, requireRole("HR"), async (req, res) => {
  const { from, to } = req.query as { from?: string; to?: string };
  const { start, end } = parseDateRange(from, to);

  const entries = await prisma.moodEntry.findMany({
    where: { createdAt: { gte: start, lte: end } },
    include: { user: true },
    orderBy: { createdAt: "asc" }
  });

  const buffer = await createExcelReport(entries);
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", "attachment; filename=timely-report.xlsx");
  return res.send(Buffer.from(buffer));
});

router.get("/reports/weekly/csv", requireAuth, requireRole("HR"), async (req, res) => {
  const { from, to } = req.query as { from?: string; to?: string };
  const { start, end } = parseDateRange(from, to);

  const entries = await prisma.moodEntry.findMany({
    where: { createdAt: { gte: start, lte: end } },
    include: { user: true },
    orderBy: { createdAt: "asc" }
  });

  const csv = createCsvReport(entries);
  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", "attachment; filename=timely-report.csv");
  return res.send(csv);
});

export default router;
