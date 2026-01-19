import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/router";
import { apiFetch } from "../../../lib/api";
import { getUser } from "../../../lib/auth";
import type { MoodEntry } from "@timely/shared";

export default function EmployeePage() {
  const router = useRouter();
  const { id } = router.query as { id?: string };
  const [employee, setEmployee] = useState<any | null>(null);
  const [entries, setEntries] = useState<MoodEntry[]>([]);
  const [risk, setRisk] = useState<any | null>(null);
  const [recommendations, setRecommendations] = useState<string[]>([]);

  useEffect(() => {
    const user = getUser();
    if (!user) {
      router.replace("/login");
    } else if (user.role !== "HR") {
      router.replace("/employee/survey");
    }
  }, [router]);

  useEffect(() => {
    if (!id) return;
    apiFetch(`/hr/employees/${id}`).then(async (response) => {
      if (!response.ok) return;
      const data = await response.json();
      setEmployee(data.employee);
      setEntries(data.entries);
      setRisk(data.risk);
      setRecommendations(data.recommendations || []);
    });
  }, [id]);

  const latest = useMemo(() => entries[entries.length - 1], [entries]);

  if (!employee) {
    return <div className="min-h-screen gradient-panel" />;
  }

  return (
    <div className="min-h-screen gradient-panel px-4 py-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <header className="bg-white rounded-2xl shadow-xl p-6 border border-amber-100">
          <h1 className="text-2xl font-semibold">{employee.name}</h1>
          <div className="text-sm text-slate-600">
            {employee.department} · tenure {employee.tenureMonths} months
          </div>
          {risk && (
            <div className="mt-3 text-sm text-rose-600">
              Risk: {risk.level} (drop {risk.dropPercent.toFixed(1)}%)
            </div>
          )}
        </header>

        <section className="bg-white rounded-2xl shadow-xl p-6 border border-amber-100">
          <h2 className="text-lg font-semibold mb-2">Latest response</h2>
          {latest ? (
            <div className="text-sm text-slate-700 space-y-1">
              <div>Overall: {latest.overall}</div>
              <div>Interest: {latest.interest}</div>
              <div>Meaning: {latest.meaning}</div>
              <div>Calm: {latest.calm}</div>
              <div>Comfort: {latest.comfort}</div>
              <div>Overtime: {latest.overtime}</div>
              <div>Energy: {latest.energy}</div>
              <div>Support: {latest.support}</div>
              <div>Speak up: {latest.speakUp}</div>
              <div>Balance: {latest.balance}</div>
              <div>Date: {latest.createdAt.slice(0, 10)}</div>
            </div>
          ) : (
            <div className="text-sm text-slate-500">No entries yet.</div>
          )}
        </section>

        <section className="bg-white rounded-2xl shadow-xl p-6 border border-amber-100">
          <h2 className="text-lg font-semibold mb-2">Recommendations</h2>
          {recommendations.length ? (
            <ul className="list-disc pl-5 text-sm text-slate-700 space-y-2">
              {recommendations.map((rec) => (
                <li key={rec}>{rec}</li>
              ))}
            </ul>
          ) : (
            <div className="text-sm text-slate-500">No recommendations right now.</div>
          )}
        </section>

        <section className="bg-white rounded-2xl shadow-xl p-6 border border-amber-100">
          <h2 className="text-lg font-semibold mb-2">History</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="text-left text-slate-500">
                <tr>
                  <th className="py-2">Date</th>
                  <th className="py-2">Overall</th>
                  <th className="py-2">Interest</th>
                  <th className="py-2">Meaning</th>
                  <th className="py-2">Calm</th>
                  <th className="py-2">Comfort</th>
                  <th className="py-2">Overtime</th>
                  <th className="py-2">Energy</th>
                  <th className="py-2">Support</th>
                  <th className="py-2">Speak up</th>
                  <th className="py-2">Balance</th>
                  <th className="py-2">Comment</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.id} className="border-t">
                    <td className="py-2">{entry.createdAt.slice(0, 10)}</td>
                    <td className="py-2">{entry.overall}</td>
                    <td className="py-2">{entry.interest}</td>
                    <td className="py-2">{entry.meaning}</td>
                    <td className="py-2">{entry.calm}</td>
                    <td className="py-2">{entry.comfort}</td>
                    <td className="py-2">{entry.overtime}</td>
                    <td className="py-2">{entry.energy}</td>
                    <td className="py-2">{entry.support}</td>
                    <td className="py-2">{entry.speakUp}</td>
                    <td className="py-2">{entry.balance}</td>
                    <td className="py-2">{entry.comment || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
