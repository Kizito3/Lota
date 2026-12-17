import "server-only";
import { z } from "zod";

const role = z.enum(["manager", "cashier", "inventory_manager"], { error: "Choose a role." });

export const inviteStaffSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(254, "That email is too long."),
  role,
});

export const changeRoleSchema = z.object({ role });

export const inviteTokenSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/, "This invitation link is not valid.");
