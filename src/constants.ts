import { LayoutDashboard, Settings } from "lucide-react";

const APP_NAME = "NaijaBiz";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

const SITE_DESCRIPTION =
  "Sales, stock, customers, staff and invoices for Nigerian businesses, in one simple dashboard.";

/** Sidebar items for the business dashboard. `href` is relative to /app/[businessSlug]. */
const DASHBOARD_NAV: DashboardNavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    roles: ["owner", "manager", "cashier", "inventory_manager"],
  },
  {
    label: "Settings",
    href: "/settings",
    icon: Settings,
    roles: ["owner"],
  },
];

const BUSINESS_CATEGORIES: { value: BusinessCategory; label: string }[] = [
  { value: "supermarket", label: "Supermarket / provision store" },
  { value: "fashion", label: "Fashion and clothing" },
  { value: "electronics", label: "Electronics and gadgets" },
  { value: "cosmetics", label: "Cosmetics and beauty" },
  { value: "wholesale", label: "Wholesale and distribution" },
  { value: "general_retail", label: "General retail" },
  { value: "other", label: "Something else" },
];

const CURRENCIES = [
  { value: "NGN", label: "Nigerian Naira (₦)" },
  { value: "USD", label: "US Dollar ($)" },
  { value: "GBP", label: "British Pound (£)" },
];

const NIGERIAN_STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno",
  "Cross River", "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu", "FCT", "Gombe", "Imo",
  "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi", "Kogi", "Kwara", "Lagos", "Nasarawa",
  "Niger", "Ogun", "Ondo", "Osun", "Oyo", "Plateau", "Rivers", "Sokoto", "Taraba", "Yobe",
  "Zamfara",
];

/** Links in the marketing header and footer. Sections of the home page for now. */
const MARKETING_NAV = [
  { label: "Features", href: "/#features" },
  { label: "How it works", href: "/#how-it-works" },
  { label: "Pricing", href: "/pricing" },
  { label: "Blog", href: "/blog" },
  { label: "FAQ", href: "/#faq" },
];

const PLAN_FEATURE_LABELS: Record<PlanFeature, string> = {
  sales: "Sales and receipts",
  inventory: "Inventory management",
  customers: "Customer records",
  basic_reports: "Daily, weekly and monthly sales reports",
  expenses: "Expense tracking",
  suppliers: "Suppliers and stock purchases",
  invoices: "Invoices you can share on WhatsApp",
  advanced_reports: "Profit and loss, stock value and debt reports",
  customer_debts: "Customer credit and debt tracking",
  multi_branch: "Multiple branches",
  advanced_analytics: "Advanced analytics",
  employee_reports: "Sales by staff member",
  priority_support: "Priority support",
};

const ROLE_LABELS: Record<MemberRole, string> = {
  owner: "Owner",
  manager: "Manager",
  cashier: "Cashier",
  inventory_manager: "Inventory manager",
};

export {
  APP_NAME,
  SITE_URL,
  SITE_DESCRIPTION,
  DASHBOARD_NAV,
  BUSINESS_CATEGORIES,
  CURRENCIES,
  NIGERIAN_STATES,
  ROLE_LABELS,
  MARKETING_NAV,
  PLAN_FEATURE_LABELS,
};
