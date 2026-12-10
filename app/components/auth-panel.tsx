"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError, getFieldError, login, register, type AuthUser } from "../lib/api";
import { clearSession, readSession, saveSession } from "../lib/session";
import { isRequester } from "../lib/auth";

type Mode = "login" | "register";

type LoginValues = {
  email: string;
  password: string;
};

type RegisterValues = {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
};

type FieldErrors = Record<string, string | undefined>;

const emptyLogin: LoginValues = { email: "", password: "" };
const emptyRegister: RegisterValues = {
  name: "",
  email: "",
  password: "",
  password_confirmation: "",
};

function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function validateLogin(values: LoginValues): FieldErrors {
  const errors: FieldErrors = {};
  if (!values.email.trim()) errors.email = "Email is required.";
  else if (!isEmail(values.email)) errors.email = "Enter a valid email address.";
  if (!values.password) errors.password = "Password is required.";
  return errors;
}

function validateRegister(values: RegisterValues): FieldErrors {
  const errors: FieldErrors = {};
  if (!values.name.trim()) errors.name = "Full name is required.";
  if (!values.email.trim()) errors.email = "Email is required.";
  else if (!isEmail(values.email)) errors.email = "Enter a valid email address.";
  if (!values.password) errors.password = "Password is required.";
  else if (values.password.length < 8) errors.password = "Password must be at least 8 characters.";
  if (!values.password_confirmation) {
    errors.password_confirmation = "Please confirm your password.";
  } else if (values.password !== values.password_confirmation) {
    errors.password_confirmation = "Passwords do not match.";
  }
  return errors;
}

function hasErrors(errors: FieldErrors): boolean {
  return Object.values(errors).some(Boolean);
}

function firstErrorId(errors: FieldErrors, prefix: string): string | null {
  for (const [key, value] of Object.entries(errors)) {
    if (value) return `${prefix}-${key}`;
  }
  return null;
}

