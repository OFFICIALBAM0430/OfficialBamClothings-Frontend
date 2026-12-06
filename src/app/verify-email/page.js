"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { verifyCustomerEmail } from "@/lib/api";

// React Strict Mode can replay effects in development. Share the same one-time
// verification request so the backend token is not consumed twice.
const verificationRequests = new Map();

function VerifyEmailContent() {
  const params = useSearchParams();
  const token = params.get("token");
  const [status, setStatus] = useState("loading");
  const [message, setMessage] = useState("Please wait while we verify your email address.");

  useEffect(() => {
    let active = true;
    if (!token) {
      Promise.resolve().then(() => {
        if (!active) return;
        setStatus("error");
        setMessage("This verification link is incomplete. Request a new verification email or contact support.");
      });
      return () => { active = false; };
    }
    let verificationRequest = verificationRequests.get(token);
    if (!verificationRequest) {
      verificationRequest = verifyCustomerEmail(token);
      verificationRequests.set(token, verificationRequest);
    }
    verificationRequest.then(() => {
      if (active) {
        setStatus("success");
        setMessage("Your email address has been verified. You can now sign in to your account.");
      }
    }).catch((err) => {
      if (active) {
        setStatus("error");
        setMessage(err.response?.data?.message || err.message || "This verification link is invalid or has expired.");
      }
    });
    return () => { active = false; };
  }, [token]);

  return <main className="auth-page"><section className="auth-card auth-status-card">
    <Link href="/" className="auth-logo">OFFICIALBAM <span>CLOTHINGS</span><small>EST. 2026</small></Link>
    <p className="auth-eyebrow">ACCOUNT VERIFICATION</p><h1>{status === "loading" ? "Verifying..." : status === "success" ? "You're verified." : "Verification issue."}</h1>
    <p className="auth-description">{message}</p>
    {status === "success" && <Link href="/login" className="auth-submit auth-submit-link">SIGN IN TO YOUR ACCOUNT</Link>}
    {status === "error" && <Link href="/register" className="auth-submit auth-submit-link">CREATE AN ACCOUNT</Link>}
  </section></main>;
}

export default function VerifyEmailPage() {
  return <Suspense fallback={<main className="auth-page"><section className="auth-card"><p>Loading verification...</p></section></main>}><VerifyEmailContent /></Suspense>;
}
