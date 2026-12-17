// Regras do login sem navegador nem banco: testadas em testes/regras.test.mjs.
// Quem decide o que a pessoa vê é a RLS do banco; aqui só se escolhe para
// onde mandar e qual cartão mostrar.

// Um front por função (DECISOES.md, 27/11). `segmento` = segmento da DDL 004
// que libera o front. `no_ar: false` mostra o cartão como "em breve".
export const FRONTS = [
  { segmento: 'diario',     nome: 'Diário de obra', caminho: '/diario/',     no_ar: false },
  { segmento: 'financeiro', nome: 'Financeiro',     caminho: '/financeiro/', no_ar: false },
];

export const SENHA_MINIMA = 10;  // igual a GOTRUE_PASSWORD_MIN_LENGTH no servidor

// `?volta=` só aceita caminho deste mesmo portal. Sem isso, um link
// portal.egenharia.com.br/?volta=https://site-falso levaria a pessoa, já
// logada e confiante, para outro site. Devolve o caminho ou null.
export function voltaSegura(valor, origem) {
  if (typeof valor !== 'string' || !valor.startsWith('/')) return null;
  if (valor.startsWith('//') || valor.startsWith('/\\')) return null;
  let url;
  try { url = new URL(valor, origem); } catch { return null; }
  if (url.origin !== new URL(origem).origin) return null;
  // Voltar para o próprio login ou para a troca de senha não leva a nada.
  if (url.pathname === '/' || url.pathname.startsWith('/nova-senha')) return null;
  return url.pathname + url.search + url.hash;
}

// Fronts liberados a partir do resultado de minhas_permissoes()
// (linhas com `acao` e `segmento`). Quem tem `admin` em algum escopo vê todos.
export function frontsLiberados(permissoes, fronts = FRONTS) {
  const linhas = Array.isArray(permissoes) ? permissoes : [];
  if (linhas.some(p => p && p.acao === 'admin')) return fronts.slice();
  const segmentos = new Set(linhas.map(p => p && p.segmento));
  return fronts.filter(f => segmentos.has(f.segmento));
}

// Para onde ir depois de entrar:
//   { ir: '/caminho' }   — volta pedida (se a pessoa tem o front) ou o único front
//   { escolher: [...] }  — mostrar os cartões
//   { semAcesso: true }  — conta sem perfil nenhum (toda conta nasce assim)
export function destinoAposLogin(permissoes, volta, fronts = FRONTS) {
  const liberados = frontsLiberados(permissoes, fronts);
  if (liberados.length === 0) return { semAcesso: true };
  if (volta) {
    const alvo = liberados.find(f => f.no_ar && volta.startsWith(f.caminho));
    if (alvo) return { ir: volta };
  }
  if (liberados.length === 1 && liberados[0].no_ar) return { ir: liberados[0].caminho };
  return { escolher: liberados };
}

// Lê o tipo do link que chegou por e-mail, ANTES de o supabase-js consumir
// o "#..." do endereço. Devolve { tipo, erro } (cada um pode ser null).
export function lerLinkDoEmail(hash) {
  const p = new URLSearchParams(String(hash || '').replace(/^#/, ''));
  const tipo = p.get('type');
  const erro = p.get('error_code') || p.get('error');
  return {
    tipo: ['recovery', 'invite', 'signup', 'magiclink'].includes(tipo) ? tipo : null,
    erro: erro || null,
  };
}

export function validarSenha(senha, confirmacao) {
  if (typeof senha !== 'string' || senha.length < SENHA_MINIMA)
    return `A senha precisa de pelo menos ${SENHA_MINIMA} caracteres.`;
  if (senha !== confirmacao) return 'As duas senhas não são iguais.';
  return null;
}

// Erro do Supabase Auth → frase em português. Nunca diz se o e-mail existe.
export function traduzirErro(erro) {
  if (!erro) return '';
  const codigo = String(erro.code || '');
  const msg = String(erro.message || erro);
  if (codigo === 'invalid_credentials' || /invalid login credentials/i.test(msg))
    return 'E-mail ou senha não conferem.';
  if (codigo === 'email_not_confirmed') return 'Este e-mail ainda não foi confirmado.';
  if (codigo === 'same_password') return 'A senha nova tem de ser diferente da atual.';
  if (codigo === 'weak_password') return `Senha fraca: use pelo menos ${SENHA_MINIMA} caracteres.`;
  if (codigo.startsWith('over_') || erro.status === 429 || /rate limit/i.test(msg))
    return 'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.';
  if (codigo === 'otp_expired') return 'O link expirou ou já foi usado. Peça outro.';
  if (/failed to fetch|networkerror|load failed/i.test(msg))
    return 'Sem conexão com o servidor. Confira a internet e tente de novo.';
  return 'Não deu certo: ' + msg;
}
