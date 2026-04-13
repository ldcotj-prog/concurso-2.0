// blast.js — Disparo em massa + Remarketing
// Smart Cursos Unaí
//
// USO:
//   node blast.js contatos.txt
//   node blast.js contatos.csv
//
// FORMATO DO ARQUIVO:
//   Um número por linha. Aceita qualquer formato:
//   38999123456, (38) 99912-3456, 5538999123456, etc.
//
// O script vai:
//   1. Enviar a mensagem abaixo para todos os contatos
//   2. Aguardar 20 min e enviar remarketing (rodada 1)
//   3. Aguardar mais 20 min e enviar remarketing (rodada 2)
//   4. Aguardar mais 20 min e enviar remarketing (rodada 3)

require('dotenv').config();
const axios = require('axios');
const fs    = require('fs');
const path  = require('path');

// ── Configurações ────────────────────────────────────────────────────
const INSTANCE  = process.env.ZAPI_INSTANCE_ID;
const TOKEN     = process.env.ZAPI_TOKEN;
const CLIENT    = process.env.ZAPI_CLIENT_TOKEN;
const BASE      = `https://api.z-api.io/instances/${INSTANCE}/token/${TOKEN}`;
const HEADERS   = { 'Client-Token': CLIENT, 'Content-Type': 'application/json' };

const INTERVALO_DISPARO   = 8000;  // 8s entre cada envio (evita ban)
const INTERVALO_REMARKETING = 20 * 60 * 1000; // 20 min entre rodadas

// ── MENSAGEM DO DISPARO INICIAL ──────────────────────────────────────
// Edite aqui o texto que será enviado para todos
const MSG_INICIAL = `Oi! 👋 Aqui é o *JARVIS* da *Smart Cursos Unaí*!

Temos apostilas para os concursos de *Paracatu 2026* e *Buritis/MG*!

📄 Apostila por cargo: *R$ 19,90*
🔥 COMBO completo: *R$ 49,90*

Acesso imediato via PIX! ⚡

Quer dar uma olhada? Me manda um *oi* que te mostro tudo! 😊`;

// ── MENSAGENS DE REMARKETING ─────────────────────────────────────────
const MSGS_RMK = [
  `Oi de novo! 😊 Ainda tenho apostilas disponíveis para *Paracatu 2026* e *Buritis/MG*!\n\nApostila por *R$ 19,90* — acesso imediato via PIX!\n\nManda *oi* pra ver as opções! 👇`,
  `🔥 A prova de Paracatu é em *23 de agosto* — quem começa a estudar cedo sai na frente!\n\nApostila por *R$ 19,90* | COMBO 27 apostilas por *R$ 49,90*\n\nManda *oi* e te ajudo a escolher! 😊`,
  `Última mensagem! 😊 Se precisar de material de estudos para concurso, estou aqui!\n\n📄 Apostilas a partir de *R$ 19,90*\n\nBons estudos! 💪`,
];

// ── Helpers ───────────────────────────────────────────────────────────
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

function limpar(tel) {
  // Remove tudo que não é dígito
  let n = String(tel).replace(/\D/g, '');
  // Adiciona 55 (Brasil) se não tiver
  if (n.length === 10 || n.length === 11) n = '55' + n;
  // Valida: deve ter 12 ou 13 dígitos
  if (n.length < 12 || n.length > 13) return null;
  return n;
}

function lerContatos(arquivo) {
  const conteudo = fs.readFileSync(arquivo, 'utf8');
  const linhas   = conteudo.split(/\r?\n/);
  const numeros  = [];
  const invalidos = [];

  for (const linha of linhas) {
    // Suporta CSV — pega a primeira coluna
    const celula = linha.split(/[,;|\t]/)[0].trim();
    if (!celula) continue;
    const n = limpar(celula);
    if (n) numeros.push(n);
    else if (celula.length > 2) invalidos.push(celula);
  }

  return { numeros: [...new Set(numeros)], invalidos }; // remove duplicatas
}

async function enviar(tel, msg) {
  try {
    await axios.post(`${BASE}/send-text`,
      { phone: tel, message: msg },
      { headers: HEADERS }
    );
    return true;
  } catch (e) {
    console.error(`  ❌ ${tel}:`, e.response?.data?.message || e.message);
    return false;
  }
}

