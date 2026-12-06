"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getCart, updateCartItem, removeCartItem, getGuestCart, updateGuestCartItem, removeGuestCartItem, mergeGuestCart, formatMoney } from "@/lib/api";

export default function CartPage() {
  const router = useRouter();
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyItem, setBusyItem] = useState("");
  const [error, setError] = useState("");

  const loadCart = useCallback(async () => {
    setError("");
    try {
      if (sessionStorage.getItem("obc_access_token")) {
        await mergeGuestCart();
        const data = await getCart();
        setCart(data);
      } else {
        setCart(getGuestCart());
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Unable to load your shopping bag.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      if (!sessionStorage.getItem("obc_access_token")) {
        router.replace("/login");
        return;
      }
      loadCart();
    });
    return () => { active = false; };
  }, [loadCart, router]);

  async function changeQuantity(item, quantity) {
    if (quantity < 1 || quantity > 50) return;
    setBusyItem(String(item.id));
    try {
      const updated = sessionStorage.getItem("obc_access_token")
        ? await updateCartItem(item.id, quantity)
        : updateGuestCartItem(item.id, quantity);
      setCart(updated);
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Unable to update quantity.");
    } finally {
      setBusyItem("");
    }
  }

  async function removeItem(item) {
    setBusyItem(String(item.id));
    try {
      const updated = sessionStorage.getItem("obc_access_token")
        ? await removeCartItem(item.id)
        : removeGuestCartItem(item.id);
      setCart(updated);
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Unable to remove this item.");
    } finally {
      setBusyItem("");
    }
  }

  const items = cart?.items || [];

  return (
    <main className="shop-page">
      <header className="shop-topbar">
        <Link href="/" className="shop-brand">OFFICIAL<span>BAM</span><small>CLOTHINGS</small></Link>
        <nav className="shop-nav" aria-label="Shopping bag navigation"><Link href="/shop">CONTINUE SHOPPING</Link></nav>
        <div className="shop-header-links"><Link href="/account">MY ACCOUNT</Link><Link href="/cart" aria-current="page">SHOPPING BAG</Link></div>
      </header>
      <section className="cart-page">
        <p className="eyebrow">YOUR SELECTION</p>
        <h1>Shopping Bag</h1>
        <p className="cart-intro">Review your selected pieces before moving to checkout.</p>
        {loading && <div className="product-message"><div className="loading-spinner" /><p>Loading your shopping bag...</p></div>}
        {!loading && error && <div className="cart-error" role="alert">{error}<button type="button" onClick={loadCart}>Try again</button></div>}
        {!loading && !error && items.length === 0 && (
          <div className="cart-empty"><h2>Your shopping bag is empty</h2><p>Discover pieces from the OfficialBamClothings collection.</p><Link href="/shop" className="cart-continue-button">EXPLORE THE COLLECTION</Link></div>
        )}
        {!loading && !error && items.length > 0 && (
          <div className="cart-layout">
            <div className="cart-items">
              {items.map((item) => {
                const image = item.images?.find((entry) => entry.is_primary)?.image_url || item.images?.[0]?.image_url;
                return (
                  <article className="cart-item" key={item.id}>
                    <div className="cart-item-image" style={image ? { backgroundImage: `url("${image}")` } : undefined}>
                      {!image && <span>OFFICIALBAM</span>}
                    </div>
                    <div className="cart-item-info">
                      <p className="eyebrow">{item.product?.name || "OfficialBam product"}</p>
                      <h2>{[item.size, item.color].filter(Boolean).join(" / ") || item.sku}</h2>
                      <strong>{formatMoney(item.unit_price_minor, item.currency_code)}</strong>
                      <div className="cart-item-controls">
                        <button type="button" disabled={busyItem === String(item.id) || item.quantity <= 1} onClick={() => changeQuantity(item, item.quantity - 1)} aria-label="Decrease quantity">−</button>
                        <span>{item.quantity}</span>
                        <button type="button" disabled={busyItem === String(item.id) || item.quantity >= 50} onClick={() => changeQuantity(item, item.quantity + 1)} aria-label="Increase quantity">+</button>
                        <button type="button" className="cart-remove" disabled={busyItem === String(item.id)} onClick={() => removeItem(item)}>Remove</button>
                      </div>
                    </div>
                    <strong className="cart-line-total">{formatMoney(item.line_total_minor, item.currency_code)}</strong>
                  </article>
                );
              })}
            </div>
            <aside className="cart-summary">
              <h2>Order Summary</h2>
              <div><span>Items ({cart.item_count})</span><strong>{formatMoney(cart.subtotal_minor, cart.currency_code || "NGN")}</strong></div>
              <p>Shipping and delivery options are calculated during checkout.</p>
              <Link href={typeof window !== "undefined" && sessionStorage.getItem("obc_access_token") ? "/checkout" : "/login?next=/checkout"} className="cart-checkout-button">PROCEED TO CHECKOUT</Link>
              {!((typeof window !== "undefined") && sessionStorage.getItem("obc_access_token")) && <p className="cart-summary-link">Sign in or create an account to complete your purchase. Your shopping bag will be kept.</p>}
              <Link href="/shop" className="cart-summary-link">Continue shopping</Link>
            </aside>
          </div>
        )}
      </section>
      <footer className="shop-footer">© {new Date().getFullYear()} OfficialBamClothings. All rights reserved.</footer>
    </main>
  );
}
