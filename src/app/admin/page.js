"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Users, Package, Truck, AlertTriangle, RefreshCw, ArrowUpRight, ShoppingBag } from "lucide-react";
import { getAdminDashboard } from "@/lib/api";

const number = (value) => new Intl.NumberFormat("en-NG").format(Number(value || 0));

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { setData(await getAdminDashboard()); }
    catch (err) { setError(err.response?.data?.message || err.message || "Unable to load dashboard."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { Promise.resolve().then(() => load()); }, [load]);

  const cards = [
    { label: "Total customers", value: data?.users?.total, detail: `${number(data?.users?.active)} active`, icon: Users },
    { label: "Products", value: data?.products?.total, detail: "Across the catalogue", icon: Package },
    { label: "Active suppliers", value: data?.suppliers?.active, detail: "Supplier accounts", icon: Truck },
    { label: "Low stock records", value: data?.inventory?.lowStockRecords, detail: `${number(data?.inventory?.records)} inventory records`, icon: AlertTriangle },
    { label: "Total orders", value: data?.orders?.total, detail: `${number(data?.orders?.pendingPayment)} awaiting payment`, icon: ShoppingBag },
    { label: "Pending payment", value: data?.orders?.pendingPayment, detail: "Orders awaiting payment", icon: AlertTriangle },
  ];

  return <div className="admin-dashboard">
    <div className="admin-page-heading"><div><p className="admin-eyebrow">CONTROL CENTRE</p><h1>Dashboard</h1><p>Welcome back. Here’s an overview of your store.</p></div><button className="admin-outline-button" onClick={load} disabled={loading}><RefreshCw size={15}/> Refresh</button></div>
    {error && <div className="admin-alert error">{error}</div>}
    {loading && !data ? <div className="admin-panel admin-loading-inline">Loading store metrics…</div> : <>
      <div className="admin-stat-grid">{cards.map(({label,value,detail,icon:Icon})=><article className="admin-stat-card" key={label}><div className="admin-stat-top"><span>{label}</span><Icon size={19}/></div><strong>{number(value)}</strong><small>{detail}</small></article>)}</div>
      <div className="admin-dashboard-grid">
        <section className="admin-panel"><p className="admin-eyebrow">CUSTOMER ACCOUNTS</p><h2>Account activity</h2><div className="admin-metric-row"><span>Active customers</span><strong>{number(data?.users?.active)}</strong></div><div className="admin-metric-row"><span>Pending verification</span><strong>{number(data?.users?.pendingVerification)}</strong></div><Link className="admin-text-link" href="/admin/users">Manage customers <ArrowUpRight size={14}/></Link></section>
        <section className="admin-panel"><p className="admin-eyebrow">INVENTORY HEALTH</p><h2>Stock overview</h2><div className="admin-metric-row"><span>Inventory records</span><strong>{number(data?.inventory?.records)}</strong></div><div className="admin-metric-row"><span>At or below reorder level</span><strong className={Number(data?.inventory?.lowStockRecords)>0?"admin-warning-text":""}>{number(data?.inventory?.lowStockRecords)}</strong></div><Link className="admin-text-link" href="/admin/products">Manage products <ArrowUpRight size={14}/></Link></section>
      </div>
      <section className="admin-panel admin-revenue-panel"><div><p className="admin-eyebrow">PAID ORDER VALUE</p><h2>Revenue by currency</h2></div><div className="admin-revenue-list">{(data?.revenue||[]).length===0?<p>No paid orders recorded yet.</p>:(data.revenue||[]).map(row=><div key={row.currency_code}><span>{row.currency_code}</span><strong>{new Intl.NumberFormat("en-NG",{style:"currency",currency:row.currency_code,maximumFractionDigits:0}).format(Number(row.total_minor||0)/100)}</strong></div>)}</div><p className="admin-form-hint">Based on orders whose payment status is PAID. Values are grouped by currency and are not combined across currencies.</p></section>
      <section className="admin-panel admin-quick-actions"><div><p className="admin-eyebrow">QUICK ACTIONS</p><h2>Manage your store</h2></div><div><Link href="/admin/products">Add or update products</Link><Link href="/admin/categories">Create a category</Link><Link href="/admin/users">Review customer accounts</Link><Link href="/admin/orders">Manage orders</Link><Link href="/admin/inventory">Review inventory</Link><Link href="/admin/suppliers">Manage suppliers and warehouses</Link><Link href="/admin/shipping">Configure shipping zones</Link><Link href="/admin/coupons">Create promotions</Link><Link href="/admin/refunds">Review refund exceptions</Link><Link href="/admin/security">Verify finance security</Link></div></section>
    </>}
  </div>;
}
