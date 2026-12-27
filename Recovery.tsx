import React, { useState } from "react";
import { cloud } from "./cloud";
export function Recovery({
  reset = false,
  back,
}: {
  reset?: boolean;
  back: () => void;
}) {
  const [busy, setBusy] = useState(false),
    [msg, setMsg] = useState(""),
    [done, setDone] = useState(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setBusy(true);
        try {
          if (reset) {
            const password = String(f.get("password"));
            if (password !== f.get("confirm"))
              return setMsg("Passwords don’t match.");
            const { error } = await cloud!.auth.updateUser({ password });
            if (error) throw error;
            await cloud!.auth.signOut({ scope: "others" });
            setMsg(
              "Password updated. Use your new password on your other devices.",
            );
          } else {
            const { error } = await cloud!.auth.resetPasswordForEmail(
              String(f.get("email")).trim(),
              { redirectTo: location.origin },
            );
            if (error) throw error;
            setMsg(
              "If that email has a HabitFlow account, check its inbox and spam folder for a reset link.",
            );
          }
          setDone(true);
        } catch {
          setMsg(
            reset
              ? "Could not change password. Try a different password or request a fresh link."
              : "Could not send the link. Wait a minute and try again.",
          );
        } finally {
          setBusy(false);
        }
      }}
    >
      <strong>
        {reset ? "Set a new password" : "Reset your cloud password"}
      </strong>
      {!done &&
        (reset ? (
          <>
            <label>
              New password · 10+ characters
              <input
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={10}
                required
              />
            </label>
            <label>
              Confirm new password
              <input
                type="password"
                autoComplete="new-password"
                name="confirm"
                required
              />
            </label>
          </>
        ) : (
          <label>
            Registered email
            <input type="email" autoComplete="email" required name="email" />
          </label>
        ))}
      {msg && <p role="status">{msg}</p>}
      {!done && (
        <button className="primary" disabled={busy}>
          {reset ? "Save password" : "Send reset link"}
        </button>
      )}
      <button type="button" onClick={back} disabled={busy}>
        {reset ? "Open HabitFlow" : "Back to sign in"}
      </button>
    </form>
  );
}
