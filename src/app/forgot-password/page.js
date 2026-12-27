"use client";

import Link from "next/link";
import Image from "next/image";
import {useState} from "react";
import {requestPasswordReset} from "@/lib/api";

export default function ForgotPasswordPage(){
 const [email,setEmail]=useState("");const [busy,setBusy]=useState(false);const [error,setError]=useState("");const [sent,setSent]=useState(false);
 async function submit(e){e.preventDefault();setBusy(true);setError("");try{await requestPasswordReset(email.trim());setSent(true);}catch(err){setError(err.response?.data?.message||"We could not process your request. Please try again.");}finally{setBusy(false);}}
 return <main className="auth-page"><section className="auth-card"><Link href="/" className="auth-logo brand-with-icon" aria-label="OfficialBamClothings home"><Image src="/IMG_20261227_144804_269.png" alt="" width={48} height={48} unoptimized /><span className="brand-wordmark">OFFICIAL<span>BAM</span><small>CLOTHINGS</small></span></Link><p className="auth-eyebrow">ACCOUNT SECURITY</p><h1>Forgot password?</h1>{sent?<><p className="auth-description">If an active account exists for that email, password reset instructions have been sent. Check your inbox and spam folder.</p><Link className="auth-submit auth-submit-link" href="/login">BACK TO SIGN IN</Link></>:<><p className="auth-description">Enter the email address linked to your account. We’ll send a secure reset link if the account is active.</p><form onSubmit={submit}><label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" required/></label>{error&&<p className="auth-alert error">{error}</p>}<button className="auth-submit" disabled={busy}>{busy?"SENDING…":"SEND RESET LINK"}</button></form></>}<p className="auth-switch"><Link href="/login">Return to sign in</Link></p></section></main>;
}
