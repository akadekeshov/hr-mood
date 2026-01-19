export type Role = "EMPLOYEE" | "HR";

export type User = {
  id: string;
  email: string;
  name: string;
  role: Role;
  department: string;
  tenureMonths: number;
};

export type MoodEntry = {
  id: string;
  userId: string;
  overall: number;
  interest: number;
  meaning: number;
  calm: number;
  comfort: number;
  overtime: number;
  energy: number;
  support: number;
  speakUp: number;
  balance: number;
  mood: number;
  motivation: number;
  workload: number;
  comment?: string | null;
  createdAt: string;
};

export type RiskLevel = "low" | "medium" | "high";

export type RiskInfo = {
  level: RiskLevel;
  dropPercent: number;
};

export type HighRiskItem = {
  user: User;
  latestEntry?: MoodEntry | null;
  risk: RiskInfo;
  recommendations: string[];
};

export type TrendPoint = {
  date: string;
  mood: number;
  motivation: number;
  workload: number;
};

export type TodayMoodPoint = {
  userId: string;
  name: string;
  department: string;
  mood: number;
};

export type DashboardResponse = {
  trend: TrendPoint[];
  highRisk: HighRiskItem[];
  settings: { thresholdPercent: number };
  todayMood: TodayMoodPoint[];
};
