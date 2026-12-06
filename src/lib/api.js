import axios from "axios";

const api = axios.create({
  baseURL:
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    "https://officialbamclothings-backend.onrender.com/api/v1",
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
  timeout: 30000,
});

function unwrapData(payload) {
  if (!payload || payload.success !== true) {
    throw new Error(payload?.message || "The server returned an unsuccessful response.");
  }
  return payload.data;
}

export async function getProducts() {
  const response = await api.get("/catalogue/products");
  const data = unwrapData(response.data);

  if (!Array.isArray(data)) {
    throw new Error("The product catalogue response was not a product list.");
  }

  return {
    products: data,
    pagination: response.data.pagination || null,
  };
}

export async function getCategories() {
  const response = await api.get("/catalogue/categories");
  const data = unwrapData(response.data);

  // The current API may return one category object or a list.
  if (Array.isArray(data)) return data;
  return data && typeof data === "object" ? [data] : [];
}

export function getActiveVariants(product) {
  return (product?.variants || []).filter(
    (variant) => String(variant.status || "").toUpperCase() === "ACTIVE"
  );
}

export function getProductImage(product) {
  const images = Array.isArray(product?.images) ? product.images : [];
  const primary = images.find((image) => image.is_primary);
  const selected = primary || images[0];
  return selected?.image_url || selected?.url || null;
}

export function formatMoney(minorAmount, currencyCode = "NGN") {
  if (minorAmount === null || minorAmount === undefined || minorAmount === "") {
    return "Price unavailable";
  }

  const amount = Number(minorAmount);
  if (!Number.isFinite(amount)) return "Price unavailable";

  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: currencyCode || "NGN",
    maximumFractionDigits: 2,
  }).format(amount / 100);
}

export function getStartingVariant(product) {
  const variants = getActiveVariants(product);
  if (!variants.length) return null;

  return variants.reduce((lowest, variant) => {
    if (!lowest) return variant;
    return Number(variant.price_minor) < Number(lowest.price_minor)
      ? variant
      : lowest;
  }, null);
}

export default api;
