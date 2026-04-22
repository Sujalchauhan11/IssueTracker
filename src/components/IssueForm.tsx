import { useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";

interface Props {
  onCreated: () => void;
}

export function IssueForm({ onCreated }: Props) {
  const { user } = useAuth();
  const [customerName, setCustomerName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!user) return setError("You must be signed in");
    if (!customerName.trim()) return setError("Customer name is required");
    if (customerName.trim().length > 100) return setError("Customer name too long");
    if (!description.trim()) return setError("Description is required");
    if (description.trim().length > 2000) return setError("Description too long");

    setSubmitting(true);
    try {
      const { error: insertErr } = await supabase.from("issues").insert({
        user_id: user.id,
        customer_name: customerName.trim(),
        description: description.trim(),
        ticket_id: "", // trigger fills
      });
      if (insertErr) throw insertErr;
      setCustomerName("");
      setDescription("");
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create issue");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-lg border border-border bg-card p-4 space-y-3">
      <h2 className="text-lg font-semibold text-card-foreground">New Issue</h2>

      <div className="space-y-1">
        <label className="text-sm font-medium text-foreground" htmlFor="customer">
          Customer Name
        </label>
        <input
          id="customer"
          type="text"
          value={customerName}
          onChange={(e) => setCustomerName(e.target.value)}
          maxLength={100}
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          placeholder="Jane Doe"
        />
      </div>

      <div className="space-y-1">
        <label className="text-sm font-medium text-foreground" htmlFor="desc">
          Issue Description
        </label>
        <textarea
          id="desc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={4}
          maxLength={2000}
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          placeholder="Describe the issue..."
        />
      </div>

      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
      >
        {submitting ? "Saving..." : "Create Issue"}
      </button>
    </form>
  );
}
