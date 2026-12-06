"use client";

import {useCallback,useEffect,useState} from "react";
import {getCategories,createAdminCategory} from "@/lib/api";

export default function AdminCategoriesPage(){
 const [categories,setCategories]=useState([]);const [form,setForm]=useState({name:"",slug:"",description:"",display_order:0});const [loading,setLoading]=useState(true);const [saving,setSaving]=useState(false);const [error,setError]=useState("");const [notice,setNotice]=useState("");
 const load=useCallback(async()=>{setLoading(true);try{setCategories(await getCategories());}catch(e){setError(e.response?.data?.message||e.message||"Unable to load categories.");}finally{setLoading(false);}},[]);
 useEffect(()=>{Promise.resolve().then(()=>load());},[load]);
 function change(e){const {name,value}=e.target;setForm(v=>({...v,[name]:value,...(name==="name"&&v.slug===""?{slug:value.toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/(^-|-$)/g,"")}: {})}));}
 async function submit(e){e.preventDefault();setSaving(true);setError("");setNotice("");try{await createAdminCategory({...form,display_order:Number(form.display_order),is_active:true});setNotice("Category created.");setForm({name:"",slug:"",description:"",display_order:0});await load();}catch(err){setError(err.response?.data?.message||err.message||"Could not create category.");}finally{setSaving(false);}}
 return <div><div className="admin-page-heading"><div><p className="admin-eyebrow">STORE STRUCTURE</p><h1>Categories</h1><p>Organise the Men, Women and Accessories collections.</p></div></div>{error&&<div className="admin-alert error">{error}</div>}{notice&&<div className="admin-alert success">{notice}</div>}
 <div className="admin-dashboard-grid"><form className="admin-panel admin-category-form" onSubmit={submit}><p className="admin-eyebrow">NEW CATEGORY</p><h2>Create category</h2><label>Category name<input name="name" value={form.name} onChange={change} required/></label><label>URL slug<input name="slug" value={form.slug} onChange={change} required/></label><label>Description<textarea name="description" rows="3" value={form.description} onChange={change}/></label><label>Display order<input type="number" min="0" name="display_order" value={form.display_order} onChange={change}/></label><button className="admin-primary-button" disabled={saving}>{saving?"Saving…":"Create category"}</button></form>
 <section className="admin-panel"><p className="admin-eyebrow">ACTIVE CATEGORIES</p><h2>Current categories</h2>{loading?<p>Loading…</p>:categories.length===0?<p>No active categories yet.</p>:<div className="admin-category-list">{categories.map(c=><div key={c.id}><strong>{c.name}</strong><small>/{c.slug}</small></div>)}</div>}</section></div></div>;
}
