// coletar-contatos.js
// Coleta contatos do WhatsApp via Z-API
//
// MODOS:
//   node coletar-contatos.js todos   → TODOS os contatos salvos no celular
//   node coletar-contatos.js 30      → conversas dos últimos 30 dias
//   node coletar-contatos.js 7       → conversas dos últimos 7 dias
//   node coletar-contatos.js         → padrão: todos

require('dotenv').config();
const axios = require('axios');
const fs    = require('fs');

const INSTANCE = process.env.ZAPI_INSTANCE_ID;
const TOKEN    = process.env.ZAPI_TOKEN;
const CLIENT   = process.env.ZAPI_CLIENT_TOKEN;
const BASE     = `https://api.z-api.io/instances/${INSTANCE}/token/${TOKEN}`;
const HEADERS  = { 'Client-Token': CLIENT, 'Content-Type': 'application/json' };

const ARG   = process.argv[2] || 'todos';
const MODO  = isNaN(parseInt(ARG)) ? 'todos' : 'dias';
const DIAS  = MODO === 'dias' ? parseInt(ARG) : null;
const SAIDA = `contatos-${new Date().toISOString().slice(0,10)}.txt`;

// Números do próprio negócio — ignorar
const IGNORAR = new Set(['5538999313182', '5538999075448']);

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

function limparTel(raw) {
  const n = String(raw || '').replace(/[^0-9]/g, '').replace(/@.*/, '');
  if (n.length === 10 || n.length === 11) return '55' + n;
  if (n.length >= 12 && n.length <= 13)   return n;
  return null;
}

// ── MODO 1: TODOS os contatos salvos na agenda ────────────────────────
async function coletarTodos() {
  console.log('📱 Buscando TODOS os contatos salvos no WhatsApp...\n');
  const contatos = new Map();

  // Tenta os endpoints de contatos da Z-API
  const endpoints = ['/contacts', '/all-contacts'];
  for (const ep of endpoints) {
    try {
      const r = await axios.get(`${BASE}${ep}`, { headers: HEADERS });
      const lista = Array.isArray(r.data) ? r.data : (r.data?.contacts || r.data?.value || []);
      if (!lista.length) continue;
      console.log(`   ${lista.length} registros via ${ep}`);
      for (const c of lista) {
        if (c.isGroup || c.isNewsletter || c.isChannel) continue;
        const tel = limparTel(c.phone || c.id || c.wa_id || '');
        if (!tel || IGNORAR.has(tel)) continue;
        const nome = c.name || c.pushName || c.shortName || c.formattedName || '';
        contatos.set(tel, nome);
      }
      if (contatos.size > 0) break;
    } catch {}
  }

  // Se endpoints de contatos falharem, busca todos os chats sem filtro de data
  if (!contatos.size) {
    console.log('   Buscando via histórico de conversas (sem filtro de data)...');
    await coletarChats(contatos, null);
  }

  return contatos;
}

// ── MODO 2: Conversas recentes (X dias) ──────────────────────────────
async function coletarRecentes(dias) {
  console.log(`📱 Buscando conversas dos últimos ${dias} dias...\n`);
  const contatos = new Map();
  const desde = Date.now() - dias * 86400000;
  await coletarChats(contatos, desde);
  return contatos;
}

// ── Helper: busca via chats / mensagens ──────────────────────────────
async function coletarChats(contatos, desde) {
  // Tenta /chats
  try {
    const r = await axios.get(`${BASE}/chats`, {
      headers: HEADERS,
      params: { page: 0, pageSize: 1000 },
    });
    const chats = Array.isArray(r.data) ? r.data : (r.data?.chats || []);
    console.log(`   ${chats.length} chats encontrados`);
    for (const c of chats) {
      if (c.isGroup || c.isNewsletter || c.isChannel) continue;
      if (desde) {
        const ts = c.lastMessageTime
          ? (c.lastMessageTime > 1e12 ? c.lastMessageTime : c.lastMessageTime * 1000)
          : 0;
        if (ts < desde) continue;
      }
      const tel = limparTel(c.phone || c.id || '');
      if (!tel || IGNORAR.has(tel)) continue;
      contatos.set(tel, c.name || c.pushName || '');
    }
    return;
  } catch {}

  // Fallback: /received-messages paginado
  console.log('   Buscando via mensagens recebidas...');
  let pagina = 0;
  while (pagina < 20) {
    try {
      const r = await axios.get(`${BASE}/received-messages`, {
        headers: HEADERS,
        params: { page: pagina, pageSize: 200 },
      });
      const msgs = Array.isArray(r.data) ? r.data : (r.data?.messages || []);
      if (!msgs.length) break;
      for (const m of msgs) {
        if (desde) {
          const ts = m.momment || m.timestamp || 0;
          const ms = ts > 1e12 ? ts : ts * 1000;
          if (ms < desde) continue;
        }
        const tel = limparTel(m.phone || '');
        if (!tel || IGNORAR.has(tel)) continue;
        if (!contatos.has(tel)) contatos.set(tel, m.senderName || m.pushName || '');
      }
      if (msgs.length < 200) break;
      pagina++;
      await sleep(300);
    } catch { break; }
  }
}

// ── Main ──────────────────────────────────────────────────────────────
async function main() {
  console.log(`\n╔══════════════════════════════════════════════╗`);
  console.log(`║  Smart Cursos Unaí — Coleta de Contatos      ║`);
  console.log(`╠══════════════════════════════════════════════╣`);
  console.log(`║  Modo: ${MODO === 'todos' ? 'TODOS os contatos        ' : `Últimos ${DIAS} dias              `.slice(0,25)} ║`);
  console.log(`╚══════════════════════════════════════════════╝\n`);

  if (!INSTANCE || !TOKEN || !CLIENT) {
    console.error('❌ Configure ZAPI_INSTANCE_ID, ZAPI_TOKEN, ZAPI_CLIENT_TOKEN no .env');
    process.exit(1);
  }

  const contatos = MODO === 'todos'
    ? await coletarTodos()
    : await coletarRecentes(DIAS);

  if (!contatos.size) {
    console.log('\n⚠️  Nenhum contato encontrado.');
    console.log('Certifique-se que o WhatsApp está conectado na Z-API.');
    process.exit(0);
  }

  // Salva arquivo
  const linhas = [...contatos.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([tel, nome]) => nome ? `${tel}  # ${nome}` : tel);

  fs.writeFileSync(SAIDA, linhas.join('\n') + '\n', 'utf8');

  // Relatório
  console.log(`\n${'═'.repeat(48)}`);
  console.log(`✅ ${contatos.size} contatos coletados!`);
  console.log(`📄 Arquivo: ${SAIDA}`);
  console.log(`${'─'.repeat(48)}`);
  console.log('\nAmostra:');
  linhas.slice(0, 10).forEach(l => console.log(`  ${l}`));
  if (linhas.length > 10) console.log(`  ... e mais ${linhas.length - 10}`);
  console.log(`\n${'═'.repeat(48)}`);
  console.log(`\n🚀 Próximo passo:`);
  console.log(`   node blast.js ${SAIDA}\n`);
}

main().catch(e => {
  console.error('Erro fatal:', e.message);
  process.exit(1);
});
