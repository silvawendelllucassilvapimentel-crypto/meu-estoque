
// =============================================
// CONFIGURAÇÃO DO SUPABASE
// =============================================

const SUPABASE_URL = "https://iaqgydytrawutepnaxvz.supabase.co";

const SUPABASE_KEY = "sb_publishable_-wgAXvUNbnl9on0_LV28Vg__U6ARCxO";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

console.log("Supabase conectado!");
