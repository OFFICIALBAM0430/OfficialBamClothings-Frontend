"use client";

import Link from "next/link";
import Image from "next/image";
import {Suspense,useState} from "react";
import {useSearchParams,useRouter} from "next/navigation";
import {resetCustomerPassword} from "@/lib/api";
import PasswordInput from "@/components/PasswordInput";

function ResetPasswordForm(){
 const params=useSearchParams();const router=useRouter();const token=params.get("token")||"";const [password,setPassword]=useState("");const [confirm,setConfirm]=useState("");const [busy,setBusy]=useState(false);const [error,setError]=useState("");const [done,setDone]=useState(false);
 async function submit(e){e.preventDefault();setError("");if(password!==confirm){setError("Your passwords do not match.");return;}if(password.length<10){setError("Use at least 10 characters.");return;}setBusy(true);try{await resetCustomerPassword(token,password);setDone(true);}catch(err){setError(err.response?.data?.message||"This reset link may have expired. Request a new one.");}finally{setBusy(false);}}
 return <section className="auth-card"><Link href="/" className="auth-logo brand-with-icon" aria-label="OfficialBamClothings home"><Image src="/IMG_20261227_144804_269.png" alt="" width={48} height={48} unoptimized /><span className="brand-wordmark">OFFICIAL<span>BAM</span><small>CLOTHINGS</small></span></Link><p className="auth-eyebrow">ACCOUNT SECURITY</p><h1>Choose a new password.</h1>{done?<><p className="auth-description">Your password has been changed and all previous sessions have been signed out.</p><Link className="auth-submit auth-submit-link" href="/login">SIGN IN WITH NEW PASSWORD</Link></>:!token?<><p className="auth-alert error">This password reset link is missing or invalid.</p><Link href="/forgot-password">REQUEST A NEW LINK</Link></>:<form onSubmit={submit}><PasswordInput label="New password" minLength={10} maxLength={128} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} /><PasswordInput label="Confirm new password" minLength={10} maxLength={128} autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)} />{error&&<p className="auth-alert error">{error}</p>}<button className="auth-submit" disabled={busy}>{busy?"UPDATING…":"RESET PASSWORD"}</button></form>}</section>;
}
export default function ResetPasswordPage(){return <main className="auth-page"><Suspense fallback={<section className="auth-card">Loading secure reset form…</section>}><ResetPasswordForm/></Suspense></main>;}
