"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { verifyPayment } from "@/lib/api";

function PaymentResult() {
  const params = useSearchParams();
  const reference = params.get("reference");
  const [status, setStatus] = useState("VERIFYING");
  const [message, setMessage] = useState("Confirming your payment securely with Paystack...");

  useEffect(() => {
    let active = true;
    if (!reference) {
      Promise.resolve().then(() => {
        if (!active) return;
        setStatus("ERROR");
        setMessage("No payment reference was found. Check your orders or contact support.");
      });
      return () => { active = false; };
    }
    verifyPayment(reference).then((result) => {
      if (!active) return;
      const paid = result.paid === true || result.status === "SUCCESS" || result.payment_status === "PAID";
      setStatus(paid ? "SUCCESS" : "PENDING");
      setMessage(paid ? "Your payment has been confirmed. Thank you for shopping with OfficialBamClothings." : "Paystack has not confirmed a successful payment yet. Please check your order status before trying again.");
    }).catch((error) => {
      if (!active) return;
      setStatus("ERROR");
      setMessage(error.response?.data?.message || "We could not verify this payment right now. Please check your order before making another payment.");
    });
    return () => { active = false; };
  }, [reference]);

  return <main className="shop-page"><header className="shop-topbar"><Link href="/" className="shop-brand">OFFICIAL<span>BAM</span><small>CLOTHINGS</small></Link></header><section className="payment-result"><p className="eyebrow">PAYMENT STATUS</p><h1>{status === "SUCCESS" ? "Payment confirmed" : status === "VERIFYING" ? "Verifying payment" : status === "PENDING" ? "Payment pending" : "Payment needs attention"}</h1><p>{message}</p>{reference && <small>Reference: {reference}</small>}<Link href="/account" className="cart-continue-button">GO TO MY ACCOUNT</Link><Link href="/shop" className="cart-summary-link">Continue shopping</Link></section><footer className="shop-footer">© {new Date().getFullYear()} OfficialBamClothings. All rights reserved.</footer></main>;
}

export default function PaymentCallbackPage() {
  return <Suspense fallback={<main className="shop-page"><section className="payment-result">Checking payment status...</section></main>}><PaymentResult /></Suspense>;
}
