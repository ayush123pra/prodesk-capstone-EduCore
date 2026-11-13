"use client";

import { useState } from "react";
import Link from "next/link";
import { BookOpen, AlertCircle, CheckCircle2 } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.id]: e.target.value });
    // Clear errors when the user starts typing again
    if (error) setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // 1. Client-Side Validation
    if (!formData.name || !formData.email || !formData.password || !formData.confirmPassword) {
      setError("All fields are required.");
      return;
    }
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (formData.password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsLoading(true);

    try {
      // 2. Initialize Supabase Browser Client
      const supabase = createClient();
      
      // 3. Register user with Supabase Auth
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
        options: {
          data: {
            full_name: formData.name, // Saving extra metadata
          },
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        return;
      }

      // Supabase returns an empty identities array if the email is already registered 
      // (when email confirmations are enabled) to prevent email enumeration attacks.
      if (data?.user?.identities && data.user.identities.length === 0) {
        setError("An account with this email address already exists.");
        return;
      }

      // 4. Show success UI
      setIsSuccess(true);
    } catch {
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  // Success Screen
  if (isSuccess) {
    return (
      <div className="flex items-center justify-center min-h-screen p-4 bg-gray-50 dark:bg-gray-900">
        <div className="w-full max-w-md p-8 space-y-6 text-center bg-white rounded-xl shadow-lg dark:bg-gray-950 dark:border dark:border-gray-800">
          <CheckCircle2 className="w-16 h-16 mx-auto text-green-500" />
          <h1 className="text-2xl font-bold tracking-tight">Registration Successful!</h1>
          <p className="text-gray-500 dark:text-gray-400">
            We have sent a verification link to <span className="font-medium text-gray-900 dark:text-white">{formData.email}</span>. 
            Please check your inbox to activate your account.
          </p>
          <Link href="/login" className="block w-full">
            <Button variant="primary" className="w-full mt-4">Go to Login</Button>
          </Link>
        </div>
      </div>
    );
  }

  // Registration Form Screen
  return (
    <div className="flex items-center justify-center min-h-screen p-4 bg-gray-50 dark:bg-gray-900">
      <div className="w-full max-w-md p-8 space-y-6 bg-white rounded-xl shadow-lg dark:bg-gray-950 dark:border dark:border-gray-800">
        <div className="flex flex-col items-center space-y-2">
          <BookOpen className="w-10 h-10 text-blue-600" />
          <h1 className="text-2xl font-bold tracking-tight">Create an account</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Join EduCore to start your learning journey</p>
        </div>

        {error && (
          <div className="flex items-center p-3 space-x-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-md dark:bg-red-950/50 dark:border-red-900 dark:text-red-400">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input 
            id="name" 
            type="text" 
            label="Full Name" 
            placeholder="e.g. John Doe"
            value={formData.name}
            onChange={handleChange}
            disabled={isLoading}
            required 
          />
          <Input 
            id="email" 
            type="email" 
            label="Email Address" 
            placeholder="student@gecbhojpur.ac.in" 
            value={formData.email}
            onChange={handleChange}
            disabled={isLoading}
            required 
          />
          <Input 
            id="password" 
            type="password" 
            label="Password" 
            placeholder="Create a password (min 6 characters)" 
            value={formData.password}
            onChange={handleChange}
            disabled={isLoading}
            required 
          />
          <Input 
            id="confirmPassword" 
            type="password" 
            label="Confirm Password" 
            placeholder="Confirm your password" 
            value={formData.confirmPassword}
            onChange={handleChange}
            disabled={isLoading}
            required 
          />

          <Button type="submit" className="w-full" isLoading={isLoading}>
            {isLoading ? "Creating account..." : "Register"}
          </Button>
        </form>

        <div className="text-center text-sm">
          <span className="text-gray-500 dark:text-gray-400">Already have an account? </span>
          <Link href="/login" className="font-medium text-blue-600 hover:underline">
            Log in
          </Link>
        </div>
      </div>
    </div>
  );
}