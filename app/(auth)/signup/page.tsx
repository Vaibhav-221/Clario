import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = {
  title: "Create your account — Clario",
  description: "Create a Clario demo workspace.",
};

export default function SignupPage() {
  return <AuthForm mode="signup" />;
}
