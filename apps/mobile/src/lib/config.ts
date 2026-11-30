/**
 * Runtime configuration (public values only — never put secrets in EXPO_PUBLIC_* vars).
 * When Supabase is not configured the app runs in a clearly-labelled DEMO mode:
 * marine data stay REAL (Open-Meteo), community/accounts are simulated locally.
 */
export const config = {
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
  supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '',
  /** Optional commercial Open-Meteo key for direct client calls (prefer server-side key in edge functions). */
  easProjectId: process.env.EXPO_PUBLIC_EAS_PROJECT_ID ?? '',
};

export const isBackendConfigured = () => Boolean(config.supabaseUrl && config.supabaseAnonKey);
