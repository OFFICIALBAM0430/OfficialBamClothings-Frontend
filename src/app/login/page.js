"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { loginCustomer } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await loginCustomer(form);
      router.replace("/account");
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Unable to sign in. Check your details and verify your email.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="auth-page"><section className="auth-card">
    <Link href="/" className="auth-logo">OFFICIALBAM <span>CLOTHINGS</span><small>EST. 2026</small></Link>
    <p className="auth-eyebrow">WELCOME BACK</p><h1>Sign in.</h1><p className="auth-description">Access your account and continue exploring the collection.</p>
    <form onSubmit={submit}>
      <label>Email address<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" required /></label>
      <label>Password<input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="current-password" required /></label>
      {error && <p className="auth-alert error">{error}</p>}
      <button className="auth-submit" disabled={busy}>{busy ? "SIGNING IN..." : "SIGN IN"}</button>
    </form>
    <p className="auth-switch">New to OfficialBam? <Link href="/register">Create an account</Link></p>
    <Link href="/shop" className="auth-back">← BACK TO THE COLLECTION</Link>
  </section></main>;
}
