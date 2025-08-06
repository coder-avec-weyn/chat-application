import DashboardNavbar from "@/components/dashboard-navbar";
import ChatInterface from "@/components/chat-interface";
import { redirect } from "next/navigation";
import { createClient } from "../../../supabase/server";
import { cookies } from "next/headers";

export default async function Dashboard() {
  const cookieStore = cookies();
  const sessionToken = cookieStore.get("session_token")?.value;

  if (!sessionToken) {
    return redirect("/sign-in");
  }

  const supabase = await createClient();

  // Get user from session
  const { data: session } = await supabase
    .from("user_sessions")
    .select(
      `
      user_id,
      simple_users (
        id,
        email,
        full_name,
        avatar_url,
        status
      )
    `,
    )
    .eq("session_token", sessionToken)
    .single();

  if (!session) {
    return redirect("/sign-in");
  }

  const user = session.simple_users;

  return (
    <>
      <DashboardNavbar user={user} />
      <main className="w-full h-screen">
        <ChatInterface user={user} />
      </main>
    </>
  );
}
