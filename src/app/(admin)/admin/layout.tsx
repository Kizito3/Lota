import { notFound } from "next/navigation";
import AdminLayout from "@/layouts/AdminLayout";
import { isPlatformAdmin } from "@/library/auth/admin";
import { getRealUser } from "@/library/auth/session";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const user = await getRealUser();
  // Anyone who is not a super admin sees the same page as for an address that does not exist.
  if (!user || !(await isPlatformAdmin())) notFound();

  return <AdminLayout user={user}>{children}</AdminLayout>;
}
