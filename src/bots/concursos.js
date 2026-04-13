// bots/concursos.js — Fluxo focado em conversão Paracatu 2026
'use strict';

const zapi = require('../zapi');
const pix  = require('../pix');
const cat  = require('../catalog');
const rmk  = require('../rmk');
const sess = require('../sessions');

const ID   = 'concursos';
const fmt  = cat.fmt;
const wait = (ms) => new Promise(r => setTimeout(r, ms));

function hora() {
  return new Date().toLocaleTimeString('pt-BR',
    { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' });
}

// ─────────────────────────────────────────────────────────────────────
// MENSAGEM DE BOAS-VINDAS
// Curta, direta — a pessoa já sabe o que quer
// ─────────────────────────────────────────────────────────────────────
function welcome() {
  return `Olá! 👋 Aqui é o *JARVIS* da *Smart Cursos Unaí*! 😊

Estou aqui pra te ajudar com as apostilas do *Concurso de Paracatu 2026*!

📋 IBGP | 272 vagas | Prova: *23/08/2026*

Qual é o seu *cargo*? 👇`;
}

// ─────────────────────────────────────────────────────────────────────
// MENSAGEM DE PIX
// ─────────────────────────────────────────────────────────────────────
function pixMsg(produto, preco) {
  return `✅ Perfeito! Segue o pagamento:\n\n🏷 *${produto}*\n💰 *${fmt(preco)}*\n\n📲 *Chave PIX (CNPJ):*\n\`${cat.pix}\`\n\nApós pagar, manda o *print ou PDF* do comprovante aqui! 📸`;
}

// ─────────────────────────────────────────────────────────────────────
// BUSCA CARGO NO CATÁLOGO
// ─────────────────────────────────────────────────────────────────────
function buscarCargo(texto) {
  const low = texto.toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // remove acentos para busca
    .replace(/[^a-z0-9\s]/g, ' ');

  for (const area of cat.paracatu.areas) {
    for (const cargo of area.cargos) {
      const nomeLow = cargo.nome.toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      // Verifica palavras com 4+ letras
      const palavras = low.split(/\s+/).filter(w => w.length >= 4);
      if (palavras.some(p => nomeLow.includes(p))) return cargo;
    }
  }
  return null;
}

// ─────────────────────────────────────────────────────────────────────
// GATILHOS DE LINK — detecta palavra-chave da campanha
// Usado quando a pessoa chega via wa.me?text=QUERO+O+MEU+COMBO etc.
// ─────────────────────────────────────────────────────────────────────
function detectarGatilho(text) {
  const t = text.toUpperCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, ''); // remove acentos

  // COMBO MASTER — pacote completo (destaque máximo)
  if (/COMBO.MASTER|MASTER/.test(t)) return 'combo_master';

  // COMBO — pacote completo padrão
  if (/COMBO/.test(t)) return 'combo';

  // APOSTILA — quer apostila por cargo
  if (/APOSTILA|MEU.MATERIAL|MEU.ESTUDO/.test(t)) return 'apostila';

  return null;
}

// ─────────────────────────────────────────────────────────────────────
// HANDLER PRINCIPAL
// ─────────────────────────────────────────────────────────────────────
async function handle(tel, data) {
  const s    = sess.get(ID, tel);
  const text = (data.type === 'text' ? data.body : data.caption || '').trim();
  const low  = text.toLowerCase();

  rmk.cancel(ID, tel);

  // ── Comprovante recebido ────────────────────────────────────────────
  if (['image', 'pdf', 'doc'].includes(data.type) && s.step === 'pix_wait') {
    await handlePix(tel, data.body, s);
    rmk.schedule(ID, tel);
    return;
  }

  // ── Gatilhos de campanha (chegou via link do anúncio) ───────────────
  // Só ativa na primeira mensagem (step = start) ou se vier com gatilho claro
  const gatilho = detectarGatilho(text);
  if (gatilho && (s.step === 'start' || s.step === 'cargo')) {
    sess.del(ID, tel);
    if (gatilho === 'combo' || gatilho === 'combo_master') {
      sess.upd(ID, tel, { step: 'ver_combo' });
      await entradaCombo(tel, gatilho);
    } else {
      sess.upd(ID, tel, { step: 'cargo' });
      await entradaApostila(tel);
    }
    rmk.schedule(ID, tel);
    return;
  }

  // ── Recomeçar ───────────────────────────────────────────────────────
  if (['menu','reiniciar','recomeçar','oi','olá','ola','oii','hey'].includes(low)) {
    sess.del(ID, tel);
    await zapi.send(ID, tel, welcome());
    sess.upd(ID, tel, { step: 'cargo' });
    rmk.schedule(ID, tel);
    return;
  }

  // ── Roteamento ──────────────────────────────────────────────────────
  switch (s.step) {

    case 'start':
      await zapi.send(ID, tel, welcome());
      sess.upd(ID, tel, { step: 'cargo' });
      break;

    case 'cargo':
      await stepCargo(tel, text, s);
      break;

    case 'ver_apostila':
      await stepVerApostila(tel, text, s);
      break;

    case 'ver_combo':
      await stepVerCombo(tel, text, s);
      break;

    case 'pix_wait':
      if (data.type === 'text' && text)
        await zapi.send(ID, tel,
          `Ainda aguardando o comprovante! 😊\n\nPIX: \`${cat.pix}\`\nValor: *${fmt(s.order?.price || 19.90)}*\n\nManda o print ou PDF aqui! 📸`
        );
      break;

    case 'pix_done':
      await zapi.send(ID, tel,
        `Seu pedido já está registrado! 😊\n\nNossa equipe enviará o material em breve.\n_Seg-Sex 8h-18h | Sáb 8h-12h_`
      );
      break;

    case 'done':
      await zapi.send(ID, tel,
        `Obrigado pela confiança! 😊\n\nSe quiser outra apostila ou tiver dúvidas, é só falar!\n\n_Digite *menu* pra recomeçar._`
      );
      break;

    default:
      sess.del(ID, tel);
      await zapi.send(ID, tel, welcome());
      sess.upd(ID, tel, { step: 'cargo' });
  }

  rmk.schedule(ID, tel);
}

// ─────────────────────────────────────────────────────────────────────
// STEP: identificação do cargo
// ─────────────────────────────────────────────────────────────────────
async function stepCargo(tel, text, s) {
  const low = text.toLowerCase();

  // Quer o COMBO
  if (/combo|todas|completo|tudo/i.test(text)) {
    await mostrarCombo(tel, s);
    return;
  }

  // Tentou encontrar o cargo
  const cargo = buscarCargo(text);

  if (cargo) {
    sess.upd(ID, tel, {
      step:  'ver_apostila',
      order: { product: `Apostila ${cargo.nome} — Paracatu 2026`, price: cat.paracatu.preco, type: 'p_cargo', driveId: cargo.drive },
    });
    await zapi.send(ID, tel,
`📘 *Apostila ${cargo.nome}*
Paracatu 2026 — IBGP

📄 *${cargo.pags} páginas*
📦 Módulos Base: LP • Raciocínio Lógico • Informática • Conhecimentos Gerais
🎯 Específico: ${cargo.esp}

💰 *${fmt(cat.paracatu.preco)}* — acesso imediato após o PIX

*1* ✅ Comprar — ${fmt(cat.paracatu.preco)}
*2* 🔥 COMBO completo — ${fmt(cat.paracatu.combo)}`
    );
    return;
  }

  // Cargo não identificado — mostra lista por área
  if (/não sei|nao sei|lista|opções|opcoes|quais|ver/i.test(text)) {
    await mostrarAreas(tel);
    return;
  }

  // Texto não reconhecido — pergunta de novo com mais contexto
  await zapi.send(ID, tel,
`Hmm, não encontrei esse cargo 🤔

Pode digitar o nome mais completo? Exemplos:
_"enfermagem", "gcm", "motorista", "peb", "advogado"_

Ou se quiser ver a lista completa, digite *lista*. 😊`
  );
}

// ─────────────────────────────────────────────────────────────────────
// STEP: confirmação de compra da apostila
// ─────────────────────────────────────────────────────────────────────
async function stepVerApostila(tel, text, s) {
  const t = text.trim();

  if (t === '1') {
    sess.upd(ID, tel, { step: 'pix_wait' });
    await zapi.send(ID, tel, pixMsg(s.order.product, s.order.price));
    return;
  }

  if (t === '2') {
    await mostrarCombo(tel, s);
    return;
  }

  // Texto livre — tenta identificar outro cargo
  const cargo = buscarCargo(text);
  if (cargo) {
    sess.upd(ID, tel, {
      order: { product: `Apostila ${cargo.nome} — Paracatu 2026`, price: cat.paracatu.preco, type: 'p_cargo', driveId: cargo.drive },
    });
    await zapi.send(ID, tel,
`📘 *Apostila ${cargo.nome}*
Paracatu 2026 — IBGP

📄 *${cargo.pags} páginas*
🎯 ${cargo.esp}

💰 *${fmt(cat.paracatu.preco)}* — acesso imediato

*1* ✅ Comprar — ${fmt(cat.paracatu.preco)}
*2* 🔥 COMBO — ${fmt(cat.paracatu.combo)}`
    );
    return;
  }

  await zapi.send(ID, tel, `Digite *1* pra comprar ou *2* pro COMBO! 😊`);
}

// ─────────────────────────────────────────────────────────────────────
// STEP: confirmação de compra do COMBO
// ─────────────────────────────────────────────────────────────────────
async function stepVerCombo(tel, text, s) {
  const t = text.trim();

  if (t === '1' || /sim|quero|pode|bora|ok/i.test(text)) {
    sess.upd(ID, tel, {
      step:  'pix_wait',
      order: { product: 'COMBO Paracatu 2026 — 27 apostilas', price: cat.paracatu.combo, type: 'p_combo' },
    });
    await zapi.send(ID, tel, pixMsg('COMBO Paracatu 2026 — 27 apostilas', cat.paracatu.combo));
    return;
  }

  if (t === '2' || /cargo|específica|avulsa/i.test(text)) {
    sess.upd(ID, tel, { step: 'cargo' });
    await zapi.send(ID, tel, `Qual é o seu cargo? 👇`);
    return;
  }

  await zapi.send(ID, tel, `Digite *1* pra garantir o COMBO ou *2* pra escolher por cargo! 😊`);
}

// ─────────────────────────────────────────────────────────────────────
// ENTRADAS DE CAMPANHA — mensagens de boas-vindas por gatilho
// ─────────────────────────────────────────────────────────────────────
async function entradaCombo(tel, tipo) {
  const total = (cat.paracatu.preco * 27).toFixed(2).replace('.', ',');
  const eco   = (cat.paracatu.preco * 27 - cat.paracatu.combo).toFixed(2).replace('.', ',');

  if (tipo === 'combo_master') {
    await zapi.send(ID, tel,
`🏆 *COMBO MASTER — Paracatu 2026*

Você escolheu o pacote completo! Excelente decisão! 💪

📦 *27 apostilas* cobrindo todos os cargos:
🏥 7 Saúde | 📚 6 Educação | 🗂 6 Adm.
⚖ 4 Jurídica | ⚙ 4 Técnica

✅ Conteúdo 100% conforme edital IBGP
✅ Módulos base + específico em cada apostila
✅ Questões comentadas
✅ Acesso imediato após o PIX`
    );
  } else {
    await zapi.send(ID, tel,
`🔥 *COMBO Paracatu 2026*

Ótima escolha! O pacote completo pra garantir sua aprovação! 💪

📦 *27 apostilas completas:*
🏥 7 Saúde | 📚 6 Educação | 🗂 6 Adm.
⚖ 4 Jurídica | ⚙ 4 Técnica

✅ Conteúdo conforme edital IBGP
✅ Questões comentadas em cada uma
✅ Acesso imediato após o PIX`
    );
  }

  await wait(1000);

  await zapi.send(ID, tel,
`💡 Separado custaria *R$ ${total}*
COMBO: apenas *${fmt(cat.paracatu.combo)}*

💰 Você economiza *R$ ${eco}*! 🎁
📅 Prova em *23 de agosto* — hora de estudar! ⏰

*1* ✅ Garantir meu COMBO — ${fmt(cat.paracatu.combo)}
*2* 📄 Quero só a minha apostila — ${fmt(cat.paracatu.preco)}`
  );
}

async function entradaApostila(tel) {
  await zapi.send(ID, tel,
`📘 *Apostilas — Paracatu 2026*
IBGP | 272 vagas | Prova: *23/08/2026*

Vou te enviar a apostila certa pra você! 😊

Qual é o seu *cargo*? 👇

_Ex: "Enfermagem", "GCM", "Motorista", "PEB"..._

_(ou digite *lista* pra ver todos os cargos)_`
  );
}

// ─────────────────────────────────────────────────────────────────────
// MOSTRAR COMBO (chamado internamente)
// ─────────────────────────────────────────────────────────────────────
async function mostrarCombo(tel, s) {
  const total = (cat.paracatu.preco * 27).toFixed(2).replace('.', ',');
  const eco   = (cat.paracatu.preco * 27 - cat.paracatu.combo).toFixed(2).replace('.', ',');

  sess.upd(ID, tel, { step: 'ver_combo' });

  await zapi.send(ID, tel,
`🔥 *COMBO Paracatu 2026*

📦 *27 apostilas completas:*
🏥 7 Saúde | 📚 6 Educação
🗂 6 Adm. | ⚖ 4 Jurídica | ⚙ 4 Técnica

✅ Conteúdo conforme edital IBGP
✅ Questões comentadas em cada apostila
✅ Acesso imediato após o PIX`
  );

  await wait(1000);

  await zapi.send(ID, tel,
`💡 Separado custaria *R$ ${total}*
COMBO: apenas *${fmt(cat.paracatu.combo)}*

💰 Economia de *R$ ${eco}*! 🎁

*1* ✅ Quero o COMBO — ${fmt(cat.paracatu.combo)}
*2* 📄 Prefiro apostila por cargo — ${fmt(cat.paracatu.preco)}`
  );
}

// ─────────────────────────────────────────────────────────────────────
// MOSTRAR LISTA DE ÁREAS / CARGOS
// ─────────────────────────────────────────────────────────────────────
async function mostrarAreas(tel) {
  sess.upd(ID, tel, { step: 'cargo' });
  let msg = `📋 *Cargos disponíveis — Paracatu 2026*\n\nDigite o nome do seu cargo:\n`;
  for (const area of cat.paracatu.areas) {
    msg += `\n${area.emoji} *${area.nome}*\n`;
    msg += area.cargos.map(c => `  • ${c.nome}`).join('\n') + '\n';
  }
  msg += `\nOu digite *combo* para ver o pacote completo!`;
  await zapi.send(ID, tel, msg);
}

// ─────────────────────────────────────────────────────────────────────
// PROCESSAMENTO DO COMPROVANTE PIX
// ─────────────────────────────────────────────────────────────────────
async function handlePix(tel, url, s) {
  await zapi.send(ID, tel, `🔍 Recebi! Verificando...`);

  const order = s.order;
  if (!order) {
    await zapi.send(ID, tel, `Não encontrei seu pedido ativo 🤔\n\nDigite o nome do seu cargo pra recomeçar!`);
    sess.upd(ID, tel, { step: 'cargo' });
    return;
  }

  const r = await pix.check(url, order.price);
  const h = hora();

  if (r.ok === true) {
    await deliver(tel, order, s.name, h);

  } else if (r.ok === false) {
    if (r.reason === 'wrong_value') {
      await zapi.send(ID, tel,
        `O comprovante mostra *${fmt(r.paid)}* mas o pedido é *${fmt(order.price)}* 🤔\n\nVerifica o valor e envia o comprovante correto!`
      );
    } else {
      await zapi.send(ID, tel,
        `Não consegui identificar o comprovante 🤔\n\nEnvia um *print mais nítido* do PIX! 📸`
      );
    }

  } else {
    // PDF ou erro de IA → entrega automática + notifica para conferência
    await deliverAuto(tel, order, s.name, h, url);
  }
}

// ─────────────────────────────────────────────────────────────────────
// ENTREGA DO PRODUTO (pagamento confirmado pela IA)
// ─────────────────────────────────────────────────────────────────────
async function deliver(tel, order, name, h) {
  const n = name || 'aluno(a)';
  await zapi.send(ID, tel, `✅ *Pagamento confirmado!* Obrigado! 🎉`);
  await wait(600);

  if (order.type === 'p_cargo' && order.driveId) {
    await zapi.sendDoc(ID, tel, order.driveId, order.product, n);
    await wait(500);
    await zapi.send(ID, tel,
      `🎉 Material enviado, *${n}*!\n\nBons estudos e boa sorte em *23 de agosto*! 💪🏆\n\n_Qualquer dúvida, é só chamar!_`
    );
    await zapi.notify(
      `💰 *VENDA — PARACATU*\n🛒 ${order.product}\n💰 ${fmt(order.price)}\n👤 ${n}\n📱 ${tel}\n🕐 ${h}\n✅ Entregue automaticamente`
    );
    sess.upd(ID, tel, { step: 'done', done: true, order: null });
    rmk.cancel(ID, tel);
    return;
  }

  if (order.type === 'p_combo') {
    await zapi.send(ID, tel, `📦 Enviando as 27 apostilas... aguarda alguns minutos! ⏳`);
    for (const area of cat.paracatu.areas) {
      for (const cargo of area.cargos) {
        if (cargo.drive) {
          await zapi.sendDoc(ID, tel, cargo.drive, `Apostila ${cargo.nome}`, n);
          await wait(3000);
        }
      }
    }
    await zapi.send(ID, tel,
      `✅ *Tudo enviado, ${n}!*\n\nBons estudos! 💪🏆`
    );
    await zapi.notify(
      `💰 *VENDA COMBO — PARACATU*\n🛒 ${order.product}\n💰 ${fmt(order.price)}\n👤 ${n}\n📱 ${tel}\n🕐 ${h}\n✅ 27 apostilas entregues`
    );
    sess.upd(ID, tel, { step: 'done', done: true, order: null });
    rmk.cancel(ID, tel);
  }
}

// ─────────────────────────────────────────────────────────────────────
// ENTREGA AUTOMÁTICA (PDF recebido — confirma e entrega sem análise IA)
// ─────────────────────────────────────────────────────────────────────
async function deliverAuto(tel, order, name, h, url) {
  await zapi.send(ID, tel, `✅ *Comprovante recebido!* Processando... 📦`);
  await wait(800);
  await deliver(tel, order, name, h);
  // Notifica para conferência
  await zapi.notify(
    `⚠️ *CONFIRMAR PAGAMENTO*\nComprovante recebido por PDF/erro IA\n📱 ${tel}\n🛒 ${order.product}\n💰 ${fmt(order.price)}\n🕐 ${h}`
  );
}

// ─────────────────────────────────────────────────────────────────────
// CONFIRMAÇÃO / RECUSA MANUAL (atendente)
// ─────────────────────────────────────────────────────────────────────
async function confirm(tel, s) {
  if (!s.order) return;
  await zapi.send(ID, tel, `✅ *Pagamento confirmado pela equipe!* 🎉`);
  await wait(600);
  await deliver(tel, s.order, s.name, hora());
}

async function refuse(tel, s) {
  sess.upd(ID, tel, { step: 'pix_wait' });
  await zapi.send(ID, tel,
    `Não conseguimos confirmar o pagamento 😔\n\nPode enviar o comprovante novamente?\n\nPIX: \`${cat.pix}\`\nValor: *${fmt(s.order?.price || 19.90)}*`
  );
}

module.exports = { handle, confirm, refuse };
