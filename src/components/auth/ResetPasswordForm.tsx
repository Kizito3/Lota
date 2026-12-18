"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import FormField from "@/components/ui/FormField";
import { authClient } from "@/library/auth/client";
import { showError, showSuccess } from "@/library/toast";
import { resetPasswordSchema, type ResetPasswordValues } from "@/features/auth/schemas";

interface Props {
  /** From the emailed link. Missing when the link is wrong or has expired. */
  token?: string;
}

/** Sets a new password using the token from the emailed link. */
const ResetPasswordForm = ({ token }: Props) => {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  if (!token) {
    return (
      <div className="grid gap-4">
        <h1 className="font-display text-4xl tracking-tight">This link does not work</h1>
        <p className="text-sm text-muted-foreground">It may have expired or already been used.</p>
        <Link href="/forgot-password" className="font-medium text-primary underline-offset-4 hover:underline">
          Send a new link
        </Link>
      </div>
    );
  }

  const onSubmit = async (values: ResetPasswordValues) => {
    setSubmitting(true);
    const { error } = await authClient.resetPassword({ newPassword: values.password, token });
    if (error) {
      setSubmitting(false);
      showError(error.message ?? "We could not change your password. Ask for a new link and try again.");
      return;
    }
    showSuccess("Password changed. Sign in with your new password.");
    router.replace("/login");
  };

  return (
    <div className="grid gap-8">
      <div className="grid gap-2">
        <h1 className="font-display text-4xl tracking-tight">Choose a new password</h1>
        <p className="text-sm text-muted-foreground">Use at least 8 characters.</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4">
        <FormField id="password" label="New password" error={errors.password?.message}>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            aria-invalid={!!errors.password}
            aria-describedby="password-message"
            className="h-11"
            {...register("password")}
          />
        </FormField>
        <FormField id="confirmPassword" label="Type it again" error={errors.confirmPassword?.message}>
          <Input
            id="confirmPassword"
            type="password"
            autoComplete="new-password"
            aria-invalid={!!errors.confirmPassword}
            aria-describedby="confirmPassword-message"
            className="h-11"
            {...register("confirmPassword")}
          />
        </FormField>
        <Button type="submit" disabled={submitting} className="mt-2 h-11 rounded-full">
          {submitting ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
          Change password
        </Button>
      </form>
    </div>
  );
};

export default ResetPasswordForm;
