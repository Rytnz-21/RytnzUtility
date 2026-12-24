// Isi dari Supabase: Project Settings > API
// Pakai anon / publishable key. JANGAN pakai service_role / secret key.
const SUPABASE_URL = "https://kskluhjwmdxntstutddr.supabase.co";
const SUPABASE_KEY = "sb_publishable_ar7o7qcCW0xSgeJ1EyuFIQ_P06UHA6V";
window.db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    // Lewati kunci browser yang bikin initialize() macet
    lock: async (name, acquireTimeout, fn) => await fn()
  }
});
