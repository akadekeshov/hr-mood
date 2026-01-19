import { getToken } from "./auth";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export const apiFetch = (path: string, options: RequestInit = {}) => {
  const token = getToken();
  const headers = new Headers(options.headers || {});
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  return fetch(`${API_URL}${path}`, { ...options, headers });
};

export const downloadReport = async (type: "pdf" | "excel" | "csv", from?: string, to?: string) => {
  const params = new URLSearchParams();
  if (from) params.set("from", from);
  if (to) params.set("to", to);

  const endpoint = type === "excel" ? "excel" : type;
  const response = await apiFetch(`/hr/reports/weekly/${endpoint}?${params.toString()}`);
  if (!response.ok) return;

  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  const ext = type === "excel" ? "xlsx" : type;
  link.href = url;
  link.download = `timely-report.${ext}`;
  link.click();
  window.URL.revokeObjectURL(url);
};
