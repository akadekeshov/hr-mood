import PDFDocument from "pdfkit";
import ExcelJS from "exceljs";
import { MoodEntry, User } from "@prisma/client";

export type ReportEntry = MoodEntry & { user: User };

export type DepartmentSummary = {
  department: string;
  averageMood: number;
  averageMotivation: number;
  averageWorkload: number;
  count: number;
};

export const createPdfReport = async (
  summaries: DepartmentSummary[],
  highRisk: { name: string; department: string; dropPercent: number }[]
) => {
  const doc = new PDFDocument({ margin: 40 });
  const chunks: Buffer[] = [];

  doc.on("data", (chunk) => chunks.push(chunk));

  doc.fontSize(20).text("TIMELY Weekly Report", { align: "left" });
  doc.moveDown();
  doc.fontSize(14).text("Department Summary");
  doc.moveDown(0.5);

  summaries.forEach((summary) => {
    doc
      .fontSize(11)
      .text(
        `${summary.department}: mood ${summary.averageMood.toFixed(1)}, motivation ${summary.averageMotivation.toFixed(1)}, workload ${summary.averageWorkload.toFixed(1)} (n=${summary.count})`
      );
  });

  doc.moveDown();
  doc.fontSize(14).text("High-Risk Employees");
  doc.moveDown(0.5);

  if (highRisk.length === 0) {
    doc.fontSize(11).text("No high-risk employees in the selected period.");
  } else {
    highRisk.forEach((item) => {
      doc
        .fontSize(11)
        .text(`${item.name} (${item.department}) - drop ${item.dropPercent.toFixed(1)}%`);
    });
  }

  doc.end();

  return new Promise<Buffer>((resolve) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));
  });
};

export const createExcelReport = async (entries: ReportEntry[]) => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Mood Entries");

  sheet.columns = [
    { header: "Date", key: "date", width: 16 },
    { header: "Employee", key: "employee", width: 20 },
    { header: "Department", key: "department", width: 16 },
    { header: "Overall", key: "overall", width: 10 },
    { header: "Interest", key: "interest", width: 10 },
    { header: "Meaning", key: "meaning", width: 10 },
    { header: "Calm", key: "calm", width: 10 },
    { header: "Comfort", key: "comfort", width: 10 },
    { header: "Overtime", key: "overtime", width: 10 },
    { header: "Energy", key: "energy", width: 10 },
    { header: "Support", key: "support", width: 10 },
    { header: "SpeakUp", key: "speakUp", width: 10 },
    { header: "Balance", key: "balance", width: 10 },
    { header: "Mood", key: "mood", width: 10 },
    { header: "Motivation", key: "motivation", width: 12 },
    { header: "Workload", key: "workload", width: 12 },
    { header: "Comment", key: "comment", width: 30 }
  ];

  entries.forEach((entry) => {
    sheet.addRow({
      date: entry.createdAt.toISOString().slice(0, 10),
      employee: entry.user.name,
      department: entry.user.department,
      overall: entry.overall,
      interest: entry.interest,
      meaning: entry.meaning,
      calm: entry.calm,
      comfort: entry.comfort,
      overtime: entry.overtime,
      energy: entry.energy,
      support: entry.support,
      speakUp: entry.speakUp,
      balance: entry.balance,
      mood: entry.mood,
      motivation: entry.motivation,
      workload: entry.workload,
      comment: entry.comment || ""
    });
  });

  return workbook.xlsx.writeBuffer();
};

export const createCsvReport = (entries: ReportEntry[]) => {
  const header =
    "date,employee,department,overall,interest,meaning,calm,comfort,overtime,energy,support,speakUp,balance,mood,motivation,workload,comment";
  const lines = entries.map((entry) => {
    const safeComment = (entry.comment || "").replace(/\"/g, "\"\"");
    return [
      entry.createdAt.toISOString().slice(0, 10),
      entry.user.name,
      entry.user.department,
      entry.overall,
      entry.interest,
      entry.meaning,
      entry.calm,
      entry.comfort,
      entry.overtime,
      entry.energy,
      entry.support,
      entry.speakUp,
      entry.balance,
      entry.mood,
      entry.motivation,
      entry.workload,
      `\"${safeComment}\"`
    ].join(",");
  });
  return [header, ...lines].join("\n");
};
