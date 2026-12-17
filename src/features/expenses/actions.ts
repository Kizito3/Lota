"use server";

import { requireMembership } from "@/features/businesses/data";
import { runAction } from "@/library/actions";
import { AppError } from "@/library/db/errors";
import { withUser } from "@/library/db/pool";
import { categoryNameSchema, expenseSchema } from "./validation";

const MANAGERS = ["owner", "manager"] as const;

export async function createExpenseAction({ businessId, body: input }: CreateExpenseParams): Promise<ActionResult<{ id: string }>> {
  return runAction(async (user) => {
    const body = expenseSchema.parse(input);

    return withUser(user.id, async (db) => {
      await requireMembership(db, user.id, businessId, MANAGERS);
      const { rows } = await db.query<{ id: string }>(
        `select app.create_expense($1, $2, $3, $4, $5::payment_method, $6, $7::date) as id`,
        [businessId, body.categoryId, body.description, body.amount, body.method, body.label, body.date],
      );
      const id = rows[0]?.id;
      if (!id) throw new AppError("Could not record the expense.");
      return { id };
    });
  });
}

export async function updateExpenseAction({
  businessId,
  expenseId,
  body: input,
}: UpdateExpenseParams): Promise<ActionResult<{ id: string }>> {
  return runAction(async (user) => {
    const body = expenseSchema.parse(input);

    return withUser(user.id, async (db) => {
      await requireMembership(db, user.id, businessId, MANAGERS);
      await db.query(`select app.update_expense($1, $2, $3, $4, $5, $6::payment_method, $7, $8::date)`, [
        businessId,
        expenseId,
        body.categoryId,
        body.description,
        body.amount,
        body.method,
        body.label,
        body.date,
      ]);
      return { id: expenseId };
    });
  });
}

export async function deleteExpenseAction({ businessId, expenseId }: DeleteExpenseParams): Promise<ActionResult<{ id: string }>> {
  return runAction(async (user) => {
    return withUser(user.id, async (db) => {
      await requireMembership(db, user.id, businessId, MANAGERS);
      await db.query(`select app.delete_expense($1, $2)`, [businessId, expenseId]);
      return { id: expenseId };
    });
  });
}

export async function createExpenseCategoryAction({
  businessId,
  name,
}: CreateExpenseCategoryParams): Promise<ActionResult<ExpenseCategory>> {
  return runAction(async (user) => {
    const categoryName = categoryNameSchema.parse(name);

    return withUser(user.id, async (db) => {
      await requireMembership(db, user.id, businessId, MANAGERS);
      const { rows } = await db.query<ExpenseCategory>(
        `insert into expense_categories (business_id, name) values ($1, $2) returning id, name`,
        [businessId, categoryName],
      );
      const category = rows[0];
      if (!category) throw new AppError("Could not add the category.");
      return category;
    });
  });
}

/** Deletes a category nobody has used. A category with expenses stays, so past spending keeps its label. */
export async function deleteExpenseCategoryAction({
  businessId,
  categoryId,
}: DeleteExpenseCategoryParams): Promise<ActionResult<{ id: string }>> {
  return runAction(async (user) => {
    return withUser(user.id, async (db) => {
      await requireMembership(db, user.id, businessId, MANAGERS);
      const used = await db.query(`select 1 from expenses where business_id = $1 and category_id = $2 limit 1`, [businessId, categoryId]);
      if (used.rowCount) throw new AppError("This category has expenses recorded under it, so it cannot be deleted.");
      const { rowCount } = await db.query(`delete from expense_categories where business_id = $1 and id = $2`, [businessId, categoryId]);
      if (!rowCount) throw new AppError("Category not found.");
      return { id: categoryId };
    });
  });
}
