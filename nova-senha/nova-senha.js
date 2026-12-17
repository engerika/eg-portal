// Definir senha: serve ao link de recuperação ("esqueci a senha") e ao
// convite (conta criada pela EG; a pessoa escolhe a própria senha).
import { lerLinkDoEmail, validarSenha, traduzirErro } from '/comum/regras.js';
import { cliente, sessaoAtual } from '/comum/sessao.js';

const $ = id => document.getElementById(id);

// Lido antes de o cliente consumir o "#access_token=…&type=…" do endereço.
const link = lerLinkDoEmail(location.hash);

function mostrar(id) {
  $('carregando').hidden = true;
  for (const t of ['tela-senha', 'tela-link-ruim']) $(t).hidden = t !== id;
}

async function iniciar() {
  if (link.erro) {
    $('msg-link').textContent = traduzirErro({ code: link.erro, message: link.erro });
    return mostrar('tela-link-ruim');
  }
  let sessao = null;
  try { sessao = await sessaoAtual(); } catch (e) { /* trata abaixo */ }
  if (!sessao) {
    $('msg-link').textContent = 'O link expirou ou já foi usado. Na página de entrar, use "Esqueci a senha" para pedir outro.';
    return mostrar('tela-link-ruim');
  }
  // Tira o token do endereço (não fica no histórico nem em print de tela).
  history.replaceState(null, '', location.pathname);
  if (link.tipo === 'invite') $('titulo').textContent = 'Crie sua senha';
  $('quem').textContent = sessao.user.email || '';
  $('form-senha').addEventListener('submit', salvar);
  mostrar('tela-senha');
  $('senha').focus();
}

async function salvar(e) {
  e.preventDefault();
  const msg = $('msg-senha');
  const problema = validarSenha($('senha').value, $('confirma').value);
  if (problema) { msg.textContent = problema; return; }
  const botao = e.submitter || $('form-senha').querySelector('button');
  botao.disabled = true; msg.textContent = '';
  try {
    const { error } = await cliente().auth.updateUser({ password: $('senha').value });
    if (error) throw error;
    $('senha').value = ''; $('confirma').value = '';
    location.replace('/');   // a página de entrar já encontra a sessão e segue
  } catch (err) {
    msg.textContent = traduzirErro(err);
    botao.disabled = false;
  }
}

iniciar();
