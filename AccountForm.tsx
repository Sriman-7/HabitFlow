import { Recovery } from "./Recovery";
import React, { useState } from "react";
import { cloud, login } from "./cloud";
import { fresh } from "./model";

export function AccountForm({
  api,
}: {
  api: (path: string, args: any) => Promise<any>;
}) {
  const [register, setRegister] = useState(false),
    [forgot, setForgot] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [checked, setChecked] = useState("");
  if (forgot)
    return (
      <Recovery
        back={() => {
          setForgot(false);
          setError("");
          setChecked("");
        }}
      />
    );
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      if (!checked) {
        const name = String(f.get("id")).trim().replace(/\s+/gu, " ");
        if (!name) return setError("Enter your username.");
        if (cloud && name.normalize("NFKC").includes("@")) {
          if (register) return setError("Choose a username without @.");
          if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(name))
            return setError("Enter a valid email or username.");
          return setChecked(name);
        }
        const exists = cloud
          ? (
              await cloud
                .rpc("flow_username_exists", { candidate: name })
                .throwOnError()
            ).data
          : (await api("exists", { id: name })).exists;
        if (typeof exists !== "boolean") throw Error();
        if (exists && register)
          return setError(
            "That username is taken. Sign in to your existing account or choose another username.",
          );
        if (!exists && !register)
          return setError(
            "Username not found. Check the spelling or choose Create a new account.",
          );
        setChecked(name);
        return;
      }
      const password = String(f.get("password"));
      if (register && password !== f.get("confirm"))
        return setError("Passwords don’t match.");
      if (cloud) {
        await login(
          register ? String(f.get("email")).trim() : checked,
          password,
          register,
          checked,
        );
        if (register) {
          setChecked("");
          setRegister(false);
        }
      } else {
        if (register)
          await api("register", {
            id: checked,
            password,
            confirm: f.get("confirm"),
            data: fresh(checked),
          });
        else await api("login", { id: checked, password });
        location.reload();
      }
    } catch (err: any) {
      if (!checked)
        return setError(
          "Could not check the username. Please reconnect and try again.",
        );
      if (
        err instanceof TypeError ||
        !navigator.onLine ||
        err?.message === "Unavailable"
      )
        return setError("Cannot reach sign-in. Please try again.");
      setError(
        register
          ? "Could not register. Check your details or return to sign in."
          : "Incorrect username or password. No account was created.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <form key={String(register) + checked} onSubmit={submit}>
      <strong>
        {register
          ? "Create a new account"
          : cloud
            ? "Sign in to HabitFlow Cloud"
            : "Sign in to HabitFlow Offline"}
      </strong>
      {!cloud && (
        <small>
          Local accounts stay on this computer. Use HabitFlow Cloud for your
          iPhone account.
        </small>
      )}
      {!checked ? (
        <label>
          {cloud && !register ? "Username or email" : "Username"}
          <input
            required
            name="id"
            autoComplete="username"
            autoCapitalize="none"
            maxLength={cloud ? (register ? 60 : 100) : 36}
            readOnly={busy}
          />
        </label>
      ) : (
        <>
          <div className="row">
            <b>{checked}</b>
            <button
              type="button"
              disabled={busy}
              className="link"
              onClick={() => {
                setChecked("");
                setError("");
              }}
            >
              Change
            </button>
          </div>
          <input
            type="hidden"
            name="id"
            value={checked}
            autoComplete="username"
          />
          {register && cloud && (
            <label>
              Recovery email
              <input type="email" autoComplete="email" required name="email" />
            </label>
          )}
          <label>
            {register ? "Password · 10+ characters" : "Password"}
            <input
              autoFocus
              name="password"
              type="password"
              autoComplete={register ? "new-password" : "current-password"}
              required
              minLength={register ? 10 : undefined}
            />
          </label>
          {register && (
            <label>
              Confirm password
              <input
                name="confirm"
                type="password"
                autoComplete="new-password"
                required
              />
            </label>
          )}
        </>
      )}
      {error && <div role="alert">{error}</div>}
      <button
        type="submit"
        className="primary"
        disabled={busy}
        id={!checked ? "continue" : register ? "register" : "login"}
      >
        {busy
          ? "Please wait…"
          : !checked
            ? "Continue"
            : register
              ? "Create account"
              : "Sign in"}
      </button>
      {cloud && !register && (
        <button
          className="link"
          type="button"
          disabled={busy}
          onClick={() => setForgot(true)}
        >
          Forgot password?
        </button>
      )}
      <button
        disabled={busy}
        type="button"
        className="link"
        onClick={() => {
          setError("");
          setChecked("");
          setRegister(!register);
        }}
      >
        {register ? "Back to sign in" : "Create a new account"}
      </button>
    </form>
  );
}
