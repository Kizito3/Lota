"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import FormField from "@/components/ui/FormField";
import { setMarketingOptIn } from "@/features/account/client-safe";
import { authClient } from "@/library/auth/client";
import { showError } from "@/library/toast";
import { registerSchema, type RegisterValues } from "@/features/auth/schemas";

interface Props {
  /** Where to go after creating the account. Defaults to setting up a business. */
  next?: string;
}

const RegisterForm = ({ next }: Props) => {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  // Unticked until they choose: marketing email needs a clear yes.
  const [wantsNews, setWantsNews] = useState(false);
  const [verifyEmail, setVerifyEmail] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "" },
  });

  const onSubmit = async (values: RegisterValues) => {
    setSubmitting(true);
    const { data, error } = await authClient.signUp.email({
      name: values.name,
      email: values.email,
      password: values.password,
    });
    setSubmitting(false);
    if (error) {
      showError(error.message ?? "We couldn't create your account. Please try again.");
      return;
    }
    // With email verification switched on in Neon Auth, sign-up returns no session yet.
    if (!data?.token) {
      setVerifyEmail(values.email);
      return;
    }
    // The account exists either way; they can change this later from the account menu.
    if (wantsNews) await setMarketingOptIn(true).catch(() => undefined);
    router.replace(next ?? "/onboarding");
    router.refresh();
  };

  if (verifyEmail) {
    return (
      <div className="grid gap-4" role="status">
        <span className="grid size-11 place-items-center rounded-full bg-accent text-accent-foreground">
          <MailCheck className="size-5" aria-hidden="true" />
        </span>
        <h1 className="font-display text-4xl tracking-tight">Check your email</h1>
        <p className="text-sm text-muted-foreground">
          We sent a link to <span className="font-medium text-foreground">{verifyEmail}</span>. Open
          it to confirm your address, then sign in.
        </p>
        <Button asChild variant="outline" className="mt-2 h-11 rounded-full">
          <Link href={next ? `/login?next=${next}` : "/login"}>Go to sign in</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="grid gap-8">
      <div className="grid gap-2">
        <h1 className="font-display text-4xl tracking-tight">Start your free trial</h1>
        <p className="text-sm text-muted-foreground">
          14 days free. No card needed. Set up your business in about five minutes.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4">
        <FormField id="name" label="Your full name" error={errors.name?.message}>
          <Input
            id="name"
            autoComplete="name"
            aria-invalid={!!errors.name}
            aria-describedby="name-message"
            className="h-11"
            {...register("name")}
          />
        </FormField>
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
        <FormField
          id="password"
          label="Password"
          hint="At least 8 characters."
          error={errors.password?.message}
        >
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
        <label className="flex items-start gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            checked={wantsNews}
            onChange={(event) => setWantsNews(event.target.checked)}
            className="mt-0.5 size-4 shrink-0 accent-primary"
          />
          Email me product news, tips and offers (optional)
        </label>
        <Button type="submit" disabled={submitting} className="mt-2 h-11 rounded-full">
          {submitting ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
          Create account
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          By creating an account you agree to our{" "}
          <Link href="/terms" target="_blank" className="underline underline-offset-4">
            Terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" target="_blank" className="underline underline-offset-4">
            Privacy Policy
          </Link>
          .
        </p>
      </form>

      <p className="text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href={next ? `/login?next=${next}` : "/login"} className="font-medium text-primary underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
};

export default RegisterForm;
