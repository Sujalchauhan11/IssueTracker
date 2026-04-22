export type IssueStatus = "Open" | "In Progress" | "Resolved";

export interface Issue {
  id: string;
  ticket_id: string;
  user_id: string;
  customer_name: string;
  description: string;
  status: IssueStatus;
  date: string;
  last_updated: string;
}

export function nextStatus(current: IssueStatus): IssueStatus | null {
  if (current === "Open") return "In Progress";
  if (current === "In Progress") return "Resolved";
  return null;
}
