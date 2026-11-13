import { type NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

// Yahan function ka naam 'middleware' se badalkar 'proxy' kar diya gaya hai
export async function proxy(request: NextRequest) {
  return await updateSession(request)
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}