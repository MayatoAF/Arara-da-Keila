import { createLocalStore } from './local.js';
import { createSupabaseStore } from './supabase.js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Com as variáveis do Supabase: loja ao vivo. Sem elas: demonstração local.
export const store = url && anonKey ? createSupabaseStore(url, anonKey) : createLocalStore();
export const IS_DEMO = store.mode === 'demo';
