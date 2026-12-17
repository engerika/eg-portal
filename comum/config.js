// Endereço do Supabase e chave pública (anon). Os dois são públicos de
// propósito: o que cada pessoa vê é decidido pela RLS do banco, não por
// esconder a chave. Segredo (service_role, senha de banco) NUNCA entra aqui.
export const SUPABASE_URL = 'https://api.egenharia.com.br';
export const SUPABASE_ANON =
  'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJpc3MiOiJzdXBhYmFzZSIsImlhdCI6MTc4OTUxMTc2MCwiZXhwIjo0OTQ1MTg1MzYwLCJyb2xlIjoiYW5vbiJ9.taqaT3HhgIJyua_aSNAubA9aTI9Stc0_E67YZA9jNQQ';

// "Esqueci a senha" só funciona com o SMTP configurado no Supabase.
// Enquanto for false, o link mostra "fale com a EG" em vez de prometer um
// e-mail que não sai. Ligado em 2026-12-17, depois do teste do SMTP.
export const RECUPERACAO_LIGADA = true;

// Quem procurar quando a conta não tem acesso ou a senha não volta.
export const CONTATO = 'https://egenharia.com.br/#contato';
