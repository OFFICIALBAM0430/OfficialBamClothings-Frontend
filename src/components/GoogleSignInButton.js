"use client";

import Script from "next/script";
import { useCallback, useEffect, useRef, useState } from "react";
import { googleSignInCustomer } from "@/lib/api";

export default function GoogleSignInButton({ onSuccess, onError }) {
  const buttonRef = useRef(null);
  const successRef = useRef(onSuccess);
  const errorRef = useRef(onError);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  useEffect(() => { successRef.current = onSuccess; errorRef.current = onError; }, [onSuccess, onError]);

  const initialize = useCallback(() => {
    if (!loaded || !clientId || !window.google?.accounts?.id || !buttonRef.current) return;
    buttonRef.current.innerHTML = "";
    window.google.accounts.id.initialize({
      client_id: clientId,
      callback: async (response) => {
        if (!response?.credential) return errorRef.current?.("Google did not return a valid identity token.");
        setBusy(true);
        try {
          await googleSignInCustomer(response.credential);
          successRef.current?.();
        } catch (error) {
          errorRef.current?.(error.response?.data?.message || "Google sign-in could not be completed.");
        } finally { setBusy(false); }
      },
      ux_mode: "popup",
      auto_select: false
    });
    window.google.accounts.id.renderButton(buttonRef.current, {
      type: "standard", theme: "outline", size: "large", text: "continue_with",
      shape: "rectangular", width: 320, logo_alignment: "left"
    });
  }, [loaded, clientId]);

  useEffect(() => { initialize(); }, [initialize]);

  if (!clientId) return null;
  return <div className="google-signin-wrap">
    <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" onLoad={() => setLoaded(true)} />
    {busy ? <p className="auth-resend-message">Signing in securely with Google…</p> : <div ref={buttonRef} />}
  </div>;
}
