import Link from "next/link";
import { ExternalLink, Newspaper } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import Logo from "@/components/ui/Logo";
import UserMenu from "@/components/dashboard-shell/UserMenu";

interface Props {
  user: { name: string; email: string };
  children: React.ReactNode;
}

/** The frame around the super admin pages: a sidebar on large screens and a top bar everywhere. */
const AdminLayout = ({ user, children }: Props) => {
  return (
    <div className="min-h-dvh bg-background lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col gap-6 border-r bg-background px-4 py-5 lg:flex">
        <Logo href="/admin/blog" className="px-2" />
        <nav aria-label="Admin" className="grid gap-0.5">
          <Link
            href="/admin/blog"
            aria-current="page"
            className="flex h-10 items-center gap-3 rounded-lg bg-accent px-3 text-sm font-medium text-accent-foreground"
          >
            <Newspaper className="size-[18px]" aria-hidden="true" />
            Blog posts
          </Link>
        </nav>
        <Link
          href="/blog"
          className="mt-auto flex h-10 items-center gap-3 rounded-lg px-3 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          <ExternalLink className="size-[18px]" aria-hidden="true" />
          View public blog
        </Link>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/85 px-4 backdrop-blur sm:px-6">
          <Link href="/admin/blog" className="font-medium lg:hidden">
            Blog posts
          </Link>
          <div className="ml-auto flex items-center gap-3">
            <Badge variant="secondary" className="rounded-full">
              Super admin
            </Badge>
            <UserMenu name={user.name} email={user.email} />
          </div>
        </header>
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">{children}</main>
      </div>
    </div>
  );
};

export default AdminLayout;
