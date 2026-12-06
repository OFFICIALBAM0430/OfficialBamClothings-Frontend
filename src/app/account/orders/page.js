"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { formatMoney, getCurrentUser, getCustomerOrders } from "@/lib/api";

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("en-NG", {
    day: "numeric", month: "long", year: "numeric",
  }).format(date);
}

function statusLabel(value) {
  return String(value || "UNKNOWN").replaceAll("_", " ");
}

export default function CustomerOrdersPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOrders = useCallback(async (requestedPage = 1) => {
    setLoading(true);
    setError("");
    try {
      const result = await getCustomerOrders({ page: requestedPage, limit: 10 });
      setOrders(Array.isArray(result.orders) ? result.orders : []);
      setPagination(result.pagination);
      setPage(requestedPage);
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Unable to load your orders.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      const current = getCurrentUser();
      if (!current || !sessionStorage.getItem("obc_access_token")) {
        router.replace("/login");
        return;
      }
      if (String(current.role || "").toUpperCase() !== "CUSTOMER") {
        router.replace("/admin");
        return;
      }
      setReady(true);
      loadOrders(1);
    });
    return () => { active = false; };
  }, [router, loadOrders]);

  if (!ready) return <main className="auth-page"><section className="auth-card"><p>Loading your orders...</p></section></main>;

  return (
    <main className="account-page">
      <header className="shop-topbar">
        <Link href="/" className="shop-brand">OFFICIAL<span>BAM</span><small>CLOTHINGS</small></Link>
        <nav className="shop-nav" aria-label="Order navigation"><Link href="/shop">SHOP</Link><Link href="/account">MY ACCOUNT</Link><Link href="/cart">SHOPPING BAG</Link></nav>
      </header>
      <section className="account-content orders-content">
        <p className="eyebrow">YOUR PURCHASES</p>
        <h1>Order history</h1>
        <p className="account-intro">Review your purchases, payment status and delivery progress.</p>
        {error && <div className="checkout-error cart-error" role="alert">{error}<button type="button" onClick={() => loadOrders(page)}>TRY AGAIN</button></div>}
        {loading ? <p className="account-muted">Loading your orders...</p> : !error && orders.length === 0 ? (
          <div className="account-empty-address"><h2>No orders yet</h2><p>Your completed checkout orders will appear here.</p><Link className="orders-shop-link" href="/shop">EXPLORE THE COLLECTION</Link></div>
        ) : (
          <div className="orders-list">
            {orders.map((order) => (
              <article className="order-card" key={order.id}>
                <div className="order-card-heading">
                  <div><span>ORDER NUMBER</span><strong>{order.order_number}</strong></div>
                  <div><span>PLACED</span><strong>{formatDate(order.createdAt || order.created_at)}</strong></div>
                  <div><span>ORDER TOTAL</span><strong>{formatMoney(order.total_minor, order.currency_code)}</strong></div>
                </div>
                <div className="order-card-body">
                  <div className="order-status-group">
                    <span className="order-status">{statusLabel(order.order_status)}</span>
                    <span className="order-status-sub">Payment: {statusLabel(order.payment_status)}</span>
                    <span className="order-status-sub">Fulfilment: {statusLabel(order.fulfilment_status)}</span>
                  </div>
                  <div className="order-card-items">
                    {(order.items || []).slice(0, 2).map((item) => (
                      <p key={item.id}>{item.product_name_snapshot} · Qty {item.quantity}</p>
                    ))}
                    {(order.items || []).length > 2 && <small>+{order.items.length - 2} more item(s)</small>}
                  </div>
                  <Link className="order-view-link" href={`/account/orders/${order.id}`}>VIEW ORDER</Link>
                </div>
              </article>
            ))}
          </div>
        )}
        {pagination?.total_pages > 1 && (
          <div className="orders-pagination">
            <button type="button" disabled={loading || page <= 1} onClick={() => loadOrders(page - 1)}>PREVIOUS</button>
            <span>Page {pagination.page} of {pagination.total_pages}</span>
            <button type="button" disabled={loading || page >= pagination.total_pages} onClick={() => loadOrders(page + 1)}>NEXT</button>
          </div>
        )}
        <div className="account-bottom-links"><Link href="/account">BACK TO MY ACCOUNT</Link><Link href="/shop">CONTINUE SHOPPING</Link></div>
      </section>
      <footer className="shop-footer">© {new Date().getFullYear()} OfficialBamClothings. All rights reserved.</footer>
    </main>
  );
}
