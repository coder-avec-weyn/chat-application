import { redirect } from "next/navigation";

export default function ResetPassword() {
  // Redirect to dashboard since we removed password reset functionality
  redirect("/dashboard");
}
