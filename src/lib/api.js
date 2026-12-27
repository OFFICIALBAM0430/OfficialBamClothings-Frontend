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

export async function getProducts(params = {}) {
  const response = await api.get("/catalogue/products", { params });
  const data = unwrapData(response.data);

  if (!Array.isArray(data)) {
    throw new Error("The product catalogue response was not a product list.");
  }

  return {
    products: data,
    pagination: response.data.pagination || null,
  };
}

export async function getProductBySlug(slug) {
  const response = await api.get(`/catalogue/products/${encodeURIComponent(slug)}`);
  return unwrapData(response.data);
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

// Customer authentication session helpers (MVP browser session).
export function saveAuthSession(data) {
  if (typeof window === "undefined") return;
  sessionStorage.setItem("obc_access_token", data.access_token);
  sessionStorage.setItem("obc_refresh_token", data.refresh_token);
  sessionStorage.setItem("obc_user", JSON.stringify(data.user));
}

export function clearAuthSession() {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem("obc_access_token");
  sessionStorage.removeItem("obc_refresh_token");
  sessionStorage.removeItem("obc_user");
}

export function getCurrentUser() {
  if (typeof window === "undefined") return null;
  try {
    const value = sessionStorage.getItem("obc_user");
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}

export function isCustomerSession() {
  return Boolean(
    typeof window !== "undefined" &&
    sessionStorage.getItem("obc_access_token") &&
    String(getCurrentUser()?.role || "").toUpperCase() === "CUSTOMER"
  );
}

export function isAdminSession() {
  const role = String(getCurrentUser()?.role || "").toUpperCase();
  return Boolean(
    typeof window !== "undefined" &&
    sessionStorage.getItem("obc_access_token") &&
    (role === "ADMIN" || role === "SUPER_ADMIN")
  );
}

let refreshRequest = null;

async function refreshAuthSession() {
  if (typeof window === "undefined") throw new Error("Your session has expired. Please sign in again.");
  const refreshToken = sessionStorage.getItem("obc_refresh_token");
  if (!refreshToken) throw new Error("Your session has expired. Please sign in again.");

  if (!refreshRequest) {
    refreshRequest = api.post("/auth/refresh", { refresh_token: refreshToken }, {
      skipAuthRefresh: true,
    }).then((response) => {
      const data = unwrapData(response.data);
      sessionStorage.setItem("obc_access_token", data.access_token);
      sessionStorage.setItem("obc_refresh_token", data.refresh_token);
      return data.access_token;
    }).catch((error) => {
      clearAuthSession();
      throw error;
    }).finally(() => {
      refreshRequest = null;
    });
  }
  return refreshRequest;
}

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = sessionStorage.getItem("obc_access_token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (
      error.response?.status !== 401 ||
      !original ||
      original._authRetry ||
      original.skipAuthRefresh ||
      original.url?.includes("/auth/login") ||
      original.url?.includes("/auth/refresh") ||
      original.url?.includes("/auth/register")
    ) {
      return Promise.reject(error);
    }

    original._authRetry = true;
    try {
      const accessToken = await refreshAuthSession();
      original.headers = original.headers || {};
      original.headers.Authorization = `Bearer ${accessToken}`;
      return api(original);
    } catch (refreshError) {
      if (typeof window !== "undefined") {
        window.location.replace("/login?reason=session-expired");
      }
      return Promise.reject(refreshError);
    }
  }
);

export async function registerCustomer(formData) {
  const response = await api.post("/auth/register", formData);
  return unwrapData(response.data);
}

export async function loginCustomer(credentials) {
  const response = await api.post("/auth/login", credentials);
  const data = unwrapData(response.data);
  saveAuthSession(data);
  if (String(data.user?.role || "").toUpperCase() === "CUSTOMER") {
    await mergeGuestCart().catch(() => {});
  }
  return data;
}

export async function verifyCustomerEmail(token) {
  const response = await api.post("/auth/verify-email", { token });
  return unwrapData(response.data);
}

export async function resendCustomerVerification(email) {
  const response = await api.post("/auth/resend-verification", { email });
  return response.data;
}

export async function logoutCustomer() {
  try {
    await api.post("/auth/logout");
  } finally {
    clearAuthSession();
  }
}

const GUEST_CART_KEY = "obc_guest_cart";

export function getGuestCart() {
  if (typeof window === "undefined") return { items: [], item_count: 0, subtotal_minor: 0, currency_code: null };
  try {
    const items = JSON.parse(localStorage.getItem(GUEST_CART_KEY) || "[]");
    return {
      items,
      item_count: items.reduce((sum, item) => sum + item.quantity, 0),
      subtotal_minor: items.reduce((sum, item) => sum + item.line_total_minor, 0),
      currency_code: items.length && items.every((item) => item.currency_code === items[0].currency_code) ? items[0].currency_code : null,
    };
  } catch {
    return { items: [], item_count: 0, subtotal_minor: 0, currency_code: null };
  }
}

