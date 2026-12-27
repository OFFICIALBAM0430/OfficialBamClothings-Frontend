"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { registerCustomer } from "@/lib/api";
import GoogleSignInButton from "@/components/GoogleSignInButton";
import PasswordInput from "@/components/PasswordInput";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ first_name: "", last_name: "", email: "", phone: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  function update(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await registerCustomer({ ...form, phone: form.phone.trim() || undefined });
      setSubmitted(true);
      const next = new URLSearchParams(window.location.search).get("next");
      window.setTimeout(() => router.push(next ? "/login?next=" + encodeURIComponent(next) : "/login"), 3500);
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Registration could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="auth-page"><section className="auth-card">
    <Link href="/" className="auth-logo brand-with-icon" aria-label="OfficialBamClothings home"><Image src="/IMG_20261227_144804_269.png" alt="" width={48} height={48} unoptimized /><span className="brand-wordmark">OFFICIAL<span>BAM</span><small>CLOTHINGS</small></span></Link>
    {submitted ? <><p className="auth-eyebrow">WELCOME TO THE HOUSE</p><h1>One step to go.</h1><p className="auth-description">Your account has been created. Check your inbox for the verification email, then follow its link to activate your account.</p><p className="auth-alert success">Verification email sent to {form.email}.</p><Link className="auth-submit auth-submit-link" href="/login">CONTINUE TO SIGN IN</Link></> : <>
      <p className="auth-eyebrow">CREATE YOUR ACCOUNT</p><h1>Join OfficialBam.</h1><p className="auth-description">Create an account for a more personal shopping experience.</p>
      <form onSubmit={submit}>
        <div className="auth-two-columns"><label>First name<input name="first_name" value={form.first_name} onChange={update} autoComplete="given-name" required /></label><label>Last name<input name="last_name" value={form.last_name} onChange={update} autoComplete="family-name" required /></label></div>
        <label>Email address<input type="email" name="email" value={form.email} onChange={update} autoComplete="email" required /></label>
        <label>Phone number <span className="auth-hint">Optional</span><input type="tel" name="phone" value={form.phone} onChange={update} autoComplete="tel" /></label>
        <PasswordInput label="Password" name="password" value={form.password} onChange={update} minLength={10} maxLength={128} autoComplete="new-password" hint="Use at least 10 characters." />
        {error && <p className="auth-alert error">{error}</p>}
        <button className="auth-submit" disabled={busy}>{busy ? "CREATING ACCOUNT..." : "CREATE ACCOUNT"}</button>
      </form>
      <div className="auth-divider"><span>OR</span></div><GoogleSignInButton onSuccess={() => {
      const requested = new URLSearchParams(window.location.search).get("next");
      const safeNext = requested && requested.startsWith("/") && !requested.startsWith("//") ? requested : "/account";
      router.replace(safeNext);
    }} onError={setError} />
    <p className="auth-switch">Already have an account? <Link href={"/login" + (new URLSearchParams(typeof window !== "undefined" ? window.location.search : "").get("next") ? "?next=" + encodeURIComponent(new URLSearchParams(window.location.search).get("next")) : "")}>Sign in</Link></p>
    </>}
    <Link href="/shop" className="auth-back">← BACK TO THE COLLECTION</Link>
  </section></main>;
}
