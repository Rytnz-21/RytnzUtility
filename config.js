// Isi dari Supabase: Project Settings > API
// Pakai anon / publishable key. JANGAN pakai service_role / secret key.
const SUPABASE_URL = "https://PROJECT-ID.supabase.co";
const SUPABASE_KEY = "ANON_KEY_KAMU";
const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
