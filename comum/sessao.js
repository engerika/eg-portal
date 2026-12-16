// Sessão compartilhada por todos os fronts do portal.
// Todos ficam em portal.egenharia.com.br/<front>/ (mesma origem), então a
// sessão guardada aqui vale para todos: entrou uma vez, entrou em todos.
//
// Uso num front (depois de <script src="/comum/supabase-2.120.1.js">):
//   import { exigirLogin, cliente, sair } from '/comum/sessao.js';
//   const usuario = await exigirLogin();      // sem sessão → vai para o login
//   const { data } = await cliente().from('diario').select('*');   // RLS decide
//   botaoSair.onclick = () => sair();
import { SUPABASE_URL, SUPABASE_ANON } from './config.js';

let _cliente = null;

export function cliente() {
  if (!_cliente) {
    if (!window.supabase) throw new Error('supabase-js não carregou (/comum/supabase-2.120.1.js)');
    _cliente = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON, {
      auth: {
        persistSession: true,       // continua logado ao fechar a aba
        autoRefreshToken: true,     // token de 1 h, renovado sozinho
        detectSessionInUrl: true,   // links de convite e de nova senha
        // implicit: o link do e-mail funciona em outro aparelho (o pkce
        // exige abrir no mesmo navegador que pediu).
        flowType: 'implicit',
        storageKey: 'eg-portal-sessao',
      },
    });
  }
  return _cliente;
}

export async function sessaoAtual() {
  const { data, error } = await cliente().auth.getSession();
  if (error) throw error;
  return data.session;
}

// Sem sessão, manda para o login com ?volta= e não devolve nunca.
export async function exigirLogin() {
  const s = await sessaoAtual();
  if (s) return s.user;
  const volta = location.pathname + location.search;
  location.replace('/?volta=' + encodeURIComponent(volta));
  return new Promise(() => {});
}

export async function minhasPermissoes() {
  const { data, error } = await cliente().rpc('minhas_permissoes');
  if (error) throw error;
  return data || [];
}

// global = sair de todos os aparelhos (invalida a renovação em todos).
export async function sair(global = false) {
  try { await cliente().auth.signOut({ scope: global ? 'global' : 'local' }); }
  finally { location.replace('/'); }
}
