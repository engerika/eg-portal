// Página de entrar do portal: login, "esqueci a senha" e escolha do front.
import { RECUPERACAO_LIGADA, CONTATO } from '/comum/config.js';
import { voltaSegura, destinoAposLogin, lerLinkDoEmail, traduzirErro } from '/comum/regras.js';
import { cliente, sessaoAtual, minhasPermissoes, sair } from '/comum/sessao.js';

const $ = id => document.getElementById(id);
const telas = ['tela-entrar', 'tela-esqueci', 'tela-escolher'];
function mostrar(id) {
  $('carregando').hidden = true;
  for (const t of telas) $(t).hidden = t !== id;
  const foco = $(id).querySelector('input, button');
  if (foco) foco.focus();
}

const volta = voltaSegura(new URLSearchParams(location.search).get('volta'), location.origin);

// 1) Link de e-mail (convite ou nova senha) que caiu na raiz: o GoTrue manda
//    para o SITE_URL quando o convite sai pelo Studio. Repassa o "#..." para
//    /nova-senha/ ANTES de criar o cliente (que consumiria o token aqui).
const link = lerLinkDoEmail(location.hash);
if (link.tipo === 'invite' || link.tipo === 'recovery' || (link.erro && location.hash)) {
  location.replace('/nova-senha/' + location.hash);
} else {
  iniciar();
}

async function iniciar() {
  for (const id of ['link-contato', 'link-contato-2']) $(id).href = CONTATO;
  $('esqueci-ligado').hidden = !RECUPERACAO_LIGADA;
  $('esqueci-desligado').hidden = RECUPERACAO_LIGADA;

  $('form-entrar').addEventListener('submit', entrar);
  $('form-esqueci').addEventListener('submit', esqueci);
  $('link-esqueci').addEventListener('click', e => {
    e.preventDefault();
    $('email-esqueci').value = $('email').value;
    $('msg-esqueci').textContent = '';
    mostrar('tela-esqueci');
  });
  $('link-voltar').addEventListener('click', e => { e.preventDefault(); mostrar('tela-entrar'); });
  $('sair').addEventListener('click', () => sair(false));
  $('sair-todos').addEventListener('click', () => sair(true));

  try {
    const s = await sessaoAtual();
    if (s) return depoisDeEntrar(s.user);
  } catch (e) { /* sessão velha ou ilegível: pede login de novo */ }
  mostrar('tela-entrar');
}

async function entrar(e) {
  e.preventDefault();
  const msg = $('msg-entrar');
  const email = $('email').value.trim();
  const senha = $('senha').value;
  if (!email || !senha) { msg.textContent = 'Preencha e-mail e senha.'; return; }
  const botao = e.submitter || $('form-entrar').querySelector('button');
  botao.disabled = true; msg.textContent = '';
  try {
    const { data, error } = await cliente().auth.signInWithPassword({ email, password: senha });
    if (error) throw error;
    $('senha').value = '';
    await depoisDeEntrar(data.user);
  } catch (err) {
    msg.textContent = traduzirErro(err);
  } finally {
    botao.disabled = false;
  }
}

async function esqueci(e) {
  e.preventDefault();
  const msg = $('msg-esqueci');
  const email = $('email-esqueci').value.trim();
  if (!email) { msg.textContent = 'Informe o e-mail.'; return; }
  const botao = e.submitter || $('form-esqueci').querySelector('button');
  botao.disabled = true; msg.textContent = '';
  try {
    const { error } = await cliente().auth.resetPasswordForEmail(email, {
      redirectTo: location.origin + '/nova-senha/',
    });
    // Excesso de pedidos é o único erro mostrado; os demais viram a mesma
    // frase, para a tela não revelar quem tem conta.
    if (error && (error.status === 429 || String(error.code || '').startsWith('over_'))) throw error;
    msg.textContent = 'Se este e-mail tiver conta, o link chega em alguns minutos. Confira também o spam.';
  } catch (err) {
    msg.textContent = traduzirErro(err);
  } finally {
    botao.disabled = false;
  }
}

async function depoisDeEntrar(usuario) {
  $('quem').textContent = usuario.email || '';
  let permissoes = [];
  try {
    permissoes = await minhasPermissoes();
  } catch (err) {
    mostrar('tela-escolher');
    $('msg-escolher').textContent = 'Não consegui ler seus acessos. ' + traduzirErro(err);
    return;
  }
  const destino = destinoAposLogin(permissoes, volta);
  if (destino.ir) { location.replace(destino.ir); return; }

  const lista = $('fronts');
  lista.replaceChildren();
  $('sem-acesso').hidden = !destino.semAcesso;
  for (const f of destino.escolher || []) {
    const li = document.createElement('li');
    if (f.no_ar) {
      const a = document.createElement('a');
      a.href = f.caminho; a.className = 'front';
      a.textContent = f.nome;
      li.append(a);
    } else {
      const s = document.createElement('span');
      s.className = 'front em-breve';
      s.textContent = f.nome;
      const b = document.createElement('small'); b.textContent = 'em breve';
      s.append(b); li.append(s);
    }
    lista.append(li);
  }
  mostrar('tela-escolher');
}
