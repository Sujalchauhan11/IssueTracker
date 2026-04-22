import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { nextStatus, type Issue } from "@/lib/issues";

interface Props {
  issue: Issue;
  onClose: () => void;
  onUpdated: (updated: Issue) => void;
  onDeleted: (id: string) => void;
}

export function IssueDetail({ issue, onClose, onUpdated, onDeleted }: Props) {
  const { role } = useAuth();
  const isAdmin = role === "admin";
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const next = nextStatus(issue.status);

  async function advance() {
    if (!next || !isAdmin) return;
    setError(null);
    setBusy(true);
    try {
      const { data, error: e } = await supabase
        .from("issues")
        .update({ status: next })
        .eq("id", issue.id)
        .select()
        .single();
      if (e) throw e;
      onUpdated(data as Issue);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!isAdmin) return;
    if (!confirm("Delete this issue? This cannot be undone.")) return;
    setError(null);
    setBusy(true);
    try {
      const { error: e } = await supabase.from("issues").delete().eq("id", issue.id);
      if (e) throw e;
      onDeleted(issue.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-lg border border-border bg-card p-6 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-xs text-muted-foreground">{issue.ticket_id}</p>
            <h2 className="mt-1 text-xl font-semibold text-card-foreground">
              {issue.customer_name}
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Created: {new Date(issue.date).toLocaleString()}
            </p>
            <p className="text-xs text-muted-foreground">
              Last updated: {new Date(issue.last_updated).toLocaleString()}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-md border border-input bg-background px-3 py-1 text-sm hover:bg-accent"
          >
            Close
          </button>
        </div>

        <div className="mt-4">
          <span className="inline-block rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
            {issue.status}
          </span>
        </div>

        <div className="mt-4 whitespace-pre-wrap rounded-md bg-muted p-3 text-sm text-foreground">
          {issue.description}
        </div>

        {error && <p className="mt-3 text-sm text-destructive">{error}</p>}

        <div className="mt-5 flex justify-end gap-2">
          {isAdmin && (
            <button
              onClick={remove}
              disabled={busy}
              className="rounded-md border border-destructive/40 bg-background px-4 py-2 text-sm font-medium text-destructive hover:bg-destructive/10 disabled:opacity-50"
            >
              Delete
            </button>
          )}
          {isAdmin && next && (
            <button
              onClick={advance}
              disabled={busy}
              className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {busy ? "Updating..." : `Move to ${next}`}
            </button>
          )}
          {isAdmin && !next && (
            <span className="text-sm text-muted-foreground">Issue resolved</span>
          )}
          {!isAdmin && (
            <span className="text-sm text-muted-foreground">View only</span>
          )}
        </div>
      </div>
    </div>
  );
}
