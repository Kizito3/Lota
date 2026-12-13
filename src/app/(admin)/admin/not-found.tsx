import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto grid max-w-md justify-items-center gap-3 px-4 py-24 text-center">
      <h1 className="font-display text-4xl">Page not found</h1>
      <p className="text-muted-foreground">This page does not exist, or you do not have access to it.</p>
      <Link href="/" className="mt-2 text-sm font-medium text-primary underline underline-offset-4">
        Go to the home page
      </Link>
    </div>
  );
}
