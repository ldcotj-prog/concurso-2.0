// index.js — JARVIS Bot Server v2.0 (Clean Build)
require('dotenv').config();
const express = require('express');
const tracker = require('./tracker');   // anti-autopause
const sess    = require('./sessions');
const bots    = {
  concursos: require('./bots/concursos'),
};

const app = express();
app.use(express.json({ limit: '10mb' }));

app.get('/health', (_, res) => res.json({ ok: true, v: '2.0', ts: new Date().toISOString() }));

// ─────────────────────────────────────────────────────────────────────
// WEBHOOK — recebe todos os eventos da Z-API
// Configurar na Z-API:
//   Ao receber: https://SEU_DOMINIO.railway.app/webhook
//   Ao enviar:  https://SEU_DOMINIO.railway.app/webhook   ← pausa manual
//   Toggle: "Notificar as enviadas por mim também" = ON
// ─────────────────────────────────────────────────────────────────────
app.post('/webhook', async (req, res) => {
  res.sendStatus(200); // responde imediatamente para Z-API não reenviar

  try {
    const b = req.body;
    if (!b || b.isStatusReply) return;

    const tel = String(b.phone || '').replace(/\D/g, '');
    if (!tel) return;

    const text = b.text?.message || b.message || '';

    console.log(`[WH] fromMe:${b.fromMe} | ${tel} | "${text.slice(0, 60)}"`);

    // ── Mensagem saindo da instância (fromMe) ─────────────────────────
    if (b.fromMe === true || b.fromMe === 'true') {

      // BOT ON — reativa o bot
      if (text.toUpperCase().startsWith('BOT ON ')) {
        const alvo = text.split(' ')[2]?.trim().replace(/\D/g, '');
        if (alvo) { sess.upd('concursos', alvo, { human: false }); console.log(`[BOT ON] → ${alvo}`); }
        return;
      }

      // Foi o próprio BOT enviando via API? → ignora (não pausa)
      if (tracker.wasBot('concursos', tel)) {
        console.log(`[SKIP] fromMe do bot → ${tel}`);
        return;
      }

      // Foi o ATENDENTE digitando manualmente → pausa o bot
      sess.upd('concursos', tel, { human: true });
      console.log(`[HUMAN] atendente assumiu → ${tel}`);
      return;
    }

    // ── Comandos do atendente ─────────────────────────────────────────
    if (text.toUpperCase().startsWith('PAUSAR ')) {
      const alvo = text.split(' ')[1]?.trim().replace(/\D/g, '');
      if (alvo) { sess.upd('concursos', alvo, { human: true }); console.log(`[PAUSE] → ${alvo}`); }
      return;
    }

    if (text.toUpperCase().startsWith('CONFIRMAR ')) {
      const alvo = text.split(' ')[1]?.trim().replace(/\D/g, '');
      if (alvo) {
        const s = sess.get('concursos', alvo);
        if (bots.concursos.confirm) await bots.concursos.confirm(alvo, s);
        console.log(`[CONFIRM] → ${alvo}`);
      }
      return;
    }

    if (text.toUpperCase().startsWith('RECUSAR ')) {
      const alvo = text.split(' ')[1]?.trim().replace(/\D/g, '');
      if (alvo) {
        const s = sess.get('concursos', alvo);
        if (bots.concursos.refuse) await bots.concursos.refuse(alvo, s);
        console.log(`[REFUSE] → ${alvo}`);
      }
      return;
    }

    // ── Bot pausado para esse número ──────────────────────────────────
    const s = sess.get('concursos', tel);
    if (s.human) { console.log(`[SKIP] human ativo → ${tel}`); return; }

    // ── Extrai dados da mensagem ──────────────────────────────────────
    const data = extract(b);
    if (!data) { console.log(`[SKIP] tipo não suportado → ${tel}`); return; }

    console.log(`[MSG] ${tel} | tipo:${data.type} | step:${s.step}`);

    // ── Processa ──────────────────────────────────────────────────────
    await bots.concursos.handle(tel, data);

  } catch (e) {
    console.error('[ERR]', e.message);
    console.error(e.stack?.split('\n').slice(0,3).join('\n'));
  }
});

// ─────────────────────────────────────────────────────────────────────
// Extrai dados do payload Z-API
// ─────────────────────────────────────────────────────────────────────
function extract(b) {
  // Texto
  if (b.text?.message) return { type: 'text', body: b.text.message };

  // Imagem
  if (b.image) {
    const url = b.image.imageUrl || b.image.url || b.image.downloadUrl
             || b.image.mediaUrl || b.image.link || '';
    if (!url) return null;
    return { type: 'image', body: url, caption: b.image.caption || '' };
  }

  // Documento (PDF, etc.)
  if (b.document) {
    const url  = b.document.documentUrl || b.document.url
              || b.document.downloadUrl  || b.document.mediaUrl || '';
    if (!url) return null;
    const name = (b.document.fileName || b.document.name || '').toLowerCase();
    // Qualquer documento enviado no WhatsApp = possível comprovante
    const type = name.endsWith('.pdf') ? 'pdf' : 'doc';
    return { type, body: url, caption: b.document.caption || '' };
  }

  // Áudio — responde com instrução
  if (b.audio) return { type: 'text', body: '[áudio]' };

  return null;
}

// ─────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════════╗
║  🤖  JARVIS v2.0 — Smart Cursos Unaí        ║
╠══════════════════════════════════════════════╣
║  Porta: ${PORT}                                  ║
║  Webhook: POST /webhook                      ║
╠══════════════════════════════════════════════╣
║  Comandos (via WhatsApp):                    ║
║  PAUSAR 5538X    → pausa bot                 ║
║  BOT ON 5538X    → reativa bot               ║
║  CONFIRMAR 5538X → confirma PIX              ║
║  RECUSAR 5538X   → recusa PIX                ║
╚══════════════════════════════════════════════╝
  `);
});
