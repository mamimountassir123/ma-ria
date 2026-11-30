import { isBackendConfigured } from '../config';
import { DemoBackend } from './demo';
import { SupabaseBackend } from './supabase';
import type { Backend } from './types';

let instance: Backend | null = null;
export function getBackend(): Backend {
  if (!instance) instance = isBackendConfigured() ? new SupabaseBackend() : new DemoBackend();
  return instance;
}
export * from './types';
