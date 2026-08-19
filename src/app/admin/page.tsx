import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { verifySession } from "@/lib/auth";
import { getAllGames } from "@/lib/db";
import AdminView from "@/components/AdminView";

export const dynamic = "force-dynamic";

export default function AdminPage() {
  const token = cookies().get("awith-admin")?.value;
  if (!verifySession(token)) redirect("/admin/login");

  const games = getAllGames();
  return <AdminView games={games} />;
}
