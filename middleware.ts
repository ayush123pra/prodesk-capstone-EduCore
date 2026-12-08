import { type NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

// Function ka naam wapas 'middleware' kar diya gaya hai Next.js rules ke hisaab se
export async function middleware(request: NextRequest) {
  return await updateSession(request)
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}