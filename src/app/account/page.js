"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getCurrentUser, logoutCustomer } from "@/lib/api";

export default function AccountPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      const current = getCurrentUser();
      if (!current) {
        router.replace("/login");
        return;
      }
      setUser(current);
      setReady(true);
    });
    return () => { active = false; };
  }, [router]);

  async function logout() {
    setBusy(true);
    try {
      await logoutCustomer();
    } finally {
      router.replace("/login");
    }
  }

  if (!ready) return <main className="auth-page"><section className="auth-card"><p>Loading your account...</p></section></main>;

  return <main className="auth-page"><section className="auth-card auth-status-card">
    <Link href="/" className="auth-logo">OFFICIALBAM <span>CLOTHINGS</span><small>EST. 2026</small></Link>
    <p className="auth-eyebrow">YOUR ACCOUNT</p><h1>Welcome, {user?.first_name || "back"}.</h1>
    <p className="auth-description">You are signed in to your OfficialBamClothings account.</p>
    <div className="account-details"><span>NAME</span><strong>{[user?.first_name, user?.last_name].filter(Boolean).join(" ")}</strong><span>EMAIL ADDRESS</span><strong>{user?.email}</strong><span>ACCOUNT TYPE</span><strong>{user?.role || "CUSTOMER"}</strong></div>
    <Link href="/shop" className="auth-submit auth-submit-link">EXPLORE THE COLLECTION</Link>
    <button className="auth-logout" onClick={logout} disabled={busy}>{busy ? "SIGNING OUT..." : "SIGN OUT"}</button>
  </section></main>;
}
