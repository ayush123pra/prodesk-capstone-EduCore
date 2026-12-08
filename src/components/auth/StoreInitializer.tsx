'use client'

import { useState } from 'react'
import { useUserStore } from '@/store/userStore'
import type { User } from '@supabase/supabase-js'

export default function StoreInitializer({ user }: { user: User | null }) {
  useState(() => {
    useUserStore.setState({ user })
    return true
  })
  
  return null
}