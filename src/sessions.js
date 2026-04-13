// sessions.js — Sessões em memória
// Chave: "botId:tel" garante isolamento entre bots

const store = new Map();

function get(botId, tel) {
  const k = `${botId}:${tel}`;
  if (!store.has(k)) {
    store.set(k, {
      step:   'start',   // etapa atual do fluxo
      name:   null,      // nome do lead
      city:   null,      // cidade
      areaId: null,      // área selecionada
      order:  null,      // { product, price, type, driveId }
      human:  false,     // true = atendente assumiu, bot para
      done:   false,     // true = compra finalizada, sem remarketing
      hist:   [],        // histórico para IA
      ts:     Date.now(),
    });
  }
  return store.get(k);
}

function upd(botId, tel, data) {
  Object.assign(get(botId, tel), data, { ts: Date.now() });
}

function del(botId, tel) { store.delete(`${botId}:${tel}`); }

// Limpa sessões inativas > 48h
setInterval(() => {
  const lim = Date.now() - 172800000;
  for (const [k, s] of store) if (s.ts < lim) store.delete(k);
}, 3600000);

module.exports = { get, upd, del };
