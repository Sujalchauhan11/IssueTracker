import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { IssueForm } from "@/components/IssueForm";
import { IssueDetail } from "@/components/IssueDetail";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import type { Issue, IssueStatus } from "@/lib/issues";

export const Route = createFileRoute("/")({
  component: Index,
  head: () => ({
    meta: [
      { title: "SupportDesk — Issue Tracker" },
      {
        name: "description",
        content: "Track, filter and resolve customer support tickets in one place.",
      },
    ],
  }),
});

type Tab = "Dashboard" | "All Issues";
type StatusFilter = IssueStatus | "All";

function statusPillClass(status: IssueStatus): string {
  if (status === "Open")
    return "bg-[color:var(--status-open)]/15 text-[color:var(--status-open)]";
  if (status === "In Progress")
    return "bg-[color:var(--status-progress)]/15 text-[color:var(--status-progress)]";
  return "bg-[color:var(--status-resolved)]/15 text-[color:var(--status-resolved)]";
}

function StatusDot({ status }: { status: IssueStatus }) {
  const color =
    status === "Open"
      ? "bg-[color:var(--status-open)]"
      : status === "In Progress"
        ? "bg-[color:var(--status-progress)]"
        : "bg-[color:var(--status-resolved)]";
  return <span className={`mr-1.5 inline-block h-1.5 w-1.5 rounded-full ${color}`} />;
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      <div className="mt-2 text-3xl font-semibold text-card-foreground">{value}</div>
    </div>
  );
}

