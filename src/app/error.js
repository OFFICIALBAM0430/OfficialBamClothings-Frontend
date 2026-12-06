"use client";
import {useEffect} from "react";
import Link from "next/link";
export default function ErrorPage({error,reset}){useEffect(()=>{console.error("Storefront route error:",error);},[error]);return <main className="auth-page"><section className="auth-card"><p className="auth-eyebrow">A MOMENTARY INTERRUPTION</p><h1>Something went wrong.</h1><p className="auth-description">We couldn’t load this page. You can try again or return to the collection.</p><button className="auth-submit" onClick={()=>reset()}>TRY AGAIN</button><Link href="/shop" className="auth-back">BACK TO THE COLLECTION</Link></section></main>;}