export function AuthPanel() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [loginValues, setLoginValues] = useState<LoginValues>(emptyLogin);
  const [registerValues, setRegisterValues] = useState<RegisterValues>(emptyRegister);
  const [loginErrors, setLoginErrors] = useState<FieldErrors>({});
  const [registerErrors, setRegisterErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [registerSuccess, setRegisterSuccess] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sessionUser, setSessionUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const session = readSession();
    if (session) {
      setSessionUser(session.user);
      if (isRequester(session.user)) {
        router.replace("/requests");
        return;
      }
    }
    setReady(true);
  }, [router]);

  function switchMode(next: Mode) {
    setMode(next);
    setFormError(null);
    setLoginErrors({});
    setRegisterErrors({});
  }

  function focusFirstError(errors: FieldErrors, prefix: string) {
    const id = firstErrorId(errors, prefix);
    if (!id) return;
    const el = document.getElementById(id);
    if (el instanceof HTMLElement) el.focus();
  }

  async function handleLoginSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setFormError(null);
    setRegisterSuccess(null);

    const nextErrors = validateLogin(loginValues);
    setLoginErrors(nextErrors);
    if (hasErrors(nextErrors)) {
      focusFirstError(nextErrors, "login");
      return;
    }

    setBusy(true);
    try {
      const result = await login({
        email: loginValues.email.trim(),
        password: loginValues.password,
      });
      saveSession({ token: result.token, user: result.user });
      setSessionUser(result.user);
      setLoginValues(emptyLogin);
      setLoginErrors({});
      setFormError(null);
      if (isRequester(result.user)) {
        router.replace("/requests");
        return;
      }
    } catch (error) {
      if (error instanceof ApiError) {
        const fieldErrors: FieldErrors = {
          email: getFieldError(error.errors, "email"),
          password: getFieldError(error.errors, "password"),
        };
        if (hasErrors(fieldErrors)) setLoginErrors(fieldErrors);
        setFormError(error.message || "Unable to sign in.");
      } else {
        setFormError("Unable to sign in. Please try again.");
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleRegisterSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setFormError(null);
    setRegisterSuccess(null);

    const nextErrors = validateRegister(registerValues);
    setRegisterErrors(nextErrors);
    if (hasErrors(nextErrors)) {
      focusFirstError(nextErrors, "register");
      return;
    }

    setBusy(true);
    try {
      const result = await register({
        name: registerValues.name.trim(),
        email: registerValues.email.trim(),
        password: registerValues.password,
        password_confirmation: registerValues.password_confirmation,
        lang: "en",
      });
      setRegisterSuccess(
        result.message ||
          "Registration successful. Please check your email to verify your account before signing in.",
      );
      setRegisterValues((current) => ({
        ...emptyRegister,
        name: current.name,
        email: current.email,
      }));
      setRegisterErrors({});
      setFormError(null);
    } catch (error) {
      if (error instanceof ApiError) {
        const fieldErrors: FieldErrors = {
          name: getFieldError(error.errors, "name"),
          email: getFieldError(error.errors, "email"),
          password: getFieldError(error.errors, "password"),
          password_confirmation: getFieldError(error.errors, "password_confirmation"),
        };
        if (hasErrors(fieldErrors)) setRegisterErrors(fieldErrors);
        setFormError(error.message || "Unable to create the account.");
      } else {
        setFormError("Unable to create the account. Please try again.");
      }
    } finally {
      setBusy(false);
    }
  }

  function handleSignOut() {
    clearSession();
    setSessionUser(null);
    setMode("login");
    setFormError(null);
    setRegisterSuccess(null);
    setLoginErrors({});
    setRegisterErrors({});
  }

  return (
    <section className="panel auth-panel" aria-labelledby="auth-title">
      <p className="panel-eyebrow">Intake Management Portal</p>
      <h1 id="auth-title" className="auth-title">
        {sessionUser ? "You are signed in" : "Sign in to manage intake requests"}
      </h1>
      <p className="auth-lead">
        {sessionUser
          ? "Your account is connected on this device. You can sign out if you need to use a different account."
          : "Use your work account to submit requests, follow their progress, and support review decisions."}
      </p>

      {!ready ? (
        <p className="form-meta" aria-live="polite">
          Loading account status…
        </p>
      ) : sessionUser ? (
        <div className="signed-in-card" aria-live="polite">
          <p className="signed-in-badge">Signed in</p>
          <p className="signed-in-name">{sessionUser.name}</p>
          <p className="signed-in-email">{sessionUser.email}</p>
          <div className="signed-in-details">
            <p>
              <span className="detail-label">Session:</span> Active on this browser.
            </p>
            <p>
              <span className="detail-label">Next step:</span> Request dashboards and
              tracking screens will use this session in the next part of the portal.
            </p>
          </div>
          <div className="signed-in-actions">
            <button type="button" className="btn-secondary" onClick={handleSignOut}>
              Sign out
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="mode-switch" role="group" aria-label="Authentication mode">
            <button
              type="button"
              aria-pressed={mode === "login"}
              onClick={() => switchMode("login")}
            >
              Sign in
            </button>
            <button
              type="button"
              aria-pressed={mode === "register"}
              onClick={() => switchMode("register")}
            >
              Create account
            </button>
          </div>

          {formError ? (
            <div className="form-alert form-alert-error" role="alert">
              <span className="form-alert-title">There was a problem</span>
              <span>{formError}</span>
            </div>
          ) : null}

          {registerSuccess && mode === "register" ? (
            <div className="form-alert form-alert-success" role="status" aria-live="polite">
              <span className="form-alert-title">Account created</span>
              <span>{registerSuccess}</span>
            </div>
          ) : null}

          {mode === "login" ? (
            <form className="auth-form" onSubmit={handleLoginSubmit} noValidate>
              <div className="field">
                <label className="field-label" htmlFor="login-email">
                  Email address
                </label>
                <input
                  id="login-email"
                  name="email"
                  className="field-input"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  value={loginValues.email}
                  onChange={(e) => {
                    setLoginValues((v) => ({ ...v, email: e.target.value }));
                    if (loginErrors.email) setLoginErrors((err) => ({ ...err, email: undefined }));
                  }}
                  aria-invalid={Boolean(loginErrors.email)}
                  aria-describedby={loginErrors.email ? "login-email-error" : undefined}
                  disabled={busy}
                />
                {loginErrors.email ? (
                  <p className="field-error" id="login-email-error" role="alert">
                    {loginErrors.email}
                  </p>
                ) : null}
              </div>

              <div className="field">
                <label className="field-label" htmlFor="login-password">
                  Password
                </label>
                <input
                  id="login-password"
                  name="password"
                  className="field-input"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={loginValues.password}
                  onChange={(e) => {
                    setLoginValues((v) => ({ ...v, password: e.target.value }));
                    if (loginErrors.password)
                      setLoginErrors((err) => ({ ...err, password: undefined }));
                  }}
                  aria-invalid={Boolean(loginErrors.password)}
                  aria-describedby={loginErrors.password ? "login-password-error" : undefined}
                  disabled={busy}
                />
                {loginErrors.password ? (
                  <p className="field-error" id="login-password-error" role="alert">
                    {loginErrors.password}
                  </p>
                ) : null}
              </div>

              <button type="submit" className="btn-primary" disabled={busy}>
                {busy ? "Signing in…" : "Sign in"}
              </button>
            </form>
          ) : (
            <form className="auth-form" onSubmit={handleRegisterSubmit} noValidate>
              <div className="field">
                <label className="field-label" htmlFor="register-name">
                  Full name
                </label>
                <input
                  id="register-name"
                  name="name"
                  className="field-input"
                  type="text"
                  autoComplete="name"
                  required
                  value={registerValues.name}
                  onChange={(e) => {
                    setRegisterValues((v) => ({ ...v, name: e.target.value }));
                    if (registerErrors.name) setRegisterErrors((err) => ({ ...err, name: undefined }));
                  }}
                  aria-invalid={Boolean(registerErrors.name)}
                  aria-describedby={registerErrors.name ? "register-name-error" : undefined}
                  disabled={busy}
                />
                {registerErrors.name ? (
                  <p className="field-error" id="register-name-error" role="alert">
                    {registerErrors.name}
                  </p>
                ) : null}
              </div>

              <div className="field">
                <label className="field-label" htmlFor="register-email">
                  Work email address
                </label>
                <input
                  id="register-email"
                  name="email"
                  className="field-input"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  value={registerValues.email}
                  onChange={(e) => {
                    setRegisterValues((v) => ({ ...v, email: e.target.value }));
                    if (registerErrors.email)
                      setRegisterErrors((err) => ({ ...err, email: undefined }));
                  }}
                  aria-invalid={Boolean(registerErrors.email)}
                  aria-describedby={registerErrors.email ? "register-email-error" : undefined}
                  disabled={busy}
                />
                {registerErrors.email ? (
                  <p className="field-error" id="register-email-error" role="alert">
                    {registerErrors.email}
                  </p>
                ) : null}
              </div>

              <div className="field-row">
                <div className="field">
                  <label className="field-label" htmlFor="register-password">
                    Password
                  </label>
                  <input
                    id="register-password"
                    name="password"
                    className="field-input"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={registerValues.password}
                    onChange={(e) => {
                      setRegisterValues((v) => ({ ...v, password: e.target.value }));
                      if (registerErrors.password)
                        setRegisterErrors((err) => ({ ...err, password: undefined }));
                    }}
                    aria-invalid={Boolean(registerErrors.password)}
                    aria-describedby="register-password-hint register-password-error"
                    disabled={busy}
                  />
                  <p className="field-hint" id="register-password-hint">
                    At least 8 characters.
                  </p>
                  {registerErrors.password ? (
                    <p className="field-error" id="register-password-error" role="alert">
                      {registerErrors.password}
                    </p>
                  ) : null}
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="register-password-confirmation">
                    Confirm password
                  </label>
                  <input
                    id="register-password-confirmation"
                    name="password_confirmation"
                    className="field-input"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={registerValues.password_confirmation}
                    onChange={(e) => {
                      setRegisterValues((v) => ({ ...v, password_confirmation: e.target.value }));
                      if (registerErrors.password_confirmation)
                        setRegisterErrors((err) => ({
                          ...err,
                          password_confirmation: undefined,
                        }));
                    }}
                    aria-invalid={Boolean(registerErrors.password_confirmation)}
                    aria-describedby={
                      registerErrors.password_confirmation
                        ? "register-password-confirmation-error"
                        : undefined
                    }
                    disabled={busy}
                  />
                  {registerErrors.password_confirmation ? (
                    <p
                      className="field-error"
                      id="register-password-confirmation-error"
                      role="alert"
                    >
                      {registerErrors.password_confirmation}
                    </p>
                  ) : null}
                </div>
              </div>

              <p className="form-meta">
                After creating your account, you&apos;ll need to confirm your email address
                before signing in.
              </p>

              <button type="submit" className="btn-primary" disabled={busy}>
                {busy ? "Creating account…" : "Create account"}
              </button>
            </form>
          )}

          <p className="auth-switch">
            {mode === "login" ? (
              <>
                New to the portal?{" "}
                <button type="button" className="text-link" onClick={() => switchMode("register")}>
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <button type="button" className="text-link" onClick={() => switchMode("login")}>
                  Sign in
                </button>
              </>
            )}
          </p>
        </>
      )}
    </section>
  );
}
