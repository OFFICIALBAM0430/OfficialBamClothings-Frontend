"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { loginCustomer, resendCustomerVerification } from "@/lib/api";
import GoogleSignInButton from "@/components/GoogleSignInButton";
import PasswordInput from "@/components/PasswordInput";

export default function LoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState("");

  async function resendVerification() {
    if (!form.email.trim()) {
      setResendMessage("Enter your email address above first.");
      return;
    }
    setResending(true);
    setResendMessage("");
    try {
      const response = await resendCustomerVerification(form.email.trim());
      setResendMessage(response.message || "If your account needs verification, a new email has been sent.");
    } catch (err) {
      setResendMessage(err.response?.data?.message || "Unable to resend the verification email right now.");
    } finally {
      setResending(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const session = await loginCustomer(form);
      const requested = new URLSearchParams(window.location.search).get("next");
      const safeNext = requested && requested.startsWith("/") && !requested.startsWith("//") ? requested : null;
      const role = String(session.user?.role || "").toUpperCase();
      router.replace(safeNext || (role === "ADMIN" || role === "SUPER_ADMIN" ? "/admin" : "/account"));
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Unable to sign in. Check your details and verify your email.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="auth-page"><section className="auth-card">
    <Link href="/" className="auth-logo brand-with-icon" aria-label="OfficialBamClothings home"><Image src="/IMG_20261227_144804_269.png" alt="" width={48} height={48} unoptimized /><span className="brand-wordmark">OFFICIAL<span>BAM</span><small>CLOTHINGS</small></span></Link>
    <p className="auth-eyebrow">WELCOME BACK</p><h1>Sign in.</h1><p className="auth-description">Access your account and continue exploring the collection.</p>
    <form onSubmit={submit}>
      <label>Email address<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" required /></label>
      <PasswordInput label="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="current-password" />
      <div className="auth-forgot-row"><Link href="/forgot-password">Forgot password?</Link></div>
      {error && <p className="auth-alert error">{error}</p>}
      <button className="auth-submit" disabled={busy}>{busy ? "SIGNING IN..." : "SIGN IN"}</button>
    </form>
    <div className="auth-divider"><span>OR</span></div><GoogleSignInButton onSuccess={() => {
      const requested = new URLSearchParams(window.location.search).get("next");
      const safeNext = requested && requested.startsWith("/") && !requested.startsWith("//") ? requested : "/account";
      router.replace(safeNext);
    }} onError={setError} />
    <button type="button" className="auth-resend-button" onClick={resendVerification} disabled={resending}>{resending ? "SENDING..." : "RESEND VERIFICATION EMAIL"}</button>
    {resendMessage && <p className="auth-resend-message" role="status">{resendMessage}</p>}
    <p className="auth-switch">New to OfficialBam? <Link href={"/register" + (new URLSearchParams(typeof window !== "undefined" ? window.location.search : "").get("next") ? "?next=" + encodeURIComponent(new URLSearchParams(window.location.search).get("next")) : "")}>Create an account</Link></p>
    <Link href="/shop" className="auth-back">← BACK TO THE COLLECTION</Link>
  </section></main>;
}
