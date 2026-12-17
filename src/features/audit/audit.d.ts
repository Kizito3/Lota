export {};

declare global {
  /** A group of related actions, used to filter the activity log. */
  type AuditArea = "sales" | "invoices" | "inventory" | "customers" | "purchases" | "expenses" | "team" | "business";

  interface GetAuditLogParams {
    businessId: string;
    area?: AuditArea;
    /** A person's user id. */
    actorId?: string;
    /** Lagos calendar dates, "2026-12-17". */
    from?: string;
    to?: string;
    page?: number;
  }

  interface AuditEntry {
    id: string;
    /** What happened, e.g. "sale.voided". */
    action: string;
    entityType: string;
    entityId: string | null;
    /** Null for actions with no signed-in person behind them. */
    actorName: string | null;
    createdAt: string;
    beforeData: Record<string, unknown> | null;
    afterData: Record<string, unknown> | null;
  }

  interface AuditPage {
    entries: AuditEntry[];
    page: number;
    pageCount: number;
    total: number;
  }

  interface AuditPerson {
    userId: string;
    name: string;
  }
}
