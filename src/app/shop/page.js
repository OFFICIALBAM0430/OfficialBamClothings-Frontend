"use client";

import { useCallback, useEffect, useMemo, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, ArrowUpDown, RefreshCw } from "lucide-react";
import { getCategories, getProducts, getProductImage, getStartingVariant, formatMoney } from "@/lib/api";

async function fetchShopData(params = {}) {
  const productResult = await getProducts(params);
  let categories = [];

  try {
    categories = await getCategories();
  } catch {
    categories = [];
  }

  return { products: productResult.products, categories, pagination: productResult.pagination };
}

function ShopContent() {
  const searchParams = useSearchParams();
  const categoryFromUrl = searchParams.get("category")?.toLowerCase() || "all";
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const activeCategory = selectedCategory ?? categoryFromUrl;
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadShop = useCallback(async (page = 1, append = false) => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchShopData({ page, limit: 12 });
      setProducts((current) => append ? [...current, ...data.products] : data.products);
      setCategories(data.categories);
      setPagination(data.pagination);
    } catch (err) {
      setError(err.response?.data?.message || err.message || "We could not load the collection. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => loadShop(1, false));
  }, [loadShop]);

  const categoryOptions = useMemo(() => {
    const combined = new Map();

    categories.forEach((category) => {
      if (category?.slug) combined.set(category.slug, category);
    });

    products.forEach((product) => {
      const category = product.category;
      if (category?.slug && !combined.has(category.slug)) {
        combined.set(category.slug, category);
      }
    });

    return Array.from(combined.values());
  }, [categories, products]);

  const filteredProducts = useMemo(() => {
    let result = products.filter((product) => {
      if (activeCategory === "all") return true;

      const categorySlug = product.category?.slug?.toLowerCase();
      const collection = product.collection_type?.toLowerCase();

      return categorySlug === activeCategory || collection === activeCategory;
    });

    const query = search.trim().toLowerCase();
    if (query) {
      result = result.filter((product) =>
        [
          product.name,
          product.brand,
          product.short_description,
          product.description,
          product.category?.name,
          product.collection_type,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(query)
      );
    }

    result = [...result];

    if (sort === "price-low" || sort === "price-high") {
      result.sort((a, b) => {
        const aPrice = Number(getStartingVariant(a)?.price_minor ?? 0);
        const bPrice = Number(getStartingVariant(b)?.price_minor ?? 0);
        return sort === "price-low" ? aPrice - bPrice : bPrice - aPrice;
      });
    } else if (sort === "name") {
      result.sort((a, b) => a.name.localeCompare(b.name));
    }

    return result;
  }, [products, activeCategory, search, sort]);

  return (
    <main className="shop-page">
      <header className="shop-topbar">
        <Link href="/" className="shop-brand">OFFICIAL<span>BAM</span><small>CLOTHINGS</small></Link>
        <nav className="shop-nav" aria-label="Shop navigation">
          <Link href="/">HOME</Link>
          <Link href="/shop" className="active">SHOP</Link>
        </nav>
        <div className="shop-header-links"><Link href="/account">MY ACCOUNT</Link><Link href="/cart">SHOPPING BAG</Link></div>
      </header>

      <section className="shop-hero">
        <p className="eyebrow">OFFICIALBAMCLOTHINGS COLLECTION</p>
        <h1>Discover your style.</h1>
        <p>Explore carefully selected fashion for every expression of individuality.</p>
      </section>

      <section className="shop-content">
        <div className="shop-heading">
          <div><p className="eyebrow">THE COLLECTION</p><h2>Shop all products</h2></div>
          <span className="product-count">{loading ? "Loading products..." : (pagination?.total ?? products.length) + " products"}</span>
        </div>

        <div className="shop-toolbar">
          <label className="shop-search">
            <Search size={17} />
            <input
              type="search"
              placeholder="Search products..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search products"
            />
          </label>
          <label className="shop-sort">
            <ArrowUpDown size={15} />
            <select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort products">
              <option value="newest">Default order</option>
              <option value="name">Name: A to Z</option>
              <option value="price-low">Price: Low to high</option>
              <option value="price-high">Price: High to low</option>
            </select>
          </label>
        </div>

        <div className="shop-layout">
          <aside className="shop-sidebar">
            <h3><SlidersHorizontal size={16} /> CATEGORIES</h3>
            <button className={activeCategory === "all" ? "category-active" : ""} onClick={() => setSelectedCategory("all")}>All products</button>
            {categoryOptions.map((category) => (
              <button
                key={category.slug}
                className={activeCategory === category.slug ? "category-active" : ""}
                onClick={() => setSelectedCategory(category.slug)}
              >
                {category.name}
              </button>
            ))}
          </aside>

          <div className="shop-results">
            {loading && <div className="product-message"><div className="loading-spinner" /><p>Preparing the collection...</p></div>}

            {!loading && error && (
              <div className="product-message">
                <h3>We couldn&apos;t load the collection.</h3>
                <p>{error}</p>
                <button className="retry-button" onClick={loadShop}><RefreshCw size={15} /> Try again</button>
              </div>
            )}

            {!loading && !error && filteredProducts.length === 0 && (
              <div className="product-message">
                <h3>No products found</h3>
                <p>Try another search or choose a different category.</p>
                <button className="retry-button" onClick={() => { setSearch(""); setSelectedCategory("all"); }}>Clear filters</button>
              </div>
            )}

            {!loading && !error && filteredProducts.length > 0 && (
              <div className="product-grid">
                {filteredProducts.map((product) => {
                  const variant = getStartingVariant(product);
                  const image = getProductImage(product);

                  return (
                    <Link className="product-card" href={"/shop/" + product.slug} key={product.id}>
                      <div className="product-image" style={image ? { backgroundImage: "url(" + image + ")" } : undefined}>
                        {!image && (
                          <div className="product-placeholder">
                            <span>OFFICIALBAM</span>
                            <strong>{product.name}</strong>
                            <small>PREMIUM COLLECTION</small>
                          </div>
                        )}
                        {product.is_featured && <span className="product-tag">FEATURED</span>}
                      </div>
                      <div className="product-information">
                        <p className="product-category">{product.category?.name || product.collection_type || "COLLECTION"}</p>
                        <h3>{product.name}</h3>
                        {product.short_description && <p className="product-description">{product.short_description}</p>}
                        <div className="product-card-bottom">
                          <strong>{variant ? formatMoney(variant.price_minor, variant.currency_code) : "Price unavailable"}</strong>
                          <span>{variant?.color || variant?.size || ""}</span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
            {!loading && !error && pagination && pagination.page < pagination.pages && (
              <div className="shop-load-more"><button onClick={() => loadShop(pagination.page + 1, true)} disabled={loading}>LOAD MORE PRODUCTS</button></div>
            )}
          </div>
        </div>
      </section>

      <footer className="shop-footer shop-footer-links">© {new Date().getFullYear()} OfficialBamClothings. <Link href="/about">About</Link><Link href="/contact">Contact</Link><Link href="/faq">FAQ</Link><Link href="/shipping">Shipping</Link><Link href="/returns">Returns</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></footer>
    </main>
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<main className="shop-page"><div className="product-message"><p>Preparing the collection...</p></div></main>}>
      <ShopContent />
    </Suspense>
  );
}
