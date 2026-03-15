import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { supabaseUrl, publicAnonKey } from '/utils/supabase/info';

// Singleton Supabase client
let supabaseClient: any = null;

export function getSupabaseClient() {
  if (!supabaseClient) {
    supabaseClient = createClient(supabaseUrl, publicAnonKey);
  }
  return supabaseClient;
}
