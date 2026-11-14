"use client";

import { useUserStore } from "@/store/userStore";
import { PlayCircle, CheckCircle2, BookOpen } from "lucide-react";

export default function DashboardPage() {
  // Fetch securely validated user state from Zustand
  const user = useUserStore((state) => state.user);

  // Prevent hydration errors before state loads
  if (!user) return null;

  // Extract full name safely from Supabase user metadata
  const fullName = user.user_metadata?.full_name || "Student";

  return (
    <div className="space-y-6">
      {/* Dynamic Welcome Header */}
      <div className="flex flex-col justify-center">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Welcome back, {fullName}!
        </h1>
        <div className="mt-1 flex items-center gap-3 text-sm text-gray-500 dark:text-gray-400">
          <span>{user.email}</span>
          <span className="w-1 h-1 rounded-full bg-gray-300 dark:bg-gray-600"></span>
          <span className="font-mono text-xs">UID: {user.id}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Progress Card */}
        <div className="p-6 bg-white border rounded-xl shadow-sm dark:bg-gray-950 dark:border-gray-800 md:col-span-2">
          <h2 className="text-lg font-semibold mb-4">Continue Learning</h2>
          <div className="flex items-center gap-4 p-4 border rounded-lg dark:border-gray-800">
            <div className="w-24 h-16 bg-blue-100 rounded-md flex items-center justify-center">
              <PlayCircle className="w-8 h-8 text-blue-600" />
            </div>
            <div className="flex-1">
              <h3 className="font-medium">Advanced React Patterns</h3>
              <p className="text-sm text-gray-500 mb-2">Lesson 4: Custom Hooks</p>
              <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden dark:bg-gray-800">
                <div className="h-full bg-blue-600 w-[65%]"></div>
              </div>
            </div>
            <span className="text-sm font-medium text-blue-600">65%</span>
          </div>
        </div>

        {/* Stats Card */}
        <div className="p-6 bg-white border rounded-xl shadow-sm dark:bg-gray-950 dark:border-gray-800">
          <h2 className="text-lg font-semibold mb-4">Your Stats</h2>
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-green-500" />
              <div>
                <p className="text-2xl font-bold">12</p>
                <p className="text-sm text-gray-500">Completed Lessons</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <BookOpen className="w-5 h-5 text-blue-500" />
              <div>
                <p className="text-2xl font-bold">3</p>
                <p className="text-sm text-gray-500">Active Courses</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}