# EduCore - Enterprise Learning Management System

EduCore is a modern, secure Learning Management System (LMS) built for the Prodesk IT engineering residency capstone. Sprint 14 focuses on a production-ready Authentication and Security Foundation, utilizing server-side session validation and strict route protection.

## Technology Stack
* **Framework:** Next.js 16.4 (App Router, Turbopack)
* **Authentication & Database:** Supabase (PostgreSQL, Auth, RLS)
* **Styling:** Tailwind CSS v4, Lucide React Icons
* **Client State Management:** Zustand
* **Language:** TypeScript

## Features (Sprint 14 MVP)
* Secure email/password registration and login.
* Database triggers for automatic user profile creation upon signup.
* Edge Middleware (`proxy.ts`) for strict route protection.
* Server-side session verification preventing hydration errors.
* Global client-side state hydration via Zustand.
* Dynamic dashboard displaying authenticated user data (Name, Email, UID).
* Secure logout with complete session and cookie destruction.

## Folder Structure
```text
educore/
├── src/
│   ├── app/
│   │   ├── (auth)/          # Public routes: /login, /register
│   │   ├── (dashboard)/     # Protected route: /dashboard
│   │   ├── globals.css      # Tailwind config & global styles
│   │   └── layout.tsx       # Root layout
│   ├── components/
│   │   ├── auth/            # StoreInitializer, LogoutButton
│   │   └── ui/              # Reusable Button, Input components
│   ├── lib/
│   │   └── supabase/        # Supabase client, server, and middleware utilities
│   ├── store/
│   │   └── userStore.ts     # Zustand global state for authenticated users
│   └── proxy.ts             # Next.js Edge Middleware for route protection
├── .env.example             # Environment variable template
└── postcss.config.mjs       # Tailwind PostCSS configurations
Update for Vercel Keys
