"use client";

import { useCallback, useEffect, useState } from "react";
import { Search, RefreshCw, ChevronLeft, ChevronRight } from "lucide-react";
import { getAdminUsers, updateAdminUserStatus } from "@/lib/api";

export default function AdminUsersPage() {
  const [users,setUsers]=useState([]);
  const [pagination,setPagination]=useState({page:1,pages:1,total:0});
  const [search,setSearch]=useState("");
  const [status,setStatus]=useState("");
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState("");
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");

  const load=useCallback(async(page=1)=>{
    setLoading(true);setError("");
    try { const result=await getAdminUsers({page,limit:20,search:search.trim()||undefined,status:status||undefined});setUsers(result.users);setPagination(result.pagination||{page,pages:1,total:result.users.length}); }
    catch(err){setError(err.response?.data?.message||err.message||"Could not load customers.");}
    finally{setLoading(false);}
  },[search,status]);

  useEffect(()=>{Promise.resolve().then(()=>load(1));},[load]);

  async function changeStatus(user,nextStatus){
    if(!window.confirm(`Change ${user.first_name} ${user.last_name} to ${nextStatus}?`))return;
    setBusy(String(user.id));setError("");setNotice("");
    try{await updateAdminUserStatus(user.id,nextStatus);setNotice("Customer account updated.");await load(pagination.page);}
    catch(err){setError(err.response?.data?.message||err.message||"Unable to update account.");}
    finally{setBusy("");}
  }

  return <div><div className="admin-page-heading"><div><p className="admin-eyebrow">CUSTOMER MANAGEMENT</p><h1>Customers</h1><p>Review customer accounts and manage account access.</p></div><button className="admin-outline-button" onClick={()=>load(pagination.page)} disabled={loading}><RefreshCw size={15}/> Refresh</button></div>
    {error&&<div className="admin-alert error">{error}</div>}{notice&&<div className="admin-alert success">{notice}</div>}
    <section className="admin-panel">
      <div className="admin-table-toolbar"><label className="admin-search"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name or email" onKeyDown={e=>e.key==="Enter"&&load(1)}/></label><select value={status} onChange={e=>setStatus(e.target.value)}><option value="">All statuses</option><option value="ACTIVE">Active</option><option value="PENDING_VERIFICATION">Pending verification</option><option value="SUSPENDED">Suspended</option></select><button className="admin-primary-button" onClick={()=>load(1)}>Apply filters</button></div>
      <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Customer</th><th>Role</th><th>Status</th><th>Email verified</th><th>Joined</th><th>Action</th></tr></thead><tbody>
        {loading?<tr><td colSpan="6">Loading customers…</td></tr>:users.length===0?<tr><td colSpan="6">No customers match these filters.</td></tr>:users.map(user=><tr key={user.id}><td><strong>{user.first_name} {user.last_name}</strong><small>{user.email}</small></td><td>{user.role?.name||"CUSTOMER"}</td><td><span className={`admin-status ${String(user.status).toLowerCase()}`}>{user.status}</span></td><td>{user.email_verified_at?"Verified":"Not verified"}</td><td>{user.created_at?new Date(user.created_at).toLocaleDateString():"—"}</td><td>{user.role?.name==="CUSTOMER"&&<select aria-label={`Change status for ${user.email}`} value={user.status} disabled={busy===String(user.id)||user.status==="PENDING_VERIFICATION"} onChange={e=>changeStatus(user,e.target.value)}><option value="ACTIVE">Active</option><option value="SUSPENDED">Suspend</option></select>}</td></tr>)}
      </tbody></table></div>
      <div className="admin-pagination"><span>{pagination.total||0} customers · Page {pagination.page||1} of {pagination.pages||1}</span><div><button disabled={loading||(pagination.page||1)<=1} onClick={()=>load((pagination.page||1)-1)}><ChevronLeft size={15}/> Previous</button><button disabled={loading||(pagination.page||1)>=(pagination.pages||1)} onClick={()=>load((pagination.page||1)+1)}>Next <ChevronRight size={15}/></button></div></div>
    </section>
  </div>;
}
