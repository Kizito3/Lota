import "server-only";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { createCustomerSchema } from "@/features/customers/validation";
import { expenseSchema } from "@/features/expenses/validation";
import { createProductSchema } from "@/features/products/validation";
import type { GeminiFunction } from "@/library/gemini";
import { formatMoney } from "@/library/money";
import { customersOwing, findCustomers, findProducts, lowStockProducts } from "./data";

/** The things the assistant can do. Reading is immediate; adding only prepares a record to confirm. */
export const FUNCTIONS: GeminiFunction[] = [
  {
    name: "find_products",
    description: "Look up products with their price and how many are in stock. Leave query empty to list some products.",
    parameters: { type: "object", properties: { query: { type: "string", description: "Part of the product name" } } },
  },
  {
    name: "low_stock_products",
    description: "List products that are running low or out of stock.",
    parameters: { type: "object", properties: {} },
  },
  {
    name: "find_customers",
    description: "Look up customers by name or phone, with the amount each one owes.",
    parameters: {
      type: "object",
      properties: { query: { type: "string", description: "Part of the name or phone number" } },
      required: ["query"],
    },
  },
  {
    name: "customers_owing",
    description: "List the customers who owe the business money, biggest debt first.",
    parameters: { type: "object", properties: {} },
  },
  {
    name: "propose_add_product",
    description:
      "Prepare a new product for the user to confirm. Needs a name and a selling price; ask the user if either is missing. It is not saved until they confirm.",
    parameters: {
      type: "object",
      properties: {
        name: { type: "string" },
        selling_price: { type: "number", description: "Price per unit" },
        cost_price: { type: "number", description: "What the business pays per unit" },
        opening_quantity: { type: "number", description: "How many are in stock now" },
        unit: { type: "string", description: "For example pcs, carton, kg" },
        low_stock_threshold: { type: "number", description: "Warn when stock falls to this number" },
        category_name: { type: "string", description: "One of the product categories, if it clearly fits" },
      },
      required: ["name", "selling_price"],
    },
  },
  {
    name: "propose_add_customer",
    description: "Prepare a new customer for the user to confirm. Needs a name. It is not saved until they confirm.",
    parameters: {
      type: "object",
      properties: {
        name: { type: "string" },
        phone: { type: "string", description: "Nigerian phone number" },
        address: { type: "string" },
        notes: { type: "string" },
      },
      required: ["name"],
    },
  },
  {
    name: "propose_add_expense",
    description:
      "Prepare an expense for the user to confirm. Needs what it was for, the amount and one of the expense categories; ask the user if any is missing. It is not saved until they confirm.",
    parameters: {
      type: "object",
      properties: {
        description: { type: "string", description: "What the money was spent on" },
        amount: { type: "number" },
        category_name: { type: "string", description: "Must be one of the expense categories" },
        method: { type: "string", enum: ["cash", "bank_transfer", "pos", "other"], description: "Defaults to cash" },
        date: { type: "string", description: "YYYY-MM-DD. Defaults to today" },
      },
      required: ["description", "amount", "category_name"],
    },
  },
];

const queryArgs = z.object({ query: z.string().trim().max(100).optional() });
const requiredQueryArgs = z.object({ query: z.string().trim().min(1).max(100) });

const amount = z.union([z.number(), z.string()]);
const productArgs = z.object({
  name: z.string(),
  selling_price: amount,
  cost_price: amount.optional(),
  opening_quantity: amount.optional(),
  unit: z.string().optional(),
  low_stock_threshold: amount.optional(),
  category_name: z.string().optional(),
});
const customerArgs = z.object({
  name: z.string(),
  phone: z.string().optional(),
  address: z.string().optional(),
  notes: z.string().optional(),
});
const expenseArgs = z.object({
  description: z.string(),
  amount,
  category_name: z.string(),
  method: z.enum(["cash", "bank_transfer", "pos", "other"]).optional(),
  date: z.string().optional(),
});

const METHOD_LABELS = { cash: "Cash", bank_transfer: "Bank transfer", pos: "POS", other: "Other" } as const;

/** Today in Nigeria, as YYYY-MM-DD. */
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" });

const drop = <T extends Record<string, unknown>>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined && v !== "")) as Partial<T>;

const findByName = (list: { id: string; name: string }[], name: string | undefined) =>
  name ? list.find((item) => item.name.toLowerCase() === name.trim().toLowerCase()) : undefined;

