import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/router";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  BarChart,
  Bar
} from "recharts";
import { apiFetch, downloadReport } from "../../lib/api";
import { getUser } from "../../lib/auth";
import { io } from "socket.io-client";
import type { DashboardResponse, RiskLevel } from "@timely/shared";

export default function DashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [alert, setAlert] = useState<string | null>(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [department, setDepartment] = useState("");
  const [risk, setRisk] = useState<RiskLevel | "all">("high");

  useEffect(() => {
    const user = getUser();
    if (!user) {
      router.replace("/login");
    } else if (user.role !== "HR") {
      router.replace("/employee/survey");
    }
  }, [router]);

  const fetchData = async () => {
    const params = new URLSearchParams();
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    if (department) params.set("department", department);
    if (risk) params.set("risk", risk);

    const response = await apiFetch(`/hr/dashboard?${params.toString()}`);
    if (!response.ok) return;
    const payload = (await response.json()) as DashboardResponse;
    setData(payload);
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    const token = typeof window !== "undefined" ? localStorage.getItem("timely_token") : null;
    if (!token) return;

    const socket = io(process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000", {
      auth: { token }
    });

    socket.on("high-risk", (payload: any) => {
      setAlert(`High risk alert: ${payload.name} (${payload.department})`);
      fetchData();
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const trendData = useMemo(() => data?.trend || [], [data]);
  const todayMoodData = useMemo(() => data?.todayMood || [], [data]);

  return (
    <div className="min-h-screen gradient-panel px-4 py-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h1 className="text-3xl font-semibold">HR Dashboard</h1>
            <p className="text-sm text-slate-600">Data is visible only to HR.</p>
          </div>
          <div className="flex gap-2">
            <button
              className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm"
              onClick={() => router.push("/hr/settings")}
            >
              HR settings
            </button>
            <button
              className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm"
              onClick={() => downloadReport("pdf", from, to)}
            >
              Export PDF
            </button>
            <button
              className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm"
              onClick={() => downloadReport("excel", from, to)}
            >
              Export Excel
            </button>
            <button
              className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm"
              onClick={() => downloadReport("csv", from, to)}
            >
              Export CSV
            </button>
          </div>
        </header>

        {alert && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl">
            {alert}
          </div>
        )}

        <section className="bg-white rounded-2xl shadow-xl p-6 border border-amber-100">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <label className="text-sm text-slate-600">
              From
              <input
                type="date"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                value={from}
                onChange={(event) => setFrom(event.target.value)}
              />
            </label>
            <label className="text-sm text-slate-600">
              To
              <input
                type="date"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                value={to}
                onChange={(event) => setTo(event.target.value)}
              />
            </label>
            <label className="text-sm text-slate-600">
              Department
              <input
                type="text"
                placeholder="Engineering"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                value={department}
                onChange={(event) => setDepartment(event.target.value)}
              />
            </label>
            <label className="text-sm text-slate-600">
              Risk
              <select
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                value={risk}
                onChange={(event) => setRisk(event.target.value as RiskLevel | "all")}
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
                <option value="all">All</option>
              </select>
            </label>
          </div>
          <button
            className="mt-4 bg-slate-900 text-white px-4 py-2 rounded-xl"
            onClick={fetchData}
          >
            Apply filters
          </button>
        </section>

        <section className="bg-white rounded-2xl shadow-xl p-6 border border-amber-100">
          <h2 className="text-lg font-semibold mb-4">Team trend</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis domain={[0, 10]} />
                <Tooltip />
                <Line type="monotone" dataKey="mood" stroke="#0f766e" strokeWidth={2} />
                <Line type="monotone" dataKey="motivation" stroke="#e07a5f" strokeWidth={2} />
                <Line type="monotone" dataKey="workload" stroke="#1d4ed8" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="bg-white rounded-2xl shadow-xl p-6 border border-amber-100">
          <h2 className="text-lg font-semibold mb-4">Today mood by employee</h2>
          {todayMoodData.length ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={todayMoodData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis domain={[0, 10]} />
                  <Tooltip />
                  <Bar dataKey="mood" fill="#0f766e" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="text-sm text-slate-500">No check-ins for today yet.</div>
          )}
        </section>

        <section className="bg-white rounded-2xl shadow-xl p-6 border border-amber-100">
          <h2 className="text-lg font-semibold mb-4">High-risk employees</h2>
          <div className="space-y-4">
            {data?.highRisk?.length ? (
              data.highRisk.map((item) => (
                <div
                  key={item.user.id}
                  className="border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
                >
                  <div>
                    <div className="font-semibold">{item.user.name}</div>
                    <div className="text-sm text-slate-600">
                      {item.user.department} · drop {item.risk.dropPercent.toFixed(1)}% · {item.risk.level}
                    </div>
                    {item.recommendations.length > 0 && (
                      <div className="text-sm text-rose-600 mt-2">
                        {item.recommendations.join(" ")}
                      </div>
                    )}
                  </div>
                  <button
                    className="bg-slate-900 text-white px-4 py-2 rounded-xl"
                    onClick={() => router.push(`/hr/employee/${item.user.id}`)}
                  >
                    View profile
                  </button>
                </div>
              ))
            ) : (
              <div className="text-sm text-slate-500">No high-risk employees for the filters.</div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
