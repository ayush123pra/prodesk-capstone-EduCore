"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { BookOpen, AlertCircle, CheckCircle2 } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";
import type { UserRole } from "@/types/database";

interface RegisterFormState {
  name: string;
  email: string;
  role: UserRole;
  password: string;
  confirmPassword: string;
}

export default function RegisterPage() {
  const [formData, setFormData] = useState<RegisterFormState>({
    name: "",
    email: "",
    role: "student",
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [hasActiveSession, setHasActiveSession] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { id, value } = e.target;
    setFormData((prev) => ({ ...prev, [id]: value }));
    if (error) setError(null);
  };

  const handleRoleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setFormData((prev) => ({ ...prev, role: e.target.value as UserRole }));
    if (error) setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;

    setError(null);

    const trimmedName = formData.name.trim();
    const normalizedEmail = formData.email.trim().toLowerCase();

    if (
      !trimmedName ||
      !normalizedEmail ||
      !formData.password ||
      !formData.confirmPassword
    ) {
      const msg = "All fields are required.";
      setError(msg);
      toast.warning(msg);
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(normalizedEmail)) {
      const msg = "Please enter a valid email address.";
      setError(msg);
      toast.warning(msg);
      return;
    }

    if (formData.password.length < 6) {
      const msg = "Password must be at least 6 characters long.";
      setError(msg);
      toast.warning(msg);
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      const msg = "Passwords do not match.";
      setError(msg);
      toast.warning(msg);
      return;
    }

    setIsLoading(true);

    try {
      const supabase = createClient();

      const { data, error: signUpError } = await supabase.auth.signUp({
        email: normalizedEmail,
        password: formData.password,
        options: {
          data: {
            full_name: trimmedName,
            role: formData.role,
          },
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        toast.error(signUpError.message);
        return;
      }

      if (data?.user?.identities && data.user.identities.length === 0) {
        const msg = "An account with this email address already exists.";
        setError(msg);
        toast.error(msg);
        return;
      }

      setHasActiveSession(Boolean(data?.session));
      setFormData((prev) => ({ ...prev, email: normalizedEmail }));
      setIsSuccess(true);
      toast.success("Account created successfully!");
    } catch {
      const msg = "An unexpected error occurred. Please try again.";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4 dark:bg-gray-900">
        <div className="w-full max-w-md space-y-6 rounded-xl bg-white p-5 text-center shadow-lg dark:border dark:border-gray-800 dark:bg-gray-950 sm:p-8">
          <CheckCircle2 className="mx-auto h-16 w-16 text-green-500" />
          <h1 className="text-2xl font-bold tracking-tight">
            Registration Successful!
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            Account created as{" "}
            <span className="font-semibold capitalize text-blue-600 dark:text-blue-400">
              {formData.role}
            </span>{" "}
            for{" "}
            <span className="break-all font-medium text-gray-900 dark:text-white">
              {formData.email}
            </span>
            .{" "}
            {hasActiveSession
              ? "Your session is active and ready to use."
              : "Please check your inbox to verify your email, then log in."}
          </p>
          <Link
            href={hasActiveSession ? "/dashboard" : "/login"}
            className="block w-full"
          >
            <Button variant="primary" className="mt-4 w-full">
              {hasActiveSession ? "Go to Dashboard" : "Go to Login"}
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4 dark:bg-gray-900">
      <div className="w-full max-w-md space-y-6 rounded-xl bg-white p-5 shadow-lg dark:border dark:border-gray-800 dark:bg-gray-950 sm:p-8">
        <div className="flex flex-col items-center space-y-2 text-center">
          <BookOpen className="h-10 w-10 text-blue-600" />
          <h1 className="text-2xl font-bold tracking-tight">
            Create an account
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Join EduCore to start your learning journey
          </p>
        </div>

        {error && (
          <div className="flex items-center space-x-2 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-600 dark:border-red-900 dark:bg-red-950/50 dark:text-red-400">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Input
            id="name"
            type="text"
            label="Full Name"
            placeholder="e.g. John Doe"
            value={formData.name}
            onChange={handleInputChange}
            disabled={isLoading}
            required
          />
          <Input
            id="email"
            type="email"
            label="Email Address"
            placeholder="student@gecbhojpur.ac.in"
            value={formData.email}
            onChange={handleInputChange}
            disabled={isLoading}
            required
          />

          <div className="space-y-1">
            <label
              htmlFor="role"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              Account Role
            </label>
            <select
              id="role"
              value={formData.role}
              onChange={handleRoleChange}
              disabled={isLoading}
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            >
              <option value="student">Student (Browse & Enroll)</option>
              <option value="instructor">
                Instructor (Create & Manage Courses)
              </option>
            </select>
          </div>

          <Input
            id="password"
            type="password"
            label="Password"
            placeholder="Create a password (min 6 characters)"
            value={formData.password}
            onChange={handleInputChange}
            disabled={isLoading}
            required
          />
          <Input
            id="confirmPassword"
            type="password"
            label="Confirm Password"
            placeholder="Confirm your password"
            value={formData.confirmPassword}
            onChange={handleInputChange}
            disabled={isLoading}
            required
          />

          <Button
            type="submit"
            className="w-full"
            isLoading={isLoading}
            disabled={isLoading}
          >
            {isLoading ? "Creating account..." : "Register"}
          </Button>
        </form>

        <div className="text-center text-sm">
          <span className="text-gray-500 dark:text-gray-400">
            Already have an account?{" "}
          </span>
          <Link
            href="/login"
            className="font-medium text-blue-600 hover:underline"
          >
            Log in
          </Link>
        </div>
      </div>
    </div>
  );
}