function saveGuestCart(items) {
  if (typeof window !== "undefined") localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  return getGuestCart();
}

export function addGuestCartItem(product, variant, quantity = 1) {
  if (!product?.id || !variant?.id) throw new Error("Choose an available product option first.");
  const cart = getGuestCart();
  const currency = variant.currency_code || "NGN";
  if (cart.items.length && cart.items.some((item) => item.currency_code !== currency)) {
    throw new Error("Your shopping bag can contain items in one currency only. Remove the other currency items first.");
  }
  const existing = cart.items.find((item) => String(item.variant_id) === String(variant.id));
  const nextQuantity = (existing?.quantity || 0) + quantity;
  if (nextQuantity > 50) throw new Error("Maximum quantity per item is 50.");
  const image = getProductImage(product);
  const normalized = {
    id: "guest-" + variant.id,
    variant_id: variant.id,
    product: { id: product.id, name: product.name, slug: product.slug, status: product.status || "ACTIVE" },
    sku: variant.sku,
    variant_status: variant.status,
    size: variant.size,
    color: variant.color,
    quantity: nextQuantity,
    unit_price_minor: Number(variant.price_minor),
    currency_code: currency,
    line_total_minor: Number(variant.price_minor) * nextQuantity,
    images: image ? [{ image_url: image, is_primary: true }] : [],
  };
  const items = existing
    ? cart.items.map((item) => String(item.variant_id) === String(variant.id) ? normalized : item)
    : [...cart.items, normalized];
  return saveGuestCart(items);
}

export function updateGuestCartItem(itemId, quantity) {
  const items = getGuestCart().items.map((item) => String(item.id) === String(itemId)
    ? { ...item, quantity, line_total_minor: item.unit_price_minor * quantity }
    : item);
  return saveGuestCart(items);
}

export function removeGuestCartItem(itemId) {
  return saveGuestCart(getGuestCart().items.filter((item) => String(item.id) !== String(itemId)));
}

export async function mergeGuestCart() {
  if (typeof window === "undefined" || !sessionStorage.getItem("obc_access_token")) return;
  const items = getGuestCart().items;
  for (const item of items) {
    await api.post("/cart/items", { variant_id: item.variant_id, quantity: item.quantity });
    const remaining = getGuestCart().items.filter((entry) => String(entry.variant_id) !== String(item.variant_id));
    saveGuestCart(remaining);
  }
}

export async function getCart() {
  const response = await api.get("/cart");
  return unwrapData(response.data);
}

export async function addCartItem(variantId, quantity = 1) {
  const response = await api.post("/cart/items", { variant_id: variantId, quantity });
  return unwrapData(response.data);
}

export async function updateCartItem(itemId, quantity) {
  const response = await api.patch(`/cart/items/${itemId}`, { quantity });
  return unwrapData(response.data);
}

export async function removeCartItem(itemId) {
  const response = await api.delete(`/cart/items/${itemId}`);
  return unwrapData(response.data);
}

export async function getAddresses() {
  const response = await api.get("/addresses");
  return unwrapData(response.data);
}

export async function createAddress(payload) {
  const response = await api.post("/addresses", payload);
  return unwrapData(response.data);
}

export async function updateAddress(addressId, payload) {
  const response = await api.patch(`/addresses/${addressId}`, payload);
  return unwrapData(response.data);
}

export async function deleteAddress(addressId) {
  const response = await api.delete(`/addresses/${addressId}`);
  return unwrapData(response.data);
}

export async function getShippingQuotes(shippingAddressId) {
  const response = await api.post("/shipping/quotes", { shipping_address_id: shippingAddressId });
  return unwrapData(response.data);
}

export async function createOrder(shippingQuoteId, billingAddressId = null, idempotencyKey, couponCode = null) {
  const response = await api.post("/orders", {
    shipping_quote_id: shippingQuoteId,
    billing_address_id: billingAddressId,
    coupon_code: couponCode || null,
  }, { headers: { "Idempotency-Key": idempotencyKey } });
  return unwrapData(response.data);
}

export async function getCustomerOrders({ page = 1, limit = 10 } = {}) {
  const response = await api.get("/orders", { params: { page, limit } });
  return {
    orders: unwrapData(response.data) || [],
    pagination: response.data.pagination || null,
  };
}

export async function getCustomerOrder(orderId) {
  const response = await api.get(`/orders/${encodeURIComponent(orderId)}`);
  return unwrapData(response.data);
}