/** What went wrong in a form the model can act on, such as asking the user for a missing detail. */
const problem = (error: z.ZodError) => ({ error: error.issues.map((issue) => issue.message).join(" ") });

interface Run {
  userId: string;
  context: AssistantContext;
  proposals: AssistantProposal[];
}

/** Runs one tool call. The result goes back to the model, so it never throws. */
export async function runTool(name: string, rawArgs: Record<string, unknown>, run: Run): Promise<Record<string, unknown>> {
  const { userId, context, proposals } = run;
  const money = (value: string | number) => formatMoney(value, context.currency, Number(value) % 1 === 0 ? 0 : 2);

  switch (name) {
    case "find_products": {
      const args = queryArgs.safeParse(rawArgs);
      return { products: await findProducts(userId, context.businessId, args.success ? (args.data.query ?? null) : null) };
    }
    case "low_stock_products":
      return { products: await lowStockProducts(userId, context.businessId) };

    case "find_customers": {
      const args = requiredQueryArgs.safeParse(rawArgs);
      if (!args.success) return { error: "Say which name or phone number to look for." };
      return { customers: await findCustomers(userId, context.businessId, args.data.query) };
    }
    case "customers_owing":
      return { customers: await customersOwing(userId, context.businessId) };

    case "propose_add_product": {
      const args = productArgs.safeParse(rawArgs);
      if (!args.success) return problem(args.error);
      const input = args.data;
      const category = findByName(context.productCategories, input.category_name);
      const body = drop({
        name: input.name,
        sellingPrice: input.selling_price,
        costPrice: input.cost_price,
        openingQuantity: input.opening_quantity,
        lowStockThreshold: input.low_stock_threshold,
        unit: input.unit,
        categoryId: category?.id,
      });
      const checked = createProductSchema.safeParse(body);
      if (!checked.success) return problem(checked.error);

      const lines = [{ label: "Selling price", value: money(checked.data.sellingPrice) }];
      if (checked.data.costPrice) lines.push({ label: "Cost price", value: money(checked.data.costPrice) });
      if (checked.data.openingQuantity) lines.push({ label: "In stock", value: `${checked.data.openingQuantity} ${checked.data.unit ?? ""}`.trim() });
      if (category) lines.push({ label: "Category", value: category.name });
      proposals.push({ id: randomUUID(), tool: "add_product", title: checked.data.name, lines, body });
      return { status: "shown to the user, waiting for them to confirm" };
    }

    case "propose_add_customer": {
      const args = customerArgs.safeParse(rawArgs);
      if (!args.success) return problem(args.error);
      const body = drop(args.data);
      const checked = createCustomerSchema.safeParse(body);
      if (!checked.success) return problem(checked.error);

      const lines: { label: string; value: string }[] = [];
      if (checked.data.phone) lines.push({ label: "Phone", value: checked.data.phone });
      if (checked.data.address) lines.push({ label: "Address", value: checked.data.address });
      if (checked.data.notes) lines.push({ label: "Notes", value: checked.data.notes });
      proposals.push({ id: randomUUID(), tool: "add_customer", title: checked.data.name, lines, body });
      return { status: "shown to the user, waiting for them to confirm" };
    }

    case "propose_add_expense": {
      const args = expenseArgs.safeParse(rawArgs);
      if (!args.success) return problem(args.error);
      const input = args.data;
      const category = findByName(context.expenseCategories, input.category_name);
      if (!category) {
        return {
          error: `There is no expense category called "${input.category_name}". Ask the user to pick one of: ${
            context.expenseCategories.map((item) => item.name).join(", ") || "none yet (they must add one first)"
          }.`,
        };
      }
      const body = {
        categoryId: category.id,
        description: input.description,
        amount: input.amount,
        method: input.method ?? "cash",
        date: input.date ?? today(),
      };
      const checked = expenseSchema.safeParse(body);
      if (!checked.success) return problem(checked.error);

      proposals.push({
        id: randomUUID(),
        tool: "add_expense",
        title: checked.data.description,
        lines: [
          { label: "Amount", value: money(checked.data.amount) },
          { label: "Category", value: category.name },
          { label: "Paid by", value: METHOD_LABELS[checked.data.method] },
          { label: "Date", value: checked.data.date },
        ],
        body,
      });
      return { status: "shown to the user, waiting for them to confirm" };
    }

    default:
      return { error: `There is no tool called ${name}.` };
  }
}
