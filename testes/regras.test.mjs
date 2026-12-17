// node --test testes/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  voltaSegura, frontsLiberados, destinoAposLogin, lerLinkDoEmail,
  validarSenha, traduzirErro, FRONTS,
} from '../comum/regras.js';

const O = 'https://portal.egenharia.com.br';
const NO_AR = [
  { segmento: 'diario', nome: 'Diário', caminho: '/diario/', no_ar: true },
  { segmento: 'financeiro', nome: 'Financeiro', caminho: '/financeiro/', no_ar: true },
];
const perm = (...segs) => segs.map(s => ({ acao: 'ler', segmento: s }));

test('volta: aceita caminho do próprio portal', () => {
  assert.equal(voltaSegura('/diario/', O), '/diario/');
  assert.equal(voltaSegura('/diario/?data=2026-12-16#x', O), '/diario/?data=2026-12-16#x');
});

test('volta: recusa outro site e truques de endereço', () => {
  for (const v of ['https://mal.com/', '//mal.com/x', '/\\mal.com', 'javascript:alert(1)',
                   'diario/', '', null, undefined, 42, '/', '/nova-senha/', '/nova-senha/?a=1'])
    assert.equal(voltaSegura(v, O), null, String(v));
});

test('fronts: segmento libera só o seu; admin libera todos', () => {
  assert.deepEqual(frontsLiberados(perm('diario'), NO_AR).map(f => f.segmento), ['diario']);
  assert.deepEqual(frontsLiberados([{ acao: 'admin', segmento: 'administracao' }], NO_AR).length, 2);
  assert.deepEqual(frontsLiberados([], NO_AR), []);
  assert.deepEqual(frontsLiberados(null, NO_AR), []);
  // financeiro tem várias ações: conta uma vez só
  assert.equal(frontsLiberados(perm('financeiro', 'financeiro'), NO_AR).length, 1);
});

test('destino: sem perfil → sem acesso', () => {
  assert.deepEqual(destinoAposLogin([], null, NO_AR), { semAcesso: true });
});

test('destino: um front só → vai direto', () => {
  assert.deepEqual(destinoAposLogin(perm('diario'), null, NO_AR), { ir: '/diario/' });
});

test('destino: dois fronts → escolher; com volta liberada → volta', () => {
  assert.equal(destinoAposLogin(perm('diario', 'financeiro'), null, NO_AR).escolher.length, 2);
  assert.deepEqual(destinoAposLogin(perm('diario', 'financeiro'), '/financeiro/x', NO_AR),
                   { ir: '/financeiro/x' });
});

test('destino: volta para front não liberado é ignorada', () => {
  assert.deepEqual(destinoAposLogin(perm('diario'), '/financeiro/', NO_AR), { ir: '/diario/' });
});

test('destino: front ainda fora do ar aparece para escolher, não redireciona', () => {
  const d = destinoAposLogin(perm('diario'), '/diario/', FRONTS);
  assert.ok(d.escolher, 'deve mostrar cartões');
  assert.equal(d.escolher[0].no_ar, false);
});

test('link do e-mail', () => {
  assert.deepEqual(lerLinkDoEmail('#access_token=a&type=recovery'), { tipo: 'recovery', erro: null });
  assert.deepEqual(lerLinkDoEmail('#access_token=a&type=invite'), { tipo: 'invite', erro: null });
  assert.deepEqual(lerLinkDoEmail('#error=access_denied&error_code=otp_expired'), { tipo: null, erro: 'otp_expired' });
  assert.deepEqual(lerLinkDoEmail('#type=outra'), { tipo: null, erro: null });
  assert.deepEqual(lerLinkDoEmail(''), { tipo: null, erro: null });
});

test('senha', () => {
  assert.match(validarSenha('curta', 'curta'), /10 caracteres/);
  assert.match(validarSenha('umasenhalonga', 'outrasenhalonga'), /não são iguais/);
  assert.equal(validarSenha('umasenhalonga', 'umasenhalonga'), null);
});

test('erros em português, sem dizer se o e-mail existe', () => {
  assert.equal(traduzirErro({ code: 'invalid_credentials', message: 'Invalid login credentials' }),
               'E-mail ou senha não conferem.');
  assert.match(traduzirErro({ status: 429, message: 'x' }), /Muitas tentativas/);
  assert.match(traduzirErro({ code: 'over_email_send_rate_limit' }), /Muitas tentativas/);
  assert.match(traduzirErro(new TypeError('Failed to fetch')), /Sem conexão/);
  assert.match(traduzirErro({ code: 'otp_expired' }), /expirou/);
  assert.equal(traduzirErro(null), '');
});
