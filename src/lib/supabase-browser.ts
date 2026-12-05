import { createClient } from '@supabase/supabase-js'
import { projectId, publicAnonKey } from '../../utils/supabase/info'

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || `https://${projectId}.supabase.co`,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || publicAnonKey,
)
