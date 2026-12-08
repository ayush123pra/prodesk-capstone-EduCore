import Link from "next/link";
import { redirect } from "next/navigation";
import { BookOpen, LayoutDashboard, Library, Settings } from "lucide-react";
import { LogoutButton } from "@/components/auth/LogoutButton";
import StoreInitializer from "@/components/auth/StoreInitializer";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  // UI ke liye variables alag se nikal liye hain
  const fullName = user.user_metadata?.full_name || "Student User";
  const email = user.email || "";
  const initials = fullName.substring(0, 2).toUpperCase();

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
      {/* Yahan hum custom object ki jagah original Supabase user bhej rahe hain */}
      <StoreInitializer user={user} />
      
      <aside className="w-64 border-r bg-white dark:bg-gray-950 dark:border-gray-800 flex flex-col">
        <div className="p-6 flex items-center gap-2 text-blue-600 border-b dark:border-gray-800">
          <BookOpen className="w-6 h-6" />
          <span className="text-xl font-bold text-gray-900 dark:text-white">EduCore</span>
        </div>
        
        <nav className="flex-1 p-4 space-y-2">
          <Link href="/dashboard" className="flex items-center gap-3 px-3 py-2 text-blue-600 bg-blue-50 rounded-md dark:bg-blue-900/20">
            <LayoutDashboard className="w-5 h-5" />
            <span className="font-medium">Overview</span>
          </Link>
          <Link href="#" className="flex items-center gap-3 px-3 py-2 text-gray-600 hover:bg-gray-100 rounded-md dark:text-gray-300 dark:hover:bg-gray-800">
            <Library className="w-5 h-5" />
            <span className="font-medium">My Courses</span>
          </Link>
          <Link href="#" className="flex items-center gap-3 px-3 py-2 text-gray-600 hover:bg-gray-100 rounded-md dark:text-gray-300 dark:hover:bg-gray-800">
            <Settings className="w-5 h-5" />
            <span className="font-medium">Settings</span>
          </Link>
        </nav>

        <div className="p-4 border-t dark:border-gray-800">
          <LogoutButton />
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto">
        <header className="h-16 border-b bg-white dark:bg-gray-950 dark:border-gray-800 flex items-center justify-end px-8">
          <div className="flex items-center gap-3">
            <div className="text-sm text-right">
              <p className="font-medium text-gray-900 dark:text-white">{fullName}</p>
              <p className="text-xs text-gray-500">{email}</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
              {initials}
            </div>
          </div>
        </header>
        <div className="p-8">
          {children}
        </div>
      </main>
    </div>
  );
}