export async function downloadCustomerReceipt(orderId) {
  const response = await api.get(`/orders/${encodeURIComponent(orderId)}/receipt`, { responseType: "blob" });
  return response.data;
}

export async function initializePayment(orderId) {
  const response = await api.post("/payments/initialize", { order_id: orderId });
  return unwrapData(response.data);
}

export async function verifyPayment(reference) {
  const response = await api.get(`/payments/${encodeURIComponent(reference)}/verify`);
  return unwrapData(response.data);
}


export async function getAdminProducts(params = {}) {
  const response = await api.get("/catalogue/admin/products", { params });
  return { products: unwrapData(response.data) || [], pagination: response.data.pagination || null };
}

export async function getAdminDashboard() {
  const response = await api.get("/admin/dashboard");
  return unwrapData(response.data);
}

export async function getAdminUsers(params = {}) {
  const response = await api.get("/admin/users", { params });
  return { users: unwrapData(response.data) || [], pagination: response.data.pagination || null };
}

export async function updateAdminUserStatus(userId, status) {
  const response = await api.patch(`/admin/users/${encodeURIComponent(userId)}/status`, { status });
  return unwrapData(response.data);
}

export async function createAdminProduct(payload) {
  const response = await api.post("/catalogue/admin/products", payload);
  return unwrapData(response.data);
}

export async function updateAdminProduct(productId, payload) {
  const response = await api.patch(`/catalogue/admin/products/${encodeURIComponent(productId)}`, payload);
  return unwrapData(response.data);
}

export async function archiveAdminProduct(productId) {
  const response = await api.delete(`/catalogue/admin/products/${encodeURIComponent(productId)}`);
  return unwrapData(response.data);
}

export async function createAdminVariant(productId, payload) {
  const response = await api.post(`/catalogue/admin/products/${encodeURIComponent(productId)}/variants`, payload);
  return unwrapData(response.data);
}

export async function updateAdminVariant(variantId, payload) {
  const response = await api.patch(`/catalogue/admin/variants/${encodeURIComponent(variantId)}`, payload);
  return unwrapData(response.data);
}

export async function createAdminCategory(payload) {
  const response = await api.post("/catalogue/admin/categories", payload);
  return unwrapData(response.data);
}


export async function getAdminInventory() {
  const response = await api.get("/inventory");
  return unwrapData(response.data) || [];
}

export async function adjustAdminInventory(inventoryId, quantityChange, notes) {
  const response = await api.patch(`/inventory/${encodeURIComponent(inventoryId)}/adjust`, {
    quantity_change: quantityChange,
    notes,
  });
  return unwrapData(response.data);
}


