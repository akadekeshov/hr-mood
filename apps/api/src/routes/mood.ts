import { Router } from "express";
import { prisma } from "../lib/prisma";
import { requireAuth, requireRole } from "../middleware/auth";
import { computeRiskForUser, getThreshold } from "../utils/risk";

const router = Router();

router.post("/", requireAuth, requireRole("EMPLOYEE"), async (req, res) => {
  const {
    overall,
    interest,
    meaning,
    calm,
    comfort,
    overtime,
    energy,
    support,
    speakUp,
    balance,
    comment
  } = req.body as {
    overall?: number;
    interest?: number;
    meaning?: number;
    calm?: number;
    comfort?: number;
    overtime?: number;
    energy?: number;
    support?: number;
    speakUp?: number;
    balance?: number;
    comment?: string;
  };

  const values = [
    overall,
    interest,
    meaning,
    calm,
    comfort,
    overtime,
    energy,
    support,
    speakUp,
    balance
  ];
  if (values.some((value) => typeof value !== "number" || value < 1 || value > 10)) {
    return res.status(400).json({ error: "All answers must be numbers between 1 and 10." });
  }

  const mood = overall!;
  const motivation = Math.round((interest! + meaning! + energy!) / 3);
  const workload = Math.round(11 - (comfort! + overtime!) / 2);

  const entry = await prisma.moodEntry.create({
    data: {
      overall: overall!,
      interest: interest!,
      meaning: meaning!,
      calm: calm!,
      comfort: comfort!,
      overtime: overtime!,
      energy: energy!,
      support: support!,
      speakUp: speakUp!,
      balance: balance!,
      mood,
      motivation,
      workload,
      comment: comment || null,
      userId: req.user!.id
    }
  });

  const settings = await getThreshold();
  const risk = await computeRiskForUser(req.user!.id, settings.thresholdPercent);

  if (risk.level === "high") {
    const io = req.app.get("io");
    if (io) {
      const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
      if (user) {
        io.to("hr").emit("high-risk", {
          userId: user.id,
          name: user.name,
          department: user.department,
          risk
        });
      }
    }
  }

  return res.json({ entry, risk });
});

export default router;
