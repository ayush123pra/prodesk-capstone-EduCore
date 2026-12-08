import Link from "next/link";
import { BookOpen, Users, Video, Award } from "lucide-react";
import { Button } from "@/components/ui/Button";

export default function LandingPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <header className="flex items-center justify-between px-8 py-4 border-b dark:border-gray-800">
        <div className="flex items-center gap-2 text-blue-600">
          <BookOpen className="w-6 h-6" />
          <span className="text-xl font-bold text-gray-900 dark:text-white">EduCore</span>
        </div>
        <nav className="flex items-center gap-4">
          <Link href="/login">
            <Button variant="ghost">Log In</Button>
          </Link>
          <Link href="/register">
            <Button variant="primary">Get Started</Button>
          </Link>
        </nav>
      </header>

      <main className="flex-1">
        <section className="px-8 py-24 text-center bg-gray-50 dark:bg-gray-900/50">
          <h1 className="max-w-4xl mx-auto text-5xl font-extrabold tracking-tight text-gray-900 dark:text-white">
            Enterprise Learning Management, <span className="text-blue-600">Simplified.</span>
          </h1>
          <p className="max-w-2xl mx-auto mt-6 text-xl text-gray-600 dark:text-gray-300">
            Empower your students and instructors with a unified, scalable platform designed for seamless online education and progress tracking.
          </p>
          <div className="flex justify-center gap-4 mt-10">
            <Link href="/register">
              <Button variant="primary" className="px-8 py-3 text-lg">Start Learning</Button>
            </Link>
            <Link href="/dashboard">
              <Button variant="outline" className="px-8 py-3 text-lg">View Dashboard</Button>
            </Link>
          </div>
        </section>

        <section className="px-8 py-20 max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="p-6 border rounded-xl dark:border-gray-800">
            <Video className="w-10 h-10 text-blue-600 mb-4" />
            <h3 className="text-xl font-bold mb-2">HD Video Lessons</h3>
            <p className="text-gray-600 dark:text-gray-400">High-quality, uninterrupted streaming with modular lesson structures.</p>
          </div>
          <div className="p-6 border rounded-xl dark:border-gray-800">
            <Users className="w-10 h-10 text-blue-600 mb-4" />
            <h3 className="text-xl font-bold mb-2">Role-Based Access</h3>
            <p className="text-gray-600 dark:text-gray-400">Distinct, specialized dashboards for both students and instructors.</p>
          </div>
          <div className="p-6 border rounded-xl dark:border-gray-800">
            <Award className="w-10 h-10 text-blue-600 mb-4" />
            <h3 className="text-xl font-bold mb-2">Progress Tracking</h3>
            <p className="text-gray-600 dark:text-gray-400">Real-time completion metrics and course milestone achievements.</p>
          </div>
        </section>
      </main>
    </div>
  );
}