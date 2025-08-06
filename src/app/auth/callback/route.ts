import { redirect } from "next/navigation";

export async function GET() {
  // Redirect to sign-in since we removed Supabase auth callback
  redirect("/sign-in");
}