async function dispararLote(contatos, msg, rodada) {
  let ok = 0, err = 0;
  const label = rodada === 0 ? 'DISPARO INICIAL' : `REMARKETING ${rodada}/3`;

  console.log(`\n${'─'.repeat(55)}`);
  console.log(`  📨 ${label} — ${contatos.length} contatos`);
  console.log(`${'─'.repeat(55)}`);

  for (let i = 0; i < contatos.length; i++) {
    const tel = contatos[i];
    process.stdout.write(`  [${i+1}/${contatos.length}] ${tel} ... `);
    const r = await enviar(tel, msg);
    if (r) { ok++; console.log('✅'); }
    else    { err++; }
    if (i < contatos.length - 1) await sleep(INTERVALO_DISPARO);
  }

  console.log(`\n  ✅ Enviados: ${ok} | ❌ Erros: ${err}`);
  return ok;
}

// ── Main ──────────────────────────────────────────────────────────────
async function main() {
  console.log(`
╔══════════════════════════════════════════════════════╗
║  📣  Smart Cursos Unaí — Disparo em Massa            ║
╚══════════════════════════════════════════════════════╝`);

  // Valida arquivo
  const arquivo = process.argv[2];
  if (!arquivo) {
    console.error('\n❌ Uso: node blast.js contatos.txt\n');
    process.exit(1);
  }
  if (!fs.existsSync(arquivo)) {
    console.error(`\n❌ Arquivo não encontrado: ${arquivo}\n`);
    process.exit(1);
  }

  // Valida credenciais
  if (!INSTANCE || !TOKEN || !CLIENT) {
    console.error('\n❌ Configure as variáveis ZAPI_INSTANCE_ID, ZAPI_TOKEN, ZAPI_CLIENT_TOKEN no .env\n');
    process.exit(1);
  }

  // Lê contatos
  const { numeros, invalidos } = lerContatos(arquivo);
  console.log(`\n  📋 Arquivo: ${path.basename(arquivo)}`);
  console.log(`  📱 Contatos válidos:  ${numeros.length}`);
  if (invalidos.length) console.log(`  ⚠️  Ignorados (inválidos): ${invalidos.length}`);

  if (numeros.length === 0) {
    console.error('\n❌ Nenhum número válido encontrado no arquivo.\n');
    process.exit(1);
  }

  const tempoTotal = Math.ceil(
    (numeros.length * INTERVALO_DISPARO + 3 * INTERVALO_REMARKETING) / 60000
  );

  // Mostra prévia da mensagem
  console.log(`\n${'─'.repeat(55)}`);
  console.log('  📝 MENSAGEM QUE SERÁ ENVIADA:');
  console.log(`${'─'.repeat(55)}`);
  console.log(MSG_INICIAL);
  console.log(`${'─'.repeat(55)}`);
  console.log(`\n  ⏱️  Tempo total estimado: ~${tempoTotal} minutos`);
  console.log(`  🔁 Remarketing: 3 rodadas de 20 em 20 minutos\n`);
  console.log('  Iniciando em 5 segundos... (Ctrl+C para cancelar)\n');

  await sleep(5000);

  // Disparo inicial
  await dispararLote(numeros, MSG_INICIAL, 0);

  // 3 rodadas de remarketing
  for (let r = 0; r < MSGS_RMK.length; r++) {
    const minutos = (r + 1) * 20;
    console.log(`\n  ⏳ Aguardando ${minutos} minutos para remarketing ${r+1}/3...`);
    console.log(`     (próximo envio: ${new Date(Date.now() + INTERVALO_REMARKETING).toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo' })})`);
    await sleep(INTERVALO_REMARKETING);
    await dispararLote(numeros, MSGS_RMK[r], r + 1);
  }

  console.log(`\n${'═'.repeat(55)}`);
  console.log('  ✅ CAMPANHA FINALIZADA!');
  console.log(`  📊 Total de disparos: ${numeros.length * 4} mensagens enviadas`);
  console.log(`${'═'.repeat(55)}\n`);
}

main().catch(e => { console.error('Erro fatal:', e.message); process.exit(1); });
