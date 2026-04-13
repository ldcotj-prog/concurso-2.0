// tracker.js
// Rastreia mensagens enviadas pelo BOT via API.
// Node.js cached modules garantem que zapi.js e index.js
// compartilham o MESMO Map — solução definitiva para o bug
// de auto-pause causado pelo webhook fromMe:true.

const sent = new Map();

function mark(botId, tel) {
  const k = `${botId}:${tel}`;
  sent.set(k, Date.now());
  setTimeout(() => sent.delete(k), 20000);
}

function wasBot(botId, tel) {
  const t = sent.get(`${botId}:${tel}`);
  return !!(t && Date.now() - t < 12000);
}

module.exports = { mark, wasBot };
