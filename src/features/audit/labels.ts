/** Plain-language names for the actions recorded in the activity log, and the areas used to filter them. */

export const AUDIT_AREAS: { value: AuditArea; label: string; prefixes: string[] }[] = [
  { value: "sales", label: "Sales", prefixes: ["sale."] },
  { value: "invoices", label: "Invoices", prefixes: ["invoice."] },
  { value: "inventory", label: "Products and stock", prefixes: ["product.", "stock."] },
  { value: "customers", label: "Customers", prefixes: ["customer."] },
  { value: "purchases", label: "Suppliers and purchases", prefixes: ["purchase.", "supplier."] },
  { value: "expenses", label: "Expenses", prefixes: ["expense."] },
  { value: "team", label: "Team", prefixes: ["staff."] },
  { value: "business", label: "Business settings", prefixes: ["business."] },
];

const ACTION_LABELS: Record<string, string> = {
  "sale.created": "Made a sale",
  "sale.voided": "Cancelled a sale",
  "invoice.created": "Created an invoice",
  "invoice.payment": "Recorded an invoice payment",
  "invoice.voided": "Cancelled an invoice",
  "product.created": "Added a product",
  "product.updated": "Changed a product",
  "product.archived": "Removed a product",
  "stock.adjusted": "Adjusted stock",
  "customer.payment": "Recorded a customer payment",
  "supplier.payment": "Paid a supplier",
  "purchase.created": "Created a purchase order",
  "purchase.received": "Received goods",
  "purchase.cancelled": "Cancelled a purchase order",
  "expense.created": "Recorded an expense",
  "expense.updated": "Changed an expense",
  "expense.deleted": "Deleted an expense",
  "staff.invited": "Invited a team member",
  "staff.invitation_cancelled": "Cancelled an invitation",
  "staff.joined": "Joined the team",
  "staff.role_changed": "Changed a team member's role",
  "staff.deactivated": "Switched off a team member's access",
  "staff.reactivated": "Restored a team member's access",
  "business.created": "Created the business",
  "business.updated": "Changed business settings",
};

export function auditLabel(action: string): string {
  return ACTION_LABELS[action] ?? action.replace(/[._]/g, " ");
}
