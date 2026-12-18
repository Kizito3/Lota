"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import FormField from "@/components/ui/FormField";
import { authClient } from "@/library/auth/client";
import { showError } from "@/library/toast";
import { forgotPasswordSchema, type ForgotPasswordValues } from "@/features/auth/schemas";

/** Asks for an email address and sends a link for choosing a new password. */
const ForgotPasswordForm = () => {
  const [submitting, setSubmitting] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (values: ForgotPasswordValues) => {
    setSubmitting(true);
    const { error } = await authClient.requestPasswordReset({
      email: values.email,
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setSubmitting(false);
    if (error) {
      showError(error.message ?? "We could not send the email. Please try again.");
      return;
    }
    setSentTo(values.email);
  };

  return (
    <div className="grid gap-8">
      <div className="grid gap-2">
        <h1 className="font-display text-4xl tracking-tight">Forgot password?</h1>
        <p className="text-sm text-muted-foreground">We will email you a link for choosing a new one.</p>
      </div>

      {sentTo ? (
        // The same words whether or not the address has an account, so nobody can probe for accounts.
        <p role="status" className="rounded-xl border bg-card p-4 text-sm">
          If there is an account for <span className="font-medium break-all">{sentTo}</span>, a reset link is on its way. Check your
          spam folder too.
        </p>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4">
          <FormField id="email" label="Email address" error={errors.email?.message}>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              aria-invalid={!!errors.email}
              aria-describedby="email-message"
              className="h-11"
              {...register("email")}
            />
          </FormField>
          <Button type="submit" disabled={submitting} className="mt-2 h-11 rounded-full">
            {submitting ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
            Send reset link
          </Button>
        </form>
      )}

      <p className="text-sm text-muted-foreground">
        <Link href="/login" className="font-medium text-primary underline-offset-4 hover:underline">
          Back to sign in
        </Link>
      </p>
    </div>
  );
};

export default ForgotPasswordForm;
