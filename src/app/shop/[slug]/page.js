"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, RefreshCw } from "lucide-react";
import { getProducts, getProductImage, getActiveVariants, formatMoney } from "@/lib/api";

export default function ProductDetailsPage() {
  const params = useParams();
  const slug = params.slug;
  const [product, setProduct] = useState(null);
  const [selectedVariantId, setSelectedVariantId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProduct() {
      setLoading(true);
      setError("");

      try {
        // The backend currently exposes the public catalogue list, but no
        // confirmed product-by-slug route. Find the product in that list.
        const result = await getProducts();
        const match = result.products.find((item) => item.slug === slug);

        if (!active) return;

        if (!match) {
          setError("This product could not be found in the current catalogue.");
          setProduct(null);
          return;
        }

        setProduct(match);
        const activeVariants = getActiveVariants(match);
        setSelectedVariantId(activeVariants[0]?.id || "");
      } catch (err) {
        if (active) setError(err.response?.data?.message || err.message || "Unable to load this product.");
      } finally {
        if (active) setLoading(false);
      }
    }

    if (slug) loadProduct();
    return () => { active = false; };
  }, [slug]);

  const variants = useMemo(() => getActiveVariants(product), [product]);
  const selectedVariant = variants.find((variant) => String(variant.id) === String(selectedVariantId)) || variants[0];
  const image = getProductImage(product);

  return (
    <main className="shop-page">
      <header className="shop-topbar">
        <Link href="/" className="shop-brand">OFFICIAL<span>BAM</span><small>CLOTHINGS</small></Link>
        <nav className="shop-nav" aria-label="Product navigation"><Link href="/">HOME</Link><Link href="/shop" className="active">SHOP</Link></nav>
        <Link href="/shop" className="shop-home-link">BACK TO SHOP</Link>
      </header>

      <section className="product-detail">
        <div className="breadcrumbs"><Link href="/">Home</Link> / <Link href="/shop">Shop</Link> / {product?.name || "Product"}</div>

        {loading && <div className="product-message"><div className="loading-spinner" /><p>Loading product details...</p></div>}

        {!loading && error && (
          <div className="product-message">
            <h3>Product unavailable</h3>
            <p>{error}</p>
            <Link href="/shop" className="retry-button"><ArrowLeft size={15} /> Return to shop</Link>
          </div>
        )}

        {!loading && !error && product && (
          <div className="product-detail-grid">
            <div className="detail-image" style={image ? { backgroundImage: "url(" + image + ")" } : undefined}>
              {!image && <div className="product-placeholder"><span>OFFICIALBAM</span><strong>{product.name}</strong><small>PREMIUM COLLECTION</small></div>}
            </div>

            <div className="detail-info">
              <p className="eyebrow">{product.category?.name || product.collection_type || "OFFICIALBAM COLLECTION"}</p>
              <h1>{product.name}</h1>
              <p className="detail-price">{selectedVariant ? formatMoney(selectedVariant.price_minor, selectedVariant.currency_code) : "Price unavailable"}</p>
              {product.short_description && <p className="detail-description">{product.short_description}</p>}
              {product.description && <p className="detail-description">{product.description}</p>}

              {variants.length > 0 && (
                <>
                  <span className="detail-label">CHOOSE AN OPTION</span>
                  <div className="variant-list">
                    {variants.map((variant) => {
                      const label = [variant.size, variant.color].filter(Boolean).join(" / ") || variant.sku;
                      return (
                        <button
                          type="button"
                          key={variant.id}
                          className={"variant-option" + (String(selectedVariantId) === String(variant.id) ? " selected" : "")}
                          onClick={() => setSelectedVariantId(String(variant.id))}
                        >
                          {label || "Select"}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              <p className="detail-note">
                Product availability and options are shown from the live OfficialBamClothings catalogue.
                Online ordering will be enabled when the cart and checkout flow are connected.
              </p>
              <Link href="/shop" className="back-to-shop"><ArrowLeft size={14} /> Continue shopping</Link>
            </div>
          </div>
        )}
      </section>

      <footer className="shop-footer">© {new Date().getFullYear()} OfficialBamClothings. All rights reserved.</footer>
    </main>
  );
}
