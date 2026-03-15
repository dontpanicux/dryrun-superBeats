const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

const supabaseUrl =
  url ?? (import.meta.env.DEV ? "https://dfvdizjesqqalytgfxjn.supabase.co" : "");
const publicAnonKey =
  key ??
  (import.meta.env.DEV
    ? "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRmdmRpemplc3FxYWx5dGdmeGpuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI0NzY5NjcsImV4cCI6MjA4ODA1Mjk2N30.y6kpPTjD2FUfB3wvkZYlPsrhCWW8HBBk4N_ZyVGid3s"
    : "");

if (!supabaseUrl || !publicAnonKey) {
  throw new Error(
    "Missing Supabase config. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment. " +
      "See .env.example for reference."
  );
}

export { supabaseUrl, publicAnonKey };
