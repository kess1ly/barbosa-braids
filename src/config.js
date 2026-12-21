/* =====================================================
   CONFIGURAÇÃO — o que você troca
   ===================================================== */

// WhatsApp da Barbosa Braids: só dígitos, com 55 + DDD + número.
// Fica no arquivo .env (que NÃO vai para o GitHub): VITE_WHATSAPP=5538999999999
// Na Vercel: Settings > Environment Variables, com o mesmo nome.
export const WHATSAPP = import.meta.env.VITE_WHATSAPP || "";
export const MENSAGEM = "Oi! Vim pelo site da Barbosa Braids e quero agendar um horário.";

// Opcionais. Vazio = não aparece no site.
export const INSTAGRAM = "";   // ex.: "@barbosabraids"
export const LOCAL = "";       // ex.: "Montes Claros, MG"
export const HERO_FOTO = "";   // ex.: "/fotos/hero.jpg". Vazio = usa a foto do primeiro trabalho

// Supabase (a chave "publishable" é pública, pode ficar aqui).
// NUNCA coloque a chave "secret" ou "service_role" neste projeto.
export const SUPABASE_URL = "https://oveczzlsbnxwjhgqjrsg.supabase.co";
export const SUPABASE_KEY = "sb_publishable_JqghrDjH8pP_NVhH9jtMmw_DqymMCMr";