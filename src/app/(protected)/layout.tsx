// app/(protected)/layout.tsx
"use client";
import { AuthGate } from "@/components/auth/auth-gate";

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate requireAuth>
      {children}
    </AuthGate>
  );
}