export async function uploadAdminProductImage(productId, file, { altText = "", isPrimary = false } = {}) {
  const formData = new FormData();
  formData.append("image", file);
  formData.append("alt_text", altText);
  formData.append("is_primary", String(isPrimary));
  const response = await api.post(`/catalogue/admin/products/${encodeURIComponent(productId)}/images/upload`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return unwrapData(response.data);
}


export async function getAdminOrders(params = {}) {
  const response = await api.get("/orders/admin", { params });
  return { orders: unwrapData(response.data) || [], pagination: response.data.pagination || null };
}

export async function getAdminOrder(orderId) {
  const response = await api.get(`/orders/admin/${encodeURIComponent(orderId)}`);
  return unwrapData(response.data);
}

export async function markAdminOrderProcessing(orderId) {
  const response = await api.patch(`/orders/admin/${encodeURIComponent(orderId)}/processing`);
  return unwrapData(response.data);
}

export async function createAdminShipment(orderId, payload) {
  const response = await api.post(`/shipping/admin/orders/${encodeURIComponent(orderId)}/shipments`, payload);
  return unwrapData(response.data);
}


export async function requestPasswordReset(email) {
  const response = await api.post("/auth/password/forgot", { email });
  return response.data;
}
export async function resetCustomerPassword(token, password) {
  const response = await api.post("/auth/password/reset", { token, password });
  return unwrapData(response.data);
}
export async function changeCustomerPassword(currentPassword, newPassword) {
  const response = await api.patch("/auth/password", { current_password: currentPassword, new_password: newPassword });
  clearAuthSession();
  return unwrapData(response.data);
}
export async function updateCustomerProfile(payload) {
  const response = await api.patch("/auth/profile", payload);
  const data = unwrapData(response.data);
  if (typeof window !== "undefined") {
    const current = getCurrentUser() || {};
    sessionStorage.setItem("obc_user", JSON.stringify({ ...current, ...data }));
  }
  return data;
}
export async function googleSignInCustomer(idToken) {
  const response = await api.post("/auth/google", { id_token: idToken });
  const data = unwrapData(response.data);
  saveAuthSession(data);
  if (String(data.user?.role || "").toUpperCase() === "CUSTOMER") {
    await mergeGuestCart().catch(() => {});
  }
  return data;
}

export async function validateCoupon(code) {
  const response = await api.post("/coupons/validate", { code });
  return unwrapData(response.data);
}
export async function getAdminCoupons() {
  const response = await api.get("/coupons/admin");
  return unwrapData(response.data) || [];
}
export async function createAdminCoupon(payload) {
  const response = await api.post("/coupons/admin", payload);
  return unwrapData(response.data);
}
export async function updateAdminCoupon(couponId, payload) {
  const response = await api.patch(`/coupons/admin/${encodeURIComponent(couponId)}`, payload);
  return unwrapData(response.data);
}

export async function getShippingZones() {
  const response = await api.get("/shipping/zones");
  return unwrapData(response.data) || [];
}
export async function createShippingZone(payload) {
  const response = await api.post("/shipping/zones", payload);
  return unwrapData(response.data);
}
export async function updateShippingZone(zoneId, payload) {
  const response = await api.patch(`/shipping/zones/${encodeURIComponent(zoneId)}`, payload);
  return unwrapData(response.data);
}
export async function createShippingRate(zoneId, payload) {
  const response = await api.post(`/shipping/zones/${encodeURIComponent(zoneId)}/rates`, payload);
  return unwrapData(response.data);
}
export async function updateShippingRate(rateId, payload) {
  const response = await api.patch(`/shipping/rates/${encodeURIComponent(rateId)}`, payload);
  return unwrapData(response.data);
}

export async function getWishlist() {
  const response = await api.get("/wishlist");
  return unwrapData(response.data) || [];
}
export async function addWishlistProduct(productId) {
  const response = await api.post(`/wishlist/products/${encodeURIComponent(productId)}`);
  return unwrapData(response.data);
}
export async function removeWishlistProduct(productId) {
  const response = await api.delete(`/wishlist/products/${encodeURIComponent(productId)}`);
  return unwrapData(response.data);
}


export async function getAdminSuppliers() {
  const response = await api.get("/suppliers");
  return unwrapData(response.data) || [];
}
export async function createAdminSupplier(payload) {
  const response = await api.post("/suppliers", payload);
  return unwrapData(response.data);
}
export async function updateAdminSupplierStatus(supplierId, status) {
  const response = await api.patch(`/suppliers/${encodeURIComponent(supplierId)}/status`, { status });
  return unwrapData(response.data);
}
export async function linkAdminSupplierProduct(supplierId, payload) {
  const response = await api.post(`/suppliers/${encodeURIComponent(supplierId)}/products`, payload);
  return unwrapData(response.data);
}
export async function createAdminInventoryLocation(payload) {
  const response = await api.post("/suppliers/locations", payload);
  return unwrapData(response.data);
}


export async function getAdminMfaStatus() {
  const response = await api.get("/admin/mfa/status");
  return unwrapData(response.data);
}
export async function beginAdminMfaEnrollment(currentPassword) {
  const response = await api.post("/admin/mfa/enroll", { current_password: currentPassword });
  return unwrapData(response.data);
}
export async function confirmAdminMfaEnrollment(code) {
  const response = await api.post("/admin/mfa/confirm-enrollment", { code });
  return response.data;
}
export async function verifyAdminMfaChallenge(code) {
  const response = await api.post("/admin/mfa/challenge", { code });
  return unwrapData(response.data);
}
export async function requestAdminRefund(orderId, amountMinor, reason) {
  const response = await api.post(`/refunds/admin/orders/${encodeURIComponent(orderId)}/refunds`, { amount_minor: Number(amountMinor), reason });
  return unwrapData(response.data);
}
export async function getAdminRefundExceptions(params = {}) {
  const response = await api.get("/refunds/admin/refunds/exceptions", { params });
  return unwrapData(response.data);
}
export async function reconcileAdminRefund(refundId) {
  const response = await api.post(`/refunds/admin/refunds/${encodeURIComponent(refundId)}/reconcile`);
  return unwrapData(response.data);
}


export async function getAdminInventoryLocations() {
  const response = await api.get("/inventory/locations");
  return unwrapData(response.data) || [];
}
export async function receiveAdminStock(payload) {
  const response = await api.post("/inventory/receive", payload);
  return unwrapData(response.data);
}

export default api;


export async function sendAiAssistantMessage(messages) {
  const response = await api.post("/ai-assistant/chat", { messages });
  return unwrapData(response.data)?.reply || "I couldn't prepare a reply. Please try again.";
}
