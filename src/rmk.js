// rmk.js — Remarketing (follow-up após inatividade)
const zapi = require('./zapi');
const sess = require('./sessions');

const timers = new Map();
const DELAY  = 20 * 60 * 1000; // 20 min

const MSGS = [
  (n) => `${n}, ainda está por aqui? 😊\n\nSe ficou com dúvida, pode perguntar!`,
  (n) => `${n}, 🔥 a prova de Paracatu é em *23/08* — quem começa cedo sai na frente!\n\nApostila por *R$ 19,90*. Posso ajudar?`,
  (n) => `${n}, última mensagem! Quando precisar, é só chamar. 😊`,
];

// Etapas onde NUNCA se faz remarketing
const BLOCK = new Set([
  'pix_wait', 'pix_done', 'done', 'start',
]);

function schedule(botId, tel) {
  cancel(botId, tel);
  fire(botId, tel, 0);
}

function fire(botId, tel, round) {
  if (round >= MSGS.length) return;
  const t = setTimeout(async () => {
    try {
      const s = sess.get(botId, tel);
      if (s.human || s.done || BLOCK.has(s.step)) return;
      const n = s.name ? `*${s.name}*` : 'você';
      await zapi.send(botId, tel, MSGS[round](n));
      fire(botId, tel, round + 1);
    } catch (e) { console.error('[RMK]', e.message); }
  }, DELAY);
  timers.set(`${botId}:${tel}`, t);
}

function cancel(botId, tel) {
  const k = `${botId}:${tel}`;
  if (timers.has(k)) { clearTimeout(timers.get(k)); timers.delete(k); }
}

module.exports = { schedule, cancel };
