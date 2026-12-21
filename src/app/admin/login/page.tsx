import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getAdminSession, SESSION_COOKIE } from "@/lib/auth";
import AdminLoginForm from "@/components/admin/AdminLoginForm";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  if (token) {
    const user = await getAdminSession(token);

    if (user) {
      redirect("/admin");
    }
  }

  return <AdminLoginForm />;
}