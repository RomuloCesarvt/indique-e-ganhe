"use client";

import { useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { LogOut } from "lucide-react";
import { auth } from "@/lib/firebase/config";
import { Button } from "./ui/Button";

/** Encerra a sessão: apaga o cookie do servidor e o estado do Firebase. */
export function LogoutButton({ className }: { className?: string }) {
  const router = useRouter();

  const handleLogout = async () => {
    await fetch("/api/auth/session", { method: "DELETE" });
    try {
      await signOut(auth);
    } catch {
      // Firebase pode não estar configurado em desenvolvimento.
    }
    router.push("/login");
    router.refresh();
  };

  return (
    <Button variant="secondary" className={className} onClick={handleLogout}>
      <LogOut className="h-4 w-4" strokeWidth={1.75} />
      Sair
    </Button>
  );
}
