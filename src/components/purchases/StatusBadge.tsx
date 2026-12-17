import { Badge } from "@/components/ui/badge";

const LABELS: Record<PurchaseStatus, string> = {
  draft: "Draft",
  ordered: "Ordered",
  partially_received: "Part delivered",
  received: "Received",
  cancelled: "Cancelled",
};

/** The state of a purchase order. */
const StatusBadge = ({ status }: { status: PurchaseStatus }) => {
  if (status === "cancelled") return <Badge variant="destructive" className="rounded-full">{LABELS[status]}</Badge>;
  if (status === "received") return <Badge variant="secondary" className="rounded-full">{LABELS[status]}</Badge>;
  return <Badge variant="secondary" className="rounded-full bg-gold/25 text-foreground">{LABELS[status]}</Badge>;
};

export default StatusBadge;
