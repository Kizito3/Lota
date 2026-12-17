"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, Copy, Loader2, MessageCircle, UserPlus } from "lucide-react";
import FormField from "@/components/ui/FormField";
import OptionSelect from "@/components/ui/OptionSelect";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ROLE_LABELS } from "@/constants";
import { useInviteStaff } from "@/features/team/mutations";
import { showError } from "@/library/toast";

interface Props {
  businessId: string;
  /** Fills in an earlier invitation, to make a fresh link for the same person. */
  initial?: { email: string; role: StaffRole };
  triggerLabel?: string;
  variant?: "default" | "outline";
  disabled?: boolean;
}

const ROLES: StaffRole[] = ["manager", "cashier", "inventory_manager"];
const ROLE_HELP: Record<StaffRole, string> = {
  manager: "Everything except settings and the team: sales, stock, customers, expenses and reports.",
  cashier: "Makes sales, takes payments from customers and issues invoices.",
  inventory_manager: "Manages products, stock, suppliers and purchases.",
};
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** Invites a staff member. The invitation link is shown once, to share with them. */
const InviteStaffDialog = ({ businessId, initial, triggerLabel = "Invite staff", variant = "default", disabled = false }: Props) => {
  const router = useRouter();
  const invite = useInviteStaff();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState(initial?.email ?? "");
  const [role, setRole] = useState<StaffRole | "">(initial?.role ?? "");
  const [touched, setTouched] = useState(false);
  const [link, setLink] = useState<InviteLink | null>(null);
  const [copied, setCopied] = useState(false);

  const emailError = touched && !EMAIL.test(email.trim()) ? "Enter a valid email address." : undefined;
  const roleError = touched && !role ? "Choose a role." : undefined;

  const submit = () => {
    setTouched(true);
    if (!EMAIL.test(email.trim()) || !role) return;
    invite.mutate(
      { businessId, email: email.trim(), role },
      {
        onSuccess: (created) => {
          setLink(created);
          router.refresh();
        },
      },
    );
  };

  const reset = () => {
    setLink(null);
    setCopied(false);
    setTouched(false);
    setEmail(initial?.email ?? "");
    setRole(initial?.role ?? "");
    invite.reset();
  };

  const copy = async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link.url);
      setCopied(true);
    } catch {
      showError("Could not copy the link. Select it and copy it by hand.");
    }
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      <SheetTrigger asChild>
        <Button variant={variant} disabled={disabled} className="h-11 rounded-full px-5">
          <UserPlus aria-hidden="true" />
          {triggerLabel}
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-full gap-0 overflow-y-auto p-4 sm:max-w-md sm:p-6">
        <SheetHeader className="p-0">
          <SheetTitle className="font-display text-3xl font-normal tracking-tight">{link ? "Share the link" : "Invite staff"}</SheetTitle>
          <SheetDescription>
            {link
              ? `Send this link to ${link.email}. It works once, for that email address only, and expires in 7 days.`
              : "They get access to this business after they sign in with the email you enter and open the link you share."}
          </SheetDescription>
        </SheetHeader>

        {link ? (
          <div className="mt-6 grid gap-4">
            <Input readOnly value={link.url} aria-label="Invitation link" className="h-11" onFocus={(event) => event.target.select()} />
            <div className="flex flex-wrap gap-3">
              <Button type="button" className="h-11 rounded-full px-5" onClick={copy}>
                {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                {copied ? "Copied" : "Copy link"}
              </Button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`You are invited to join our business on NaijaBiz. Open this link and sign in with ${link.email}: ${link.url}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full border px-5 text-sm font-medium transition-colors hover:bg-secondary"
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                Send on WhatsApp
              </a>
            </div>
            <p className="text-sm text-muted-foreground">This link cannot be shown again. If you lose it, make a new one from the team page.</p>
          </div>
        ) : (
          <form
            className="mt-6 grid gap-4"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              submit();
            }}
          >
            <FormField id="invite-email" label="Their email address" error={emailError}>
              <Input
                id="invite-email"
                type="email"
                autoComplete="off"
                value={email}
                aria-invalid={!!emailError}
                aria-describedby="invite-email-message"
                className="h-11"
                onChange={(event) => setEmail(event.target.value)}
              />
            </FormField>
            <FormField id="invite-role" label="Role" error={roleError} hint={role ? ROLE_HELP[role] : undefined}>
              <OptionSelect
                id="invite-role"
                value={role}
                onChange={(value) => setRole(value as StaffRole)}
                options={ROLES.map((value) => ({ value, label: ROLE_LABELS[value] }))}
                placeholder="Choose a role"
                invalid={!!roleError}
              />
            </FormField>
            <Button type="submit" className="h-12 rounded-full text-base" disabled={invite.isPending}>
              {invite.isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              Create invitation
            </Button>
          </form>
        )}
      </SheetContent>
    </Sheet>
  );
};

export default InviteStaffDialog;
