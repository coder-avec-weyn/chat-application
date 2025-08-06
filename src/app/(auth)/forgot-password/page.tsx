import { redirect } from "next/navigation";

export default function ForgotPassword() {
  // Redirect to sign-in since we removed password reset functionality
  redirect("/sign-in");
}
