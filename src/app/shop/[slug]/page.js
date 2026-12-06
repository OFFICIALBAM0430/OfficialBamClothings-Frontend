"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getProductBySlug, getProductImage, getActiveVariants, formatMoney, addCartItem, getWishlist, addWishlistProduct, removeWishlistProduct } from "@/lib/api";

export default function ProductDetailsPage() {
  const params = useParams();
  const slug = params.slug;
  const router = useRouter();
  const [product, setProduct] = useState(null);
  const [selectedVariantId, setSelectedVariantId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [addingToCart, setAddingToCart] = useState(false);
  const [cartMessage, setCartMessage] = useState("");
  const [wishlisted,setWishlisted]=useState(false);
  const [wishlistBusy,setWishlistBusy]=useState(false);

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


  async function toggleWishlist(){
    if(typeof window==="undefined"||!sessionStorage.getItem("obc_access_token")){router.push("/login?next=/account/wishlist");return;}
    if(!product?.id)return;setWishlistBusy(true);setCartMessage("");
    try{if(wishlisted){await removeWishlistProduct(product.id);setWishlisted(false);setCartMessage("Removed from your wishlist.");}else{await addWishlistProduct(product.id);setWishlisted(true);setCartMessage("Saved to your wishlist.");}}
    catch(err){setCartMessage(err.response?.data?.message||"Could not update your wishlist.");}
    finally{setWishlistBusy(false);}
  }

  async function handleAddToCart() {
    if (!selectedVariant?.id) {
      setCartMessage("Please choose an available option first.");
      return;
    }
    if (typeof window === "undefined" || !sessionStorage.getItem("obc_access_token")) {
      router.push("/login");
      return;
    }
    setAddingToCart(true);
    setCartMessage("");
    try {
      await addCartItem(selectedVariant.id, 1);
      setCartMessage("Added to your shopping bag.");
    } catch (err) {
      setCartMessage(err.response?.data?.message || err.message || "Unable to add this item.");
    } finally {
      setAddingToCart(false);
    }
  }

  return (
    <main className="shop-page">
      <header className="shop-topbar">
        <Link href="/" className="shop-brand">OFFICIAL<span>BAM</span><small>CLOTHINGS</small></Link>
        <nav className="shop-nav" aria-label="Product navigation"><Link href="/">HOME</Link><Link href="/shop" className="active">SHOP</Link></nav>
        <div className="shop-header-links"><Link href="/account">MY ACCOUNT</Link><Link href="/account/wishlist">WISHLIST</Link><Link href="/cart">SHOPPING BAG</Link></div>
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

              <button type="button" className="wishlist-toggle-button" onClick={toggleWishlist} disabled={wishlistBusy}>{wishlistBusy?"SAVING…":wishlisted?"♥ SAVED TO WISHLIST":"♡ SAVE TO WISHLIST"}</button>
              <button type="button" className="add-to-cart-button" onClick={handleAddToCart} disabled={addingToCart || !selectedVariant}>
                {addingToCart ? "ADDING..." : "ADD TO SHOPPING BAG"}
              </button>
              {cartMessage && <p className="cart-feedback" role="status">{cartMessage}</p>}
              <p className="detail-note">Sign in to add this item to your shopping bag. Your selected option will be added to your account cart.</p>
              <div className="product-action-links">
                <Link href="/cart" className="back-to-shop">View shopping bag</Link>
                <Link href="/shop" className="back-to-shop"><ArrowLeft size={14} /> Continue shopping</Link>
              </div>
            </div>
          </div>
        )}
      </section>

      <footer className="shop-footer">© {new Date().getFullYear()} OfficialBamClothings. All rights reserved.</footer>
    </main>
  );
}
