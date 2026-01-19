import { prisma } from "../lib/prisma";

export type RiskLevel = "low" | "medium" | "high";

export type RiskResult = {
  level: RiskLevel;
  dropPercent: number;
};

export const getThreshold = async () => {
  const existing = await prisma.hrSettings.findFirst();
  if (existing) return existing;
  return prisma.hrSettings.create({ data: { thresholdPercent: 30 } });
};

export const computeRiskForUser = async (userId: string, thresholdPercent: number): Promise<RiskResult> => {
  const now = new Date();
  const since = new Date(now);
  since.setDate(now.getDate() - 7);

  const entries = await prisma.moodEntry.findMany({
    where: { userId, createdAt: { gte: since } },
    orderBy: { createdAt: "asc" }
  });

  if (entries.length === 0) {
    return { level: "low", dropPercent: 0 };
  }

  const latest = entries[entries.length - 1];
  const prior = entries.slice(0, -1);
  if (prior.length === 0) {
    return { level: "low", dropPercent: 0 };
  }

  const avgMood = prior.reduce((sum, entry) => sum + entry.mood, 0) / prior.length;
  if (avgMood <= 0) {
    return { level: "low", dropPercent: 0 };
  }

  const dropPercent = ((avgMood - latest.mood) / avgMood) * 100;
  if (dropPercent >= thresholdPercent) {
    return { level: "high", dropPercent };
  }
  if (dropPercent >= thresholdPercent * 0.6) {
    return { level: "medium", dropPercent };
  }
  return { level: "low", dropPercent };
};
