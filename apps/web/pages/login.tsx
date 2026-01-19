import { FormEvent, useState } from "react";
import { useRouter } from "next/router";
import { saveAuth } from "../lib/auth";
import { apiFetch } from "../lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    const response = await apiFetch("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password })
    });

    if (!response.ok) {
      setError("Login failed. Check credentials.");
      return;
    }

    const data = await response.json();
    saveAuth(data.token, data.user);

    if (data.user.role === "HR") {
      router.push("/hr/dashboard");
    } else {
      router.push("/employee/survey");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center gradient-panel px-4">
      <div className="bg-white shadow-xl rounded-2xl p-8 w-full max-w-md border border-amber-100">
        <h1 className="text-2xl font-semibold mb-2">TIMELY</h1>
        <p className="text-sm text-slate-600 mb-6">Secure mood tracking for employees and HR.</p>
        <form onSubmit={onSubmit} className="space-y-4">
          <label className="block">
            <span className="text-sm text-slate-600">Email</span>
            <input
              type="email"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label className="block">
            <span className="text-sm text-slate-600">Password</span>
            <input
              type="password"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>
          {error && <div className="text-sm text-rose-600">{error}</div>}
          <button
            type="submit"
            className="w-full bg-slate-900 text-white rounded-xl py-2 font-semibold"
          >
            Sign in
          </button>
        </form>
      </div>
    </div>
  );
}
