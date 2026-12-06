"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  getCurrentUser,
  isCustomerSession,
  getAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
  logoutCustomer,
  updateCustomerProfile,
  changeCustomerPassword,
} from "@/lib/api";

const emptyAddress = {
  address_type: "SHIPPING",
  recipient_name: "",
  phone: "",
  country_code: "NG",
  country: "Nigeria",
  state: "",
  city: "",
  postal_code: "",
  address_line_1: "",
  address_line_2: "",
  delivery_instructions: "",
  is_default: false,
};

const fields = [
  ["recipient_name", "Recipient name", true],
  ["phone", "Phone number", true],
  ["country", "Country", true],
  ["state", "State / region", true],
  ["city", "City", true],
  ["postal_code", "Postal code", false],
  ["address_line_1", "Address line 1", true],
  ["address_line_2", "Address line 2 (optional)", false],
  ["delivery_instructions", "Delivery instructions (optional)", false],
];

export default function AccountPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [addresses, setAddresses] = useState([]);
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [addressError, setAddressError] = useState("");
  const [notice, setNotice] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyAddress);
  const [profileForm,setProfileForm]=useState({first_name:"",last_name:"",phone:""});
  const [profileSaving,setProfileSaving]=useState(false);
  const [profileMessage,setProfileMessage]=useState("");
  const [profileError,setProfileError]=useState("");
  const [passwordForm,setPasswordForm]=useState({current_password:"",new_password:"",confirm_password:""});
  const [passwordSaving,setPasswordSaving]=useState(false);
  const [passwordError,setPasswordError]=useState("");

  const loadAddresses = useCallback(async () => {
    setAddressError("");
    try {
      const data = await getAddresses();
      setAddresses(Array.isArray(data) ? data : data?.addresses || []);
    } catch (err) {
      setAddressError(err.response?.data?.message || err.message || "Unable to load saved addresses.");
    } finally {
      setLoadingAddresses(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      const current = getCurrentUser();
      if (!current || !sessionStorage.getItem("obc_access_token")) {
        router.replace("/login");
        return;
      }
      if (String(current.role || "").toUpperCase() !== "CUSTOMER") {
        router.replace("/admin");
        return;
      }
      setUser(current);
      setReady(true);
      loadAddresses();
    });
    return () => { active = false; };
  }, [router, loadAddresses]);

  function startNewAddress() {
    setEditingId(null);
    setForm({ ...emptyAddress, is_default: addresses.length === 0 });
    setFormOpen(true);
    setNotice("");
  }

  function startEditAddress(address) {
    setEditingId(address.id);
    setForm({
      ...emptyAddress,
      ...address,
      country_code: address.country_code || "NG",
    });
    setFormOpen(true);
    setNotice("");
  }

  function updateField(event) {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
  }

  async function saveAddress(event) {
    event.preventDefault();
    setSaving(true);
    setAddressError("");
    setNotice("");
    const payload = {
      ...form,
      country_code: form.country_code.trim().toUpperCase(),
      postal_code: form.postal_code || "",
      address_line_2: form.address_line_2 || "",
      delivery_instructions: form.delivery_instructions || "",
    };
    try {
      if (editingId) {
        await updateAddress(editingId, payload);
        setNotice("Your address has been updated.");
      } else {
        await createAddress(payload);
        setNotice("Your address has been saved.");
      }
      setFormOpen(false);
      setEditingId(null);
      await loadAddresses();
    } catch (err) {
      setAddressError(err.response?.data?.message || err.message || "Unable to save this address.");
    } finally {
      setSaving(false);
    }
  }

  async function removeAddress(address) {
    const confirmed = window.confirm("Delete this saved address? Addresses linked to previous orders cannot be deleted.");
    if (!confirmed) return;
    setAddressError("");
    setNotice("");
    try {
      await deleteAddress(address.id);
      setNotice("Address deleted.");
      await loadAddresses();
    } catch (err) {
      setAddressError(err.response?.data?.message || err.message || "Unable to delete this address.");
    }
  }


  async function saveProfile(event){
    event.preventDefault();setProfileSaving(true);setProfileError("");setProfileMessage("");
    try{const updated=await updateCustomerProfile({first_name:profileForm.first_name.trim(),last_name:profileForm.last_name.trim(),phone:profileForm.phone.trim()||null});setUser(updated);setProfileMessage("Your profile has been updated.");}
    catch(error){setProfileError(error.response?.data?.message||"Unable to update your profile.");}
    finally{setProfileSaving(false);}
  }

  async function savePassword(event){
    event.preventDefault();setPasswordError("");
    if(passwordForm.new_password!==passwordForm.confirm_password){setPasswordError("Your new passwords do not match.");return;}
    if(passwordForm.new_password.length<10){setPasswordError("Your new password must contain at least 10 characters.");return;}
    setPasswordSaving(true);
    try{await changeCustomerPassword(passwordForm.current_password,passwordForm.new_password);router.replace("/login?reason=password-changed");}
    catch(error){setPasswordError(error.response?.data?.message||"Unable to change your password.");setPasswordSaving(false);}
  }

  async function logout() {
    setBusy(true);
    try {
      await logoutCustomer();
    } finally {
      router.replace("/login");
    }
  }

  if (!ready) return <main className="auth-page"><section className="auth-card"><p>Loading your account...</p></section></main>;

  return (
    <main className="account-page">
      <header className="shop-topbar">
        <Link href="/" className="shop-brand">OFFICIAL<span>BAM</span><small>CLOTHINGS</small></Link>
        <nav className="shop-nav" aria-label="Account navigation"><Link href="/shop">SHOP</Link><Link href="/cart">SHOPPING BAG</Link></nav>
        <button className="account-signout" onClick={logout} disabled={busy}>{busy ? "SIGNING OUT..." : "SIGN OUT"}</button>
      </header>
      <section className="account-content">
        <p className="eyebrow">YOUR OFFICIALBAM PROFILE</p>
        <h1>Welcome, {user?.first_name || "back"}.</h1>
        <p className="account-intro">Manage your personal details and delivery addresses.</p>
        <div className="account-profile-card">
          <div><span>FULL NAME</span><strong>{[user?.first_name, user?.last_name].filter(Boolean).join(" ") || "—"}</strong></div>
          <div><span>EMAIL ADDRESS</span><strong>{user?.email || "—"}</strong></div>
          <div><span>ACCOUNT TYPE</span><strong>{user?.role || "CUSTOMER"}</strong></div>
        </div>

        <section className="account-security-grid">
          <form className="account-address-form account-profile-edit" onSubmit={saveProfile}>
            <div className="account-section-heading"><div><p className="eyebrow">PERSONAL DETAILS</p><h2>Edit profile</h2></div></div>
            <div className="account-form-grid">
              <label>First name<input value={profileForm.first_name} onChange={e=>setProfileForm({...profileForm,first_name:e.target.value})} minLength={2} maxLength={100} required/></label>
              <label>Last name<input value={profileForm.last_name} onChange={e=>setProfileForm({...profileForm,last_name:e.target.value})} minLength={2} maxLength={100} required/></label>
              <label>Phone number<input type="tel" value={profileForm.phone} onChange={e=>setProfileForm({...profileForm,phone:e.target.value})} maxLength={30}/></label>
            </div>
            {profileError&&<p className="auth-alert error">{profileError}</p>}{profileMessage&&<p className="account-notice" role="status">{profileMessage}</p>}
            <button className="account-save-button" disabled={profileSaving}>{profileSaving?"SAVING…":"SAVE PROFILE"}</button>
          </form>
          <form className="account-address-form account-profile-edit" onSubmit={savePassword}>
            <div className="account-section-heading"><div><p className="eyebrow">ACCOUNT SECURITY</p><h2>Change password</h2></div></div>
            <div className="account-form-grid">
              <label className="account-form-wide">Current password<input type="password" autoComplete="current-password" value={passwordForm.current_password} onChange={e=>setPasswordForm({...passwordForm,current_password:e.target.value})} required/></label>
              <label>New password<input type="password" minLength={10} maxLength={128} autoComplete="new-password" value={passwordForm.new_password} onChange={e=>setPasswordForm({...passwordForm,new_password:e.target.value})} required/></label>
              <label>Confirm new password<input type="password" minLength={10} maxLength={128} autoComplete="new-password" value={passwordForm.confirm_password} onChange={e=>setPasswordForm({...passwordForm,confirm_password:e.target.value})} required/></label>
            </div>
            {passwordError&&<p className="auth-alert error">{passwordError}</p>}
            <p className="account-muted">Changing your password signs out all active sessions, including this one.</p>
            <button className="account-save-button" disabled={passwordSaving}>{passwordSaving?"UPDATING…":"CHANGE PASSWORD"}</button>
          </form>
        </section>

        <section className="account-address-section">
          <div className="account-section-heading">
            <div><p className="eyebrow">DELIVERY DETAILS</p><h2>Saved addresses</h2></div>
            <button type="button" className="account-add-button" onClick={startNewAddress}>+ ADD ADDRESS</button>
          </div>
          {notice && <p className="account-notice" role="status">{notice}</p>}
          {addressError && <p className="checkout-error cart-error" role="alert">{addressError}<button type="button" onClick={loadAddresses}>Try again</button></p>}
          {loadingAddresses && <p className="account-muted">Loading your saved addresses...</p>}
          {!loadingAddresses && !addressError && addresses.length === 0 && <div className="account-empty-address"><p>You have not saved a delivery address yet.</p><button type="button" onClick={startNewAddress}>ADD YOUR FIRST ADDRESS</button></div>}
          <div className="account-address-grid">
            {addresses.map((address) => (
              <article className="account-address-card" key={address.id}>
                <div className="account-address-title"><strong>{address.recipient_name}</strong>{address.is_default && <span>DEFAULT</span>}</div>
                <p>{address.address_line_1}{address.address_line_2 ? `, ${address.address_line_2}` : ""}</p>
                <p>{[address.city, address.state, address.postal_code, address.country].filter(Boolean).join(", ")}</p>
                <small>{address.phone}</small>
                <div className="account-address-actions">
                  <button type="button" onClick={() => startEditAddress(address)}>EDIT</button>
                  <button type="button" onClick={() => removeAddress(address)}>DELETE</button>
                </div>
              </article>
            ))}
          </div>

          {formOpen && (
            <form className="account-address-form" onSubmit={saveAddress}>
              <div className="account-section-heading"><h2>{editingId ? "Edit address" : "Add a new address"}</h2><button type="button" className="account-cancel-button" onClick={() => setFormOpen(false)}>CANCEL</button></div>
              <div className="account-form-grid">
                {fields.map(([name, label, required]) => (
                  <label key={name} className={["address_line_1", "address_line_2", "delivery_instructions"].includes(name) ? "account-form-wide" : ""}>
                    {label}
                    {name === "delivery_instructions" ? <textarea name={name} value={form[name] || ""} onChange={updateField} rows={3} /> : <input name={name} value={form[name] || ""} onChange={updateField} required={required} />}
                  </label>
                ))}
                <label>Country code (2 letters)<input name="country_code" value={form.country_code} onChange={updateField} maxLength={2} required /></label>
                <label>Address type<select name="address_type" value={form.address_type} onChange={updateField}><option value="SHIPPING">Shipping</option><option value="BILLING">Billing</option><option value="BOTH">Shipping and billing</option></select></label>
              </div>
              <label className="account-default-check"><input type="checkbox" name="is_default" checked={Boolean(form.is_default)} onChange={updateField} /> Set as my default address</label>
              <button className="account-save-button" type="submit" disabled={saving}>{saving ? "SAVING..." : "SAVE ADDRESS"}</button>
            </form>
          )}
        </section>
        <div className="account-bottom-links"><Link href="/account/orders">VIEW ORDER HISTORY</Link><Link href="/account/wishlist">MY WISHLIST</Link><Link href="/shop">CONTINUE SHOPPING</Link><Link href="/cart">VIEW SHOPPING BAG</Link></div>
      </section>
      <footer className="shop-footer">© {new Date().getFullYear()} OfficialBamClothings. All rights reserved.</footer>
    </main>
  );
}
