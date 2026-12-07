"use client";

import { useState } from "react";
import { Activity, RefreshCw, AlertCircle, CheckCircle2, Clock3 } from "lucide-react";
import api from "@/lib/api";

const queues = [
  { key: "audit", title: "Financial audit outbox", path: "/financial-reconciliation/admin/audit-outbox" },
  { key: "notifications", title: "Notification outbox", path: "/financial-reconciliation/admin/notification-outbox" },
  { key: "emails", title: "Email notification outbox", path: "/financial-reconciliation/admin/email-notification-outbox" },
  { key: "webhooks", title: "Webhook inbox", path: "/financial-reconciliation/admin/webhook-inbox" },
];

export default function OperationsPage() {
  const [results, setResults] = useState({});
  const [loading, setLoading] = useState({});
  const [lastChecked, setLastChecked] = useState("");

  async function checkQueue(queue) {
    setLoading((current) => ({ ...current, [queue.key]: true }));
    try {
      const response = await api.get(queue.path);
      setResults((current) => ({ ...current, [queue.key]: { ok: true, data: response.data } }));
    } catch (error) {
      setResults((current) => ({
        ...current,
        [queue.key]: {
          ok: false,
          data: error.response?.data || { message: error.message || "Request failed." },
          status: error.response?.status || null,
        },
      }));
    } finally {
      setLoading((current) => ({ ...current, [queue.key]: false }));
      setLastChecked(new Date().toLocaleString());
    }
  }

  async function checkAll() {
    await Promise.all(queues.map(checkQueue));
  }

  return (
    <main>
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">PRODUCTION OPERATIONS</p>
          <h1>Queue health</h1>
          <p>Read-only status checks for the four production processing queues.</p>
        </div>
        <button className="admin-outline-button" onClick={checkAll} disabled={Object.values(loading).some(Boolean)}>
          <RefreshCw size={15} /> Check all queues
        </button>
      </div>
      <div className="admin-alert" style={{ marginBottom: 18 }}>
        These checks do not retry, delete, reconcile, or modify queue records. A fresh administrator MFA verification is required by the backend.
      </div>
      <div className="admin-stat-grid">
        {queues.map((queue) => {
          const result = results[queue.key];
          const busy = Boolean(loading[queue.key]);
          return (
            <section className="admin-panel" key={queue.key} style={{ minWidth: 0 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
                <Activity size={20} />
                {result ? (result.ok ? <CheckCircle2 size={19} /> : <AlertCircle size={19} />) : <Clock3 size={19} />}
              </div>
              <h2 style={{ marginTop: 14 }}>{queue.title}</h2>
              <p style={{ color: "var(--muted-foreground, #667085)", fontSize: 13 }}>
                {!result ? "Not checked yet" : result.ok ? "Request successful" : `Request failed${result.status ? ` (HTTP ${result.status})` : ""}`}
              </p>
              <button className="admin-outline-button" onClick={() => checkQueue(queue)} disabled={busy} style={{ marginTop: 12 }}>
                <RefreshCw size={14} /> {busy ? "Checking…" : "Check queue"}
              </button>
              {result && (
                <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", maxHeight: 300, overflow: "auto", padding: 12, marginTop: 14, borderRadius: 8, background: "rgba(127,127,127,.08)", fontSize: 12 }}>
                  {JSON.stringify(result.data, null, 2)}
                </pre>
              )}
            </section>
          );
        })}
      </div>
      {lastChecked && <p className="admin-form-hint" style={{ marginTop: 16 }}>Last checked: {lastChecked}</p>}
    </main>
  );
}
