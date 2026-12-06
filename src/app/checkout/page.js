"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createAddress, createOrder, getAddresses, getShippingQuotes, initializePayment, formatMoney, validateCoupon, getCurrentUser, isCustomerSession } from "@/lib/api";

const emptyAddress = {
  address_type: "SHIPPING",
  recipient_name: "",
  phone: "",
  country_code: "NG",
  country: "Nigeria",
  state: "",
  city: "",
  postal_code: "",
  address_line_1: "",
  address_line_2: "",
  delivery_instructions: "",
};

export default function CheckoutPage() {
  const router = useRouter();
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [useDifferentBilling,setUseDifferentBilling]=useState(false);
  const [billingAddressId,setBillingAddressId]=useState("");
  const [form, setForm] = useState(emptyAddress);
  const [quotes, setQuotes] = useState([]);
  const [selectedQuoteId, setSelectedQuoteId] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingAddress, setSavingAddress] = useState(false);
  const [gettingQuotes, setGettingQuotes] = useState(false);
  const [paying, setPaying] = useState(false);
  const [couponCode,setCouponCode]=useState("");
  const [coupon,setCoupon]=useState(null);
  const [couponBusy,setCouponBusy]=useState(false);
  const [couponError,setCouponError]=useState("");
  const [couponMessage,setCouponMessage]=useState("");
  const [error, setError] = useState("");
  const idempotencyKeyRef = useRef("");

  const loadAddresses = useCallback(async () => {
    try {
      const data = await getAddresses();
      setAddresses(data);
      if (data.length) setSelectedAddressId(String(data[0].id));
    } catch (err) {
      if (err.response?.status === 401) router.replace("/login?next=/checkout");
      else setError(err.response?.data?.message || err.message || "Unable to load saved addresses.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      if (!isCustomerSession()) {
        router.replace(getCurrentUser() ? "/admin" : "/login?next=/checkout");
        return;
      }
      loadAddresses();
    });
    return () => { active = false; };
  }, [loadAddresses, router]);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function saveAddress(event) {
    event.preventDefault();
    setSavingAddress(true);
    setError("");
    try {
      const address = await createAddress({
        ...form,
        postal_code: form.postal_code || null,
        address_line_2: form.address_line_2 || null,
        delivery_instructions: form.delivery_instructions || null,
        is_default: addresses.length === 0,
      });
      setAddresses((current) => [...current, address]);
      setSelectedAddressId(String(address.id));
      setQuotes([]);
      setSelectedQuoteId("");
      setForm(emptyAddress);
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Unable to save this address.");
    } finally {
      setSavingAddress(false);
    }
  }

  async function requestQuotes() {
    if (!selectedAddressId) {
      setError("Select or add a delivery address first.");
      return;
    }
    setGettingQuotes(true);
    setError("");
    setQuotes([]);
    setSelectedQuoteId("");
    try {
      const data = await getShippingQuotes(Number(selectedAddressId));
      setQuotes(data.quotes || []);
      if (data.quotes?.length) setSelectedQuoteId(data.quotes[0].quote_id);
      if (!data.quotes?.length) setError("No shipping services are currently available for this address.");
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Unable to calculate shipping.");
    } finally {
      setGettingQuotes(false);
    }
  }


  async function applyCoupon(event){
    event.preventDefault();setCouponBusy(true);setCouponError("");setCouponMessage("");setCoupon(null);
    try{const result=await validateCoupon(couponCode.trim());setCoupon(result);setCouponMessage(`Coupon ${result.code} applied. You save ${formatMoney(result.discount_minor,result.currency_code)}.`);}
    catch(err){setCouponError(err.response?.data?.message||"This coupon could not be applied.");}
    finally{setCouponBusy(false);}
  }

  function clearCoupon(){setCoupon(null);setCouponCode("");setCouponError("");setCouponMessage("");}

  async function proceedToPayment() {
    if (!selectedQuoteId) {
      setError("Choose a shipping service before continuing.");
      return;
    }
    setPaying(true);
    setError("");
    try {
      if (!idempotencyKeyRef.current) {
        idempotencyKeyRef.current = window.crypto?.randomUUID?.() || `obc-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      }
      const orderData = await createOrder(selectedQuoteId, useDifferentBilling ? Number(billingAddressId) : null, idempotencyKeyRef.current, coupon?.code || null);
      const order = orderData.order || orderData;
      const payment = await initializePayment(order.id);
      idempotencyKeyRef.current = "";
      if (!payment.authorization_url) throw new Error("The payment provider did not return a checkout link.");
      window.location.assign(payment.authorization_url);
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Unable to start checkout. Please try again.");
      setPaying(false);
    }
  }

  return (
    <main className="shop-page">
      <header className="shop-topbar">
        <Link href="/" className="shop-brand">OFFICIAL<span>BAM</span><small>CLOTHINGS</small></Link>
        <nav className="shop-nav"><Link href="/shop">SHOP</Link><Link href="/cart">SHOPPING BAG</Link></nav>
        <Link href="/account" className="shop-home-link">MY ACCOUNT</Link>
      </header>
      <section className="checkout-page">
        <p className="eyebrow">SECURE ORDER</p>
        <h1>Checkout</h1>
        <p className="cart-intro">Add your delivery details and choose an available shipping service.</p>
        {loading && <div className="product-message"><div className="loading-spinner" /><p>Loading your saved addresses...</p></div>}
        {!loading && (
          <div className="checkout-grid">
            <div className="checkout-main">
              <section className="checkout-panel">
                <h2>1. Delivery address</h2>
                {addresses.length > 0 && (
                  <div className="saved-address-list">
                    {addresses.map((address) => (
                      <label className={"saved-address" + (String(address.id) === selectedAddressId ? " selected" : "")} key={address.id}>
                        <input type="radio" name="savedAddress" value={address.id} checked={String(address.id) === selectedAddressId} onChange={() => { setSelectedAddressId(String(address.id)); setQuotes([]); setSelectedQuoteId(""); }} />
                        <span><strong>{address.recipient_name}</strong><small>{address.address_line_1}, {address.city}, {address.state}, {address.country}</small><small>{address.phone}</small></span>
                      </label>
                    ))}
                  </div>
                )}
                <h3>{addresses.length ? "Add another address" : "Enter your delivery address"}</h3>
                <form className="checkout-address-form" onSubmit={saveAddress}>
                  <label>Recipient name<input name="recipient_name" required minLength="2" value={form.recipient_name} onChange={updateField} /></label>
                  <label>Phone number<input name="phone" required minLength="7" value={form.phone} onChange={updateField} placeholder="+234..." /></label>
                  <div className="checkout-two-col">
                    <label>Country code<input name="country_code" required maxLength="2" value={form.country_code} onChange={(e) => setForm((v) => ({...v,country_code:e.target.value.toUpperCase()}))} /></label>
                    <label>Country<input name="country" required value={form.country} onChange={updateField} /></label>
                  </div>
                  <div className="checkout-two-col">
                    <label>State / Province<input name="state" required value={form.state} onChange={updateField} /></label>
                    <label>City<input name="city" required value={form.city} onChange={updateField} /></label>
                  </div>
                  <label>Address line 1<input name="address_line_1" required value={form.address_line_1} onChange={updateField} /></label>
                  <label>Address line 2 (optional)<input name="address_line_2" value={form.address_line_2} onChange={updateField} /></label>
                  <label>Postal code (optional)<input name="postal_code" value={form.postal_code} onChange={updateField} /></label>
                  <label>Delivery instructions (optional)<textarea name="delivery_instructions" value={form.delivery_instructions} onChange={updateField} rows="2" /></label>
                  <button className="checkout-secondary-button" disabled={savingAddress}>{savingAddress ? "SAVING..." : "SAVE DELIVERY ADDRESS"}</button>
                </form>
                {addresses.length > 0 && <button type="button" className="checkout-secondary-button" onClick={requestQuotes} disabled={gettingQuotes}>{gettingQuotes ? "CALCULATING..." : "CALCULATE SHIPPING FOR SELECTED ADDRESS"}</button>}
              </section>
              <section className="checkout-panel checkout-billing-panel">
                <h2>Billing details</h2>
                <label className="checkout-billing-toggle"><input type="checkbox" checked={useDifferentBilling} onChange={e=>{setUseDifferentBilling(e.target.checked);if(!e.target.checked)setBillingAddressId("");else{const saved=addresses.find(a=>["BILLING","BOTH"].includes(a.address_type));setBillingAddressId(saved?String(saved.id):"");}}}/> Use a different billing address</label>
                {useDifferentBilling&&<>{addresses.filter(a=>["BILLING","BOTH"].includes(a.address_type)).length>0?<label className="checkout-billing-select">Saved billing address<select value={billingAddressId} onChange={e=>setBillingAddressId(e.target.value)} required><option value="">Select billing address</option>{addresses.filter(a=>["BILLING","BOTH"].includes(a.address_type)).map(a=><option key={a.id} value={a.id}>{a.recipient_name} — {a.address_line_1}, {a.city}</option>)}</select></label>:<p className="account-muted">No billing address saved yet. <Link href="/account">Add a billing address in My Account</Link>.</p>}</>}
              </section>
              {quotes.length > 0 && (
                <section className="checkout-panel">
                  <h2>2. Shipping method</h2>
                  <div className="shipping-options">
                    {quotes.map((quote) => (
                      <label className={"shipping-option" + (selectedQuoteId === quote.quote_id ? " selected" : "")} key={quote.quote_id}>
                        <input type="radio" name="shippingQuote" checked={selectedQuoteId === quote.quote_id} onChange={() => setSelectedQuoteId(quote.quote_id)} />
                        <span><strong>{quote.service}</strong><small>{quote.min_delivery_days}–{quote.max_delivery_days} business days</small></span>
                        <b>{formatMoney(quote.shipping_minor, quote.currency_code)}</b>
                      </label>
                    ))}
                  </div>
                </section>
              )}
            </div>
            <aside className="checkout-summary">
              <h2>Payment</h2>
              <form className="checkout-coupon-form" onSubmit={applyCoupon}><label htmlFor="checkout-coupon">PROMOTION CODE</label><div><input id="checkout-coupon" value={couponCode} onChange={e=>setCouponCode(e.target.value.toUpperCase())} placeholder="Enter code" disabled={couponBusy||Boolean(coupon)}/>{coupon?<button type="button" onClick={clearCoupon}>REMOVE</button>:<button type="submit" disabled={couponBusy||!couponCode.trim()}>{couponBusy?"CHECKING…":"APPLY"}</button>}</div>{couponError&&<p className="checkout-error">{couponError}</p>}{couponMessage&&<p className="account-notice">{couponMessage}</p>}</form>
              {coupon&&<div className="checkout-coupon-summary"><span>Discount ({coupon.code})</span><strong>−{formatMoney(coupon.discount_minor,coupon.currency_code)}</strong></div>}
              <p>Your order will be created and stock reserved before Paystack payment begins.</p>
              <p>Shipping quote is valid for 20 minutes. Stock reservation lasts for a limited period after order creation.</p>
              <button type="button" className="cart-checkout-button" disabled={!selectedQuoteId || paying} onClick={proceedToPayment}>{paying ? "REDIRECTING TO PAYSTACK..." : "CONTINUE TO PAYMENT"}</button>
              <Link href="/cart" className="cart-summary-link">Return to shopping bag</Link>
            </aside>
          </div>
        )}
        {error && <div className="cart-error checkout-error" role="alert">{error}</div>}
      </section>
      <footer className="shop-footer">© {new Date().getFullYear()} OfficialBamClothings. All rights reserved.</footer>
    </main>
  );
}
