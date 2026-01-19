import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/router";
import { apiFetch } from "../../lib/api";
import { getUser } from "../../lib/auth";

export default function HrSettingsPage() {
  const router = useRouter();
  const [threshold, setThreshold] = useState(30);
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const user = getUser();
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role !== "HR") {
      router.replace("/employee/survey");
      return;
    }

    apiFetch("/hr/settings").then(async (response) => {
      if (!response.ok) {
        setLoading(false);
        return;
      }
      const data = await response.json();
      setThreshold(data.thresholdPercent);
      setLoading(false);
    });
  }, [router]);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setStatus(null);

    const response = await apiFetch("/hr/settings", {
      method: "PUT",
      body: JSON.stringify({ thresholdPercent: threshold })
    });

    if (!response.ok) {
      setStatus("Failed to update settings.");
      return;
    }

    setStatus("Settings saved.");
  };

  return (
    <div className="min-h-screen gradient-panel px-4 py-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <header className="bg-white rounded-2xl shadow-xl p-6 border border-amber-100">
          <h1 className="text-2xl font-semibold">HR Settings</h1>
          <p className="text-sm text-slate-600 mt-1">
            Configure risk sensitivity for high-risk alerts.
          </p>
        </header>

        <section className="bg-white rounded-2xl shadow-xl p-6 border border-amber-100">
          {loading ? (
            <div className="text-sm text-slate-500">Loading...</div>
          ) : (
            <form onSubmit={onSubmit} className="space-y-4">
              <label className="block">
                <span className="text-sm text-slate-600">
                  High-risk threshold (percent drop)
                </span>
                <input
                  type="number"
                  min={5}
                  max={80}
                  value={threshold}
                  onChange={(event) => setThreshold(Number(event.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                />
                <div className="text-xs text-slate-500 mt-1">
                  Example: 30 means a 30% drop vs 7-day average.
                </div>
              </label>

              {status && <div className="text-sm text-emerald-600">{status}</div>}

              <button
                type="submit"
                className="bg-slate-900 text-white px-6 py-2 rounded-xl font-semibold"
              >
                Save
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
