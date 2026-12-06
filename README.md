# OfficialBamClothings Frontend

Premium fashion storefront for OfficialBamClothings, built with Next.js App Router, React and Tailwind CSS v4. The visual system uses navy, white and restrained gold accents.

## Requirements

- Node.js 22 or later
- npm
- Access to the OfficialBamClothings API

## Local setup

```bash
git clone https://github.com/OFFICIALBAM0430/OfficialBamClothings-Frontend.git
cd OfficialBamClothings-Frontend
npm ci
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000.

Set `NEXT_PUBLIC_API_BASE_URL` to the API origin including `/api/v1`. Set `NEXT_PUBLIC_GOOGLE_CLIENT_ID` to the Google OAuth Web Client ID only after registering the local and production frontend origins in Google Cloud. Do not place Paystack secret keys, JWT secrets, Brevo credentials or other server secrets in this frontend repository.

## Storefront routes

- `/` — home and featured collection
- `/shop` — searchable, filterable, sortable and paginated catalogue
- `/shop/[slug]` — product details, variants, bag and wishlist actions
- `/cart` — authenticated shopping bag
- `/checkout` — saved/new addresses, live shipping quotes, coupon validation and Paystack redirect
- `/payment/callback` — server-side payment verification result
- `/account` — customer profile, password and address book
- `/account/orders` and `/account/orders/[orderId]` — order history and tracking details
- `/account/wishlist` — saved products
- `/register`, `/login`, `/verify-email`, `/forgot-password`, `/reset-password` — account access and recovery
- `/about`, `/contact`, `/faq`, `/shipping`, `/returns`, `/privacy`, `/terms` — customer information

## Admin dashboard

Sign in with an account whose backend role is `ADMIN` or `SUPER_ADMIN`. Admin access is enforced again by backend middleware; the client-side layout check is only a navigation guard.

- `/admin` — store, customer, order and paid revenue overview
- `/admin/products` — product publishing, variants and Cloudinary image upload
- `/admin/categories` — category management
- `/admin/inventory` — stock receiving, stock visibility and adjustments
- `/admin/orders` and `/admin/orders/[orderId]` — order review and shipment registration
- `/admin/shipping` — delivery zones and service rates
- `/admin/coupons` — promotional codes and redemption controls
- `/admin/suppliers` — supplier onboarding, product approvals and inventory locations
- `/admin/security` — authenticator enrollment and finance step-up verification (Super Admin)
- `/admin/refunds` — refund exception reconciliation (Super Admin)
- `/admin/users` — customer account search and status management

## Validation

```bash
npm run lint
npm run build
```

GitHub Actions runs these checks on pushes and pull requests to `main`.

## Deployment configuration

The frontend has not been deployed by this repository workflow. Before production deployment:

1. Import this repository into the chosen hosting provider and use the Next.js preset.
2. Set `NEXT_PUBLIC_API_BASE_URL` to the production backend API.
3. Set `NEXT_PUBLIC_GOOGLE_CLIENT_ID` if Google sign-in is enabled.
4. Configure the production frontend origin in the backend `FRONTEND_URL` and CORS allowlist.
5. Set the exact production callback URL in the backend Paystack configuration.
6. Configure the same exact frontend origin in Google OAuth authorized JavaScript origins.
7. Confirm HTTPS, domain ownership, privacy/returns/terms policy approval, shipping zones and rates, and a successful end-to-end payment test.

Never invent a production frontend URL or commit environment secrets.
