// =====================================================================
//  KONFIGURASI APLIKASI
//  IS_PREVIEW = true  -> mode uji coba: data contoh di browser, tanpa Supabase
//  IS_PREVIEW = false -> mode produksi: 100% terhubung ke Supabase
// =====================================================================
const IS_PREVIEW = false; // Ubah menjadi false SAAT DEPLOY
const SUPABASE_URL = "https://rfejxfbdcwxiiddwrmjj.supabase.co";          // contoh: https://abcd1234.supabase.co
const SUPABASE_ANON_KEY = "sb_publishable_1UbXM9cb-7jBgbKTmH_mWA_bY2LrD6u";          // Project Settings > API > anon public key
