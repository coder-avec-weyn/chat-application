import Link from "next/link";
import { createClient } from "../../supabase/server";
import { Button } from "./ui/button";
import { cookies } from "next/headers";
import UserProfile from "./user-profile";

export default async function Navbar() {
  const cookieStore = cookies();
  const sessionToken = cookieStore.get("session_token")?.value;
  let user = null;

  if (sessionToken) {
    const supabase = await createClient();
    const { data: session } = await supabase
      .from("user_sessions")
      .select(
        `
        simple_users (
          id,
          email,
          full_name
        )
      `,
      )
      .eq("session_token", sessionToken)
      .single();

    user = session?.simple_users;
  }

  return (
    <nav className="w-full border-b border-gray-200 bg-white py-2">
      <div className="container mx-auto px-4 flex justify-between items-center">
        <Link href="/" prefetch className="text-xl font-bold">
          ChatFlow
        </Link>
        <div className="flex gap-4 items-center">
          {user ? (
            <>
              <Link
                href="/dashboard"
                className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900"
              >
                <Button>Dashboard</Button>
              </Link>
              <UserProfile />
            </>
          ) : (
            <>
              <Link
                href="/sign-in"
                className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900"
              >
                Sign In
              </Link>
              <Link
                href="/sign-up"
                className="px-4 py-2 text-sm font-medium text-white bg-black rounded-md hover:bg-gray-800"
              >
                Sign Up
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
