import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = {
  title: "Sign in — Clario",
  description: "Sign in to your Clario developer workspace.",
};

export default function LoginPage() {
  return <AuthForm mode="login" />;
}
