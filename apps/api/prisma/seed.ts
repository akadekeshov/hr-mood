import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const seed = async () => {
  const passwordHash = await bcrypt.hash("Password123!", 10);

  await prisma.hrSettings.upsert({
    where: { id: "default" },
    update: { thresholdPercent: 30 },
    create: { id: "default", thresholdPercent: 30 }
  });

  const hr = await prisma.user.upsert({
    where: { email: "hr@timely.local" },
    update: {},
    create: {
      email: "hr@timely.local",
      name: "HR Manager",
      role: "HR",
      department: "People",
      tenureMonths: 36,
      passwordHash
    }
  });

  const employees = [
    { email: "alice@timely.local", name: "Alice Stone", department: "Engineering", tenureMonths: 18 },
    { email: "bob@timely.local", name: "Bob Miller", department: "Marketing", tenureMonths: 10 },
    { email: "carol@timely.local", name: "Carol Lane", department: "Sales", tenureMonths: 24 }
  ];

  for (const employee of employees) {
    await prisma.user.upsert({
      where: { email: employee.email },
      update: {},
      create: {
        email: employee.email,
        name: employee.name,
        role: "EMPLOYEE",
        department: employee.department,
        tenureMonths: employee.tenureMonths,
        passwordHash
      }
    });
  }

  const allEmployees = await prisma.user.findMany({ where: { role: "EMPLOYEE" } });
  const today = new Date();

  for (const employee of allEmployees) {
    const entries = [] as any[];
    for (let i = 6; i >= 0; i -= 1) {
      const day = new Date(today);
      day.setDate(today.getDate() - i);
      const overall = Math.max(2, Math.min(9, 7 - i + (employee.name.startsWith("Bob") ? -2 : 0)));
      const interest = Math.max(2, Math.min(9, 6 - i + (employee.name.startsWith("Bob") ? -1 : 0)));
      const meaning = Math.max(2, Math.min(9, 6 - i));
      const calm = Math.max(2, Math.min(9, 6 - i + (employee.name.startsWith("Bob") ? -1 : 0)));
      const comfort = Math.max(2, Math.min(9, 6 + (i % 3)));
      const overtime = Math.max(2, Math.min(9, 6 + ((i + 1) % 3)));
      const energy = Math.max(2, Math.min(9, 6 - i + (employee.name.startsWith("Bob") ? -1 : 0)));
      const support = Math.max(2, Math.min(9, 7 - (i % 2)));
      const speakUp = Math.max(2, Math.min(9, 7 - (i % 3)));
      const balance = Math.max(2, Math.min(9, 6 - (i % 2)));
      const motivation = Math.round((interest + meaning + energy) / 3);
      const workload = Math.round(11 - (comfort + overtime) / 2);

      entries.push({
        userId: employee.id,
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
        mood: overall,
        motivation,
        workload,
        comment: i % 2 === 0 ? "Daily check-in" : null,
        createdAt: day
      });
    }
    await prisma.moodEntry.createMany({ data: entries });
  }

  console.log(`Seeded users: ${hr.email} + ${employees.length} employees`);
};

seed()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
