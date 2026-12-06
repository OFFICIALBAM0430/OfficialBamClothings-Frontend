"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { formatMoney, getCurrentUser, getCustomerOrder, initializePayment, downloadCustomerReceipt } from "@/lib/api";

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium", timeStyle: "short",
  }).format(date);
}

function readable(value) {
  return String(value || "UNKNOWN").replaceAll("_", " ");
}

function AddressCard({ title, address }) {
  if (!address) return null;
  return (
    <section className="order-detail-panel">
      <h2>{title}</h2>
      <strong>{address.recipient_name}</strong>
      <p>{address.address_line_1}{address.address_line_2 ? `, ${address.address_line_2}` : ""}</p>
      <p>{[address.city, address.state, address.postal_code, address.country].filter(Boolean).join(", ")}</p>
      <small>{address.phone}</small>
    </section>
  );
}

export default function CustomerOrderDetailPage() {
  const params = useParams();
  const router = useRouter();
  const orderId = params?.orderId;
  const [order, setOrder] = useState(null);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [paymentError, setPaymentError] = useState("");
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [reservationActive, setReservationActive] = useState(false);
  const [receiptBusy, setReceiptBusy] = useState(false);
  const [receiptError, setReceiptError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.resolve().then(async () => {
      if (!active) return;
      if (!getCurrentUser()) {
        router.replace("/login");
        return;
      }
      setReady(true);
      if (!orderId) return;
      try {
        const data = await getCustomerOrder(orderId);
        if (active) {
          setOrder(data);
          setReservationActive(Boolean(data.reservation_expires_at && new Date(data.reservation_expires_at).getTime() > Date.now()));
        }
      } catch (err) {
        if (active) setError(err.response?.data?.message || err.message || "Unable to load this order.");
      } finally {
        if (active) setLoading(false);
      }
    });
    return () => { active = false; };
  }, [orderId, router]);

  async function downloadReceipt() {
    if (!order?.id || receiptBusy) return;
    setReceiptBusy(true); setReceiptError("");
    try {
      const blob = await downloadCustomerReceipt(order.id);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `OfficialBamClothings-Receipt-${order.order_number}.pdf`;
      document.body.appendChild(link); link.click(); link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) { setReceiptError(err.response?.data?.message || err.message || "Unable to download receipt."); }
    finally { setReceiptBusy(false); }
  }

  async function resumePayment() {
    if (!order?.id || paymentBusy) return;
    setPaymentBusy(true);
    setPaymentError("");
    try {
      const payment = await initializePayment(order.id);
      if (!payment?.authorization_url) throw new Error("The payment provider did not return a checkout link. Please try again.");
      window.location.assign(payment.authorization_url);
    } catch (err) {
      setPaymentError(err.response?.data?.message || err.message || "Unable to restart payment.");
      setPaymentBusy(false);
    }
  }

  if (!ready) return <main className="auth-page"><section className="auth-card"><p>Loading order...</p></section></main>;

  return (
    <main className="account-page">
      <header className="shop-topbar">
        <Link href="/" className="shop-brand">OFFICIAL<span>BAM</span><small>CLOTHINGS</small></Link>
        <nav className="shop-nav" aria-label="Order navigation"><Link href="/shop">SHOP</Link><Link href="/account">MY ACCOUNT</Link><Link href="/cart">SHOPPING BAG</Link></nav>
      </header>
      <section className="account-content order-detail-content">
        <Link href="/account/orders" className="order-back-link">← BACK TO ORDER HISTORY</Link>
        {loading ? <p className="account-muted">Loading order details...</p> : error ? (
          <div className="checkout-error cart-error" role="alert">{error}<p>If this order does not belong to your account, it will not be displayed.</p><Link href="/account/orders">RETURN TO ORDER HISTORY</Link></div>
        ) : order ? (
          <>
            <p className="eyebrow">ORDER CONFIRMATION</p>
            <h1>{order.order_number}</h1>
            <p className="account-intro">Placed {new Date(order.createdAt || order.created_at).toLocaleString("en-NG")}</p>
            {order.payment_status === "PAID" && <div className="order-payment-resume"><div><strong>Your payment is confirmed</strong><p>Your official payment receipt is ready.</p></div><button type="button" onClick={downloadReceipt} disabled={receiptBusy}>{receiptBusy ? "PREPARING RECEIPT…" : "DOWNLOAD PDF RECEIPT"}</button>{receiptError && <p className="checkout-error" role="alert">{receiptError}</p>}</div>}
            <div className="order-detail-statuses">
              <div><span>ORDER STATUS</span><strong>{readable(order.order_status)}</strong></div>
              <div><span>PAYMENT STATUS</span><strong>{readable(order.payment_status)}</strong></div>
              <div><span>FULFILMENT</span><strong>{readable(order.fulfilment_status)}</strong></div>
            </div>
            <section className="order-detail-panel">
              <h2>Items ordered</h2>
              <div className="order-detail-items">
                {(order.items || []).map((item) => (
                  <div className="order-detail-item" key={item.id}>
                    <div><strong>{item.product_name_snapshot}</strong><small>SKU: {item.sku_snapshot}{item.size_snapshot ? ` · Size: ${item.size_snapshot}` : ""}{item.color_snapshot ? ` · ${item.color_snapshot}` : ""}</small><small>Quantity: {item.quantity}</small></div>
                    <strong>{formatMoney(item.line_total_minor, order.currency_code)}</strong>
                  </div>
                ))}
              </div>
              <div className="order-price-lines">
                <div><span>Subtotal</span><strong>{formatMoney(order.subtotal_minor, order.currency_code)}</strong></div>
                <div><span>Shipping</span><strong>{formatMoney(order.shipping_minor, order.currency_code)}</strong></div>
                {Number(order.discount_minor) > 0 && <div><span>Discount</span><strong>−{formatMoney(order.discount_minor, order.currency_code)}</strong></div>}
                <div className="order-grand-total"><span>Total</span><strong>{formatMoney(order.total_minor, order.currency_code)}</strong></div>
              </div>
            </section>
            <div className="order-detail-address-grid">
              <AddressCard title="Shipping address" address={order.shipping_address} />
              <AddressCard title="Billing address" address={order.billing_address} />
            </div>
            {(order.payments || []).length > 0 && (
              <section className="order-detail-panel">
                <h2>Payments</h2>
                {order.payments.map((payment) => (
                  <div className="order-timeline-row" key={payment.id}>
                    <div><strong>{payment.provider}</strong><small>{payment.provider_reference || "Payment reference pending"}</small></div>
                    <div><strong>{readable(payment.status)}</strong><small>{formatDate(payment.verified_at || payment.createdAt)}</small></div>
                    <strong>{formatMoney(payment.amount_minor, payment.currency_code)}</strong>
                  </div>
                ))}
              </section>
            )}
            {(order.refunds || []).length > 0 && (
              <section className="order-detail-panel">
                <h2>Refunds</h2>
                {order.refunds.map((refund) => (
                  <div className="order-timeline-row" key={refund.id}>
                    <div><strong>{readable(refund.status)}</strong><small>{refund.reason}</small></div>
                    <small>{formatDate(refund.completed_at || refund.processed_at || refund.createdAt)}</small>
                    <strong>{formatMoney(refund.amount_minor, refund.currency_code)}</strong>
                  </div>
                ))}
              </section>
            )}
            {(order.shipments || []).length > 0 && (
              <section className="order-detail-panel">
                <h2>Delivery tracking</h2>
                {order.shipments.map((shipment) => (
                  <div className="order-shipment" key={shipment.id}>
                    <div className="order-timeline-row">
                      <div><strong>{shipment.carrier_name || shipment.carrier_slug}</strong><small>Tracking: {shipment.tracking_number}</small></div>
                      <strong>{readable(shipment.status)}</strong>
                    </div>
                    {shipment.tracking_url && <a href={shipment.tracking_url} target="_blank" rel="noreferrer" className="order-tracking-link">TRACK SHIPMENT ↗</a>}
                    {shipment.estimated_delivery_at && <p className="account-muted">Estimated delivery: {formatDate(shipment.estimated_delivery_at)}</p>}
                    {(shipment.checkpoints || []).length > 0 && <div className="order-checkpoints">{shipment.checkpoints.slice().sort((a,b) => new Date(b.checkpoint_at) - new Date(a.checkpoint_at)).map((checkpoint) => <div key={checkpoint.id}><strong>{readable(checkpoint.status)}</strong><small>{checkpoint.message || checkpoint.location || [checkpoint.city, checkpoint.state, checkpoint.country_code].filter(Boolean).join(", ")}</small><small>{formatDate(checkpoint.checkpoint_at)}</small></div>)}</div>}
                  </div>
                ))}
              </section>
            )}
            {order.order_status === "PENDING_PAYMENT" && (
              <section className="order-payment-resume">
                <div>
                  <strong>Payment not completed</strong>
                  <p>{reservationActive
                    ? `Your stock is reserved until ${formatDate(order.reservation_expires_at)}. You can safely return to Paystack to complete payment.`
                    : `The stock reservation expired at ${formatDate(order.reservation_expires_at)}. Please place a new order from your shopping bag.`}</p>
                </div>
                {reservationActive && <button type="button" onClick={resumePayment} disabled={paymentBusy}>{paymentBusy ? "CONNECTING TO PAYSTACK..." : "CONTINUE TO PAYMENT"}</button>}
                {paymentError && <p className="checkout-error" role="alert">{paymentError}</p>}
                {!reservationActive && <Link href="/shop" className="order-view-link">SHOP AGAIN</Link>}
              </section>
            )}
          </>
        ) : null}
      </section>
      <footer className="shop-footer">© {new Date().getFullYear()} OfficialBamClothings. All rights reserved.</footer>
    </main>
  );
}
