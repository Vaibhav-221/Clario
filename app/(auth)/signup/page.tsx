import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = {
  title: "Create your account — Clario",
  description: "Create your Clario developer account.",
};

export default function SignupPage() {
  return <AuthForm mode="signup" />;
}
