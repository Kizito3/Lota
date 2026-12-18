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
import { showError } from "@/library/toast";
import { loginSchema, type LoginValues } from "@/features/auth/schemas";

interface Props {
  /** Where to go after signing in. Defaults to the dashboard. */
  next?: string;
}

const LoginForm = ({ next }: Props) => {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (values: LoginValues) => {
    setSubmitting(true);
    const { error } = await authClient.signIn.email({
      email: values.email,
      password: values.password,
    });
    if (error) {
      setSubmitting(false);
      showError(error.message ?? "Those details didn't work. Check them and try again.");
      return;
    }
    router.replace(next ?? "/app");
    router.refresh();
  };

  return (
    <div className="grid gap-8">
      <div className="grid gap-2">
        <h1 className="font-display text-4xl tracking-tight">Welcome back</h1>
        <p className="text-sm text-muted-foreground">Sign in to see how your business is doing.</p>
      </div>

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
        <FormField id="password" label="Password" error={errors.password?.message}>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            aria-invalid={!!errors.password}
            aria-describedby="password-message"
            className="h-11"
            {...register("password")}
          />
        </FormField>
        <Link href="/forgot-password" className="justify-self-end text-sm font-medium text-primary underline-offset-4 hover:underline">
          Forgot password?
        </Link>
        <Button type="submit" disabled={submitting} className="mt-2 h-11 rounded-full">
          {submitting ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
          Sign in
        </Button>
      </form>

      <p className="text-sm text-muted-foreground">
        New to LOTA?{" "}
        <Link href={next ? `/register?next=${next}` : "/register"} className="font-medium text-primary underline-offset-4 hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
};

export default LoginForm;