function Index() {
  const navigate = useNavigate();
  const { session, user, role, loading: authLoading, signOut } = useAuth();
  const isAdmin = role === "admin";

  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>(isAdmin ? "Dashboard" : "All Issues");
  const [filter, setFilter] = useState<StatusFilter>("All");
  const [search, setSearch] = useState("");
  const [sortDesc, setSortDesc] = useState(true);
  const [selected, setSelected] = useState<Issue | null>(null);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    if (!authLoading && !session) void navigate({ to: "/login" });
  }, [authLoading, session, navigate]);

  // For non-admins, force "All Issues" tab (no dashboard access)
  useEffect(() => {
    if (role && !isAdmin && tab === "Dashboard") setTab("All Issues");
  }, [role, isAdmin, tab]);

  async function load() {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      // RLS scopes results: users see only theirs, admins see all
      const { data, error: e } = await supabase
        .from("issues")
        .select("*")
        .order("date", { ascending: false });
      if (e) throw e;
      setIssues((data ?? []) as Issue[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load issues");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (user) void load();
  }, [user]);

  const stats = useMemo(
    () => ({
      total: issues.length,
      open: issues.filter((i) => i.status === "Open").length,
      inProgress: issues.filter((i) => i.status === "In Progress").length,
      resolved: issues.filter((i) => i.status === "Resolved").length,
    }),
    [issues],
  );

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = issues
      .filter((i) => (filter === "All" ? true : i.status === filter))
      .filter((i) =>
        q
          ? i.customer_name.toLowerCase().includes(q) ||
            i.description.toLowerCase().includes(q) ||
            i.ticket_id.toLowerCase().includes(q)
          : true,
      );
    list.sort((a, b) => {
      const t = new Date(a.date).getTime() - new Date(b.date).getTime();
      return sortDesc ? -t : t;
    });
    return list;
  }, [issues, filter, search, sortDesc]);

  function handleUpdated(updated: Issue) {
    setIssues((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
    setSelected(updated);
  }

  function handleDeleted(id: string) {
    setIssues((prev) => prev.filter((i) => i.id !== id));
  }

  const filterCounts: Record<StatusFilter, number> = {
    All: stats.total,
    Open: stats.open,
    "In Progress": stats.inProgress,
    Resolved: stats.resolved,
  };

  if (authLoading || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center text-muted-foreground">
        Loading...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex max-w-7xl">
        {/* Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-border p-5 md:block">
          <div className="mb-8 flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-primary" />
            <span className="text-base font-semibold">SupportDesk</span>
            <span className="ml-auto rounded-full bg-muted px-2 py-0.5 text-[10px] uppercase tracking-wider text-muted-foreground">
              {isAdmin ? "Admin" : "User"}
            </span>
          </div>

          <div className="mb-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Filter by status
          </div>
          <nav className="space-y-1">
            {(["All", "Open", "In Progress", "Resolved"] as StatusFilter[]).map((s) => (
              <button
                key={s}
                onClick={() => {
                  setFilter(s);
                  setTab("All Issues");
                }}
                className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-sm transition-colors ${
                  filter === s && tab === "All Issues"
                    ? "bg-primary/15 text-primary"
                    : "text-foreground/80 hover:bg-accent"
                }`}
              >
                <span>{s === "All" ? (isAdmin ? "All Issues" : "My Issues") : s}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] ${
                    filter === s && tab === "All Issues"
                      ? "bg-primary/25 text-primary"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {filterCounts[s]}
                </span>
              </button>
            ))}
          </nav>

          <div className="mt-8 mb-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Quick actions
          </div>
          <div className="space-y-1">
            <button
              onClick={() => setShowForm(true)}
              className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-foreground/80 hover:bg-accent"
            >
              <span className="text-primary">+</span> Create Issue
            </button>
            {isAdmin && (
              <button
                onClick={() => setTab("Dashboard")}
                className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-foreground/80 hover:bg-accent"
              >
                View Dashboard
              </button>
            )}
            <button
              onClick={() => void signOut().then(() => navigate({ to: "/login" }))}
              className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-foreground/80 hover:bg-accent"
            >
              Sign out
            </button>
          </div>

          <div className="mt-8 truncate text-xs text-muted-foreground">{user?.email}</div>
        </aside>

        {/* Main */}
        <main className="min-w-0 flex-1 p-5 md:p-8">
          {/* Top nav */}
          <div className="mb-6 flex items-center justify-between gap-4">
            <nav className="flex items-center gap-1 text-sm">
              {(isAdmin ? (["Dashboard", "All Issues"] as Tab[]) : (["All Issues"] as Tab[])).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`rounded-md px-3 py-1.5 transition-colors ${
                    tab === t
                      ? "bg-accent font-medium text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t === "All Issues" && !isAdmin ? "My Issues" : t}
                </button>
              ))}
            </nav>
            <div className="flex items-center gap-2">
              <button
                onClick={() => void signOut().then(() => navigate({ to: "/login" }))}
                className="rounded-md border border-input bg-card px-3 py-1.5 text-sm hover:bg-accent md:hidden"
              >
                Sign out
              </button>
              <button
                onClick={() => setShowForm(true)}
                className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3.5 py-2 text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90"
              >
                + New Issue
              </button>
            </div>
          </div>

          {tab === "Dashboard" && isAdmin && (
            <section className="space-y-6">
              <div>
                <h1 className="text-2xl font-semibold">Dashboard</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  Overview of your support pipeline.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                <StatCard label="Total" value={stats.total} />
                <StatCard label="Open" value={stats.open} />
                <StatCard label="In Progress" value={stats.inProgress} />
                <StatCard label="Resolved" value={stats.resolved} />
              </div>
            </section>
          )}

          {tab === "All Issues" && (
            <section>
              <div>
                <h1 className="text-2xl font-semibold">{isAdmin ? "All Issues" : "My Issues"}</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  {isAdmin
                    ? "Search, filter, and manage all support tickets"
                    : "Your submitted support tickets"}
                </p>
              </div>

              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by customer or issue..."
                  className="flex-1 rounded-md border border-input bg-card px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring"
                />
                <select
                  value={filter}
                  onChange={(e) => setFilter(e.target.value as StatusFilter)}
                  className="rounded-md border border-input bg-card px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="All">All Status</option>
                  <option value="Open">Open</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Resolved">Resolved</option>
                </select>
                <button
                  onClick={() => setSortDesc((v) => !v)}
                  className="rounded-md border border-input bg-card px-3 py-2 text-sm hover:bg-accent"
                >
                  Date {sortDesc ? "↓" : "↑"}
                </button>
              </div>

              <div className="mt-4 overflow-hidden rounded-xl border border-border bg-card">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="border-b border-border text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                      <tr>
                        <th className="px-5 py-3 font-medium">ID</th>
                        <th className="px-5 py-3 font-medium">Customer</th>
                        <th className="px-5 py-3 font-medium">Issue</th>
                        <th className="px-5 py-3 font-medium">Status</th>
                        <th className="px-5 py-3 font-medium">Date</th>
                        <th className="px-5 py-3 font-medium">Last Updated</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? (
                        <tr>
                          <td colSpan={6} className="px-5 py-10 text-center text-muted-foreground">
                            Loading...
                          </td>
                        </tr>
                      ) : error ? (
                        <tr>
                          <td colSpan={6} className="px-5 py-10 text-center text-destructive">
                            {error}
                          </td>
                        </tr>
                      ) : visible.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-5 py-10 text-center text-muted-foreground">
                            No issues found.
                          </td>
                        </tr>
                      ) : (
                        visible.map((issue) => (
                          <tr
                            key={issue.id}
                            onClick={() => setSelected(issue)}
                            className="cursor-pointer border-b border-border last:border-0 hover:bg-accent/40"
                          >
                            <td className="px-5 py-4 font-mono text-xs text-muted-foreground">
                              {issue.ticket_id}
                            </td>
                            <td className="px-5 py-4 font-medium">{issue.customer_name}</td>
                            <td className="px-5 py-4 max-w-[320px] text-muted-foreground">
                              <div className="line-clamp-2">{issue.description}</div>
                            </td>
                            <td className="px-5 py-4">
                              <span
                                className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${statusPillClass(issue.status)}`}
                              >
                                <StatusDot status={issue.status} />
                                {issue.status}
                              </span>
                            </td>
                            <td className="px-5 py-4 text-xs text-muted-foreground">
                              {new Date(issue.date).toLocaleDateString(undefined, {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              })}
                            </td>
                            <td className="px-5 py-4 text-xs text-muted-foreground">
                              {new Date(issue.last_updated).toLocaleString()}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}
        </main>
      </div>

      {selected && (
        <IssueDetail
          issue={selected}
          onClose={() => setSelected(null)}
          onUpdated={handleUpdated}
          onDeleted={handleDeleted}
        />
      )}

      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/70 p-4 backdrop-blur-sm"
          onClick={() => setShowForm(false)}
        >
          <div className="w-full max-w-lg" onClick={(e) => e.stopPropagation()}>
            <IssueForm
              onCreated={() => {
                setShowForm(false);
                void load();
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
