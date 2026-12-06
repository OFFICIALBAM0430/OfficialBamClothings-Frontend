"use client";

import { useState } from "react";

export default function PasswordInput({ label, value, onChange, name, autoComplete = "current-password", minLength, maxLength, required = true, hint }) {
  const [visible, setVisible] = useState(false);

  return (
    <label className="auth-password-field">
      {label}
      <span className="auth-password-control">
        <input
          type={visible ? "text" : "password"}
          name={name}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          minLength={minLength}
          maxLength={maxLength}
          required={required}
        />
        <button
          type="button"
          className="auth-password-toggle"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
        >
          {visible ? "HIDE" : "SHOW"}
        </button>
      </span>
      {hint && <span className="auth-hint">{hint}</span>}
    </label>
  );
}
