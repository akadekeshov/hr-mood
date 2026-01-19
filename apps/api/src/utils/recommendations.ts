import { MoodEntry } from "@prisma/client";

export const buildRecommendations = (entries: MoodEntry[]) => {
  const recommendations: string[] = [];
  if (entries.length === 0) return recommendations;

  const latest = entries[entries.length - 1];
  if (latest.mood <= 4 && latest.workload >= 7) {
    recommendations.push("Consider rest, task rotation, or a 1:1 check-in.");
  }

  const lastThree = entries.slice(-3);
  if (lastThree.length === 3) {
    const [a, b, c] = lastThree;
    if (a.motivation > b.motivation && b.motivation > c.motivation) {
      recommendations.push("Motivation is declining for 3 days. Discuss goals and feedback.");
    }
  }

  return recommendations;
};
