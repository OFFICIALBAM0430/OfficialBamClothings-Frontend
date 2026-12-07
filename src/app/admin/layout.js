"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, Users, Package, Tags, Store, LogOut, Boxes, ShoppingBag, Truck, Gift, UsersRound, ShieldCheck, RotateCcw, Activity } from "lucide-react";
import { getCurrentUser, logoutCustomer } from "@/lib/api";

const nav = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/operations", label: "Queue health", icon: Activity },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: Tags },
  { href: "/admin/inventory", label: "Inventory", icon: Boxes },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { href: "/admin/shipping", label: "Shipping", icon: Truck },
  { href: "/admin/coupons", label: "Coupons", icon: Gift },
  { href: "/admin/suppliers", label: "Suppliers", icon: UsersRound },
  { href: "/admin/security", label: "Security", icon: ShieldCheck, roles: ["SUPER_ADMIN"] },
  { href: "/admin/refunds", label: "Refunds", icon: RotateCcw, roles: ["SUPER_ADMIN"] },
  { href: "/admin/users", label: "Customers", icon: Users },
];

export default function AdminLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const [allowed, setAllowed] = useState(false);
  const [checking, setChecking] = useState(true);
  const [user, setUser] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      const current = getCurrentUser();
      const token = typeof window !== "undefined" ? sessionStorage.getItem("obc_access_token") : null;
      if (!token || !current) {
        router.replace("/login?next=/admin");
        return;
      }
      const role = String(current.role || "").toUpperCase();
      if (!["ADMIN", "SUPER_ADMIN"].includes(role)) {
        router.replace("/account");
        return;
      }
      if (active) {
        setUser(current);
        setAllowed(true);
        setChecking(false);
      }
    });
    return () => { active = false; };
  }, [router]);

  async function signOut() {
    try { await logoutCustomer(); } finally { router.replace("/login"); }
  }

  if (checking) return <main className="admin-loading">Verifying administrator access…</main>;
  if (!allowed) return <main className="admin-loading">Redirecting…</main>;

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link href="/" className="admin-brand">OFFICIAL<span>BAM</span><small>ADMINISTRATION</small></Link>
        <p className="admin-nav-caption">WORKSPACE</p>
        <nav>
          {nav.filter((item) => !item.roles || item.roles.includes(String(user?.role || "").toUpperCase())).map(({ href, label, icon: Icon }) => (
            <Link href={href} key={href} className={pathname === href || (href !== "/admin" && pathname.startsWith(href)) ? "active" : ""}>
              <Icon size={17} /> {label}
            </Link>
          ))}
        </nav>
        <div className="admin-sidebar-bottom">
          <Link href="/shop"><Store size={16} /> View storefront</Link>
          <button onClick={signOut}><LogOut size={16} /> Sign out</button>
        </div>
      </aside>
      <section className="admin-main">
        <header className="admin-topbar">
          <div><span>OFFICIALBAMCLOTHINGS</span><strong>Administration</strong></div>
          <div className="admin-user-chip"><span>{user?.first_name?.[0] || "A"}</span><div><strong>{user?.first_name || "Administrator"}</strong><small>{user?.role}</small></div></div>
        </header>
        <div className="admin-page-content">{children}</div>
      </section>
    </div>
  );
}
