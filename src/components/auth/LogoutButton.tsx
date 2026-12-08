"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useUserStore } from "@/store/userStore";

export function LogoutButton() {
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const clearUser = useUserStore((state) => state.clearUser);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    const supabase = createClient();
    
    await supabase.auth.signOut();
    clearUser(); 
    
    router.refresh();
    router.push("/login");
  };

  return (
    <button 
      onClick={handleLogout}
      disabled={isLoggingOut}
      className="flex w-full items-center gap-3 px-3 py-2 text-red-600 hover:bg-red-50 rounded-md dark:hover:bg-red-950/30 disabled:opacity-50 transition-colors"
    >
      {isLoggingOut ? <Loader2 className="w-5 h-5 animate-spin" /> : <LogOut className="w-5 h-5" />}
      <span className="font-medium">{isLoggingOut ? "Logging out..." : "Log Out"}</span>
    </button>
  );
}