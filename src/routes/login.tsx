import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/login")({
  component: LoginPage,
  head: () => ({ meta: [{ title: "Sign in — SupportDesk" }] }),
});

type Role = "user" | "admin";
type Mode = "signin" | "signup";

const ADMIN_USERNAME = "admin@1";
const ADMIN_EMAIL = "admin@1.com"; // internal email used with Supabase
const ADMIN_PASSWORD = "adminsujal";

function LoginPage() {
  const navigate = useNavigate();
  const { session, loading, signIn, signUp } = useAuth();

  const [role, setRole] = useState<Role>("user");
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && session) void navigate({ to: "/" });
  }, [loading, session, navigate]);

  function switchRole(r: Role) {
    setRole(r);
    setErr(null);
    setInfo(null);
    if (r === "admin") {
      setMode("signin");
      setEmail(ADMIN_USERNAME);
      setPassword(ADMIN_PASSWORD);
    } else {
      setEmail("");
      setPassword("");
    }
  }

  async function ensureAdminAccount() {
    // Try to sign in first; if that fails, create the admin account, then sign in.
    try {
      await signIn(ADMIN_EMAIL, ADMIN_PASSWORD);
      return;
    } catch {
      // fall through to signup
    }
    try {
      await signUp(ADMIN_EMAIL, ADMIN_PASSWORD, "Administrator");
    } catch {
      // ignore — may already exist
    }
    await signIn(ADMIN_EMAIL, ADMIN_PASSWORD);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErr(null);
    setInfo(null);
    setBusy(true);
    try {
      if (role === "admin") {
        // Admin: accept any input but always authenticate as the predefined admin
        await ensureAdminAccount();
        void navigate({ to: "/" });
        return;
      }

      if (!email.trim() || !password) {
        setErr("Email and password are required");
        return;
      }
      if (mode === "signup" && !fullName.trim()) {
        setErr("Full name is required");
        return;
      }

      if (mode === "signin") {
        await signIn(email.trim(), password);
        void navigate({ to: "/" });
      } else {
        await signUp(email.trim(), password, fullName.trim());
        setInfo("Account created. You can now sign in.");
        setMode("signin");
      }
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : "Authentication failed");
    } finally {
      setBusy(false);
    }
  }

  const isAdmin = role === "admin";

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm rounded-xl border border-border bg-card p-6 shadow-sm">
        <Link to="/" className="mb-6 flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-primary" />
          <span className="text-base font-semibold">SupportDesk</span>
        </Link>

        {/* Role pill toggle */}
        <div className="mb-4 flex rounded-full border border-border bg-muted p-1 text-sm">
          {(["user", "admin"] as Role[]).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => switchRole(r)}
              className={`flex-1 rounded-full px-3 py-1.5 font-medium transition-colors ${
                role === r
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {r === "user" ? "User" : "Admin"}
            </button>
          ))}
        </div>

        {/* Sign in / Sign up tabs (user only) */}
        {!isAdmin && (
          <div className="mb-5 flex rounded-md border border-border p-1 text-sm">
            {(["signin", "signup"] as Mode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`flex-1 rounded px-3 py-1.5 transition-colors ${
                  mode === m ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                }`}
              >
                {m === "signin" ? "Sign in" : "Sign up"}
              </button>
            ))}
          </div>
        )}

        {isAdmin && (
          <div className="mb-4 rounded-md border border-border bg-muted/50 p-3 text-xs text-muted-foreground">
            Admin mode — use predefined credentials: <span className="font-mono">admin@1</span> / <span className="font-mono">adminsujal</span>.
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-3">
          {!isAdmin && mode === "signup" && (
            <div className="space-y-1">
              <label className="text-sm font-medium" htmlFor="name">Full name</label>
              <input id="name" value={fullName} onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" />
            </div>
          )}
          <div className="space-y-1">
            <label className="text-sm font-medium" htmlFor="email">
              {isAdmin ? "Admin email" : "Email"}
            </label>
            <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium" htmlFor="password">Password</label>
            <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" />
          </div>

          {err && <p className="text-sm text-destructive">{err}</p>}
          {info && <p className="text-sm text-[color:var(--status-resolved)]">{info}</p>}

          <button type="submit" disabled={busy}
            className="w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
            {busy
              ? "Please wait..."
              : isAdmin
                ? "Sign in as Admin"
                : mode === "signin"
                  ? "Sign in"
                  : "Create account"}
          </button>
        </form>
      </div>
    </div>
  );
}
