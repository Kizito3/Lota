import { Badge } from "@/components/ui/badge";

const LABELS: Record<InvoiceStatus, string> = {
  draft: "Draft",
  unpaid: "Unpaid",
  partially_paid: "Part paid",
  paid: "Paid",
  void: "Cancelled",
};

interface Props {
  status: InvoiceStatus;
  overdue: boolean;
}

/** The state of an invoice. An unpaid invoice past its due date reads "Overdue". */
const InvoiceStatusBadge = ({ status, overdue }: Props) => {
  if (status === "void") return <Badge variant="destructive" className="rounded-full">{LABELS[status]}</Badge>;
  if (status === "paid") return <Badge variant="secondary" className="rounded-full">{LABELS[status]}</Badge>;
  if (overdue) return <Badge variant="destructive" className="rounded-full">Overdue</Badge>;
  return <Badge variant="secondary" className="rounded-full bg-gold/25 text-foreground">{LABELS[status]}</Badge>;
};

export default InvoiceStatusBadge;
