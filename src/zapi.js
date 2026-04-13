// zapi.js — Envio de mensagens via Z-API
require('dotenv').config();
const axios   = require('axios');
const tracker = require('./tracker');

const INST  = () => process.env.ZAPI_INSTANCE_ID;
const TOKEN = () => process.env.ZAPI_TOKEN;
const CLI   = () => process.env.ZAPI_CLIENT_TOKEN;
const ATEN  = () => process.env.NUMERO_ATENDIMENTO || '5538999313182';
const PIX   = '31.852.681/0001-40';

const base = () => `https://api.z-api.io/instances/${INST()}/token/${TOKEN()}`;
const hdrs = () => ({ 'Client-Token': CLI(), 'Content-Type': 'application/json' });

async function send(botId, tel, msg) {
  if (!msg || !tel) return;
  tracker.mark(botId, String(tel));          // marca ANTES do envio
  try {
    await axios.post(`${base()}/send-text`,
      { phone: String(tel), message: String(msg) },
      { headers: hdrs() }
    );
  } catch (e) {
    console.error(`[ZAPI] send ERR → ${tel}:`, e.response?.data?.message || e.message);
  }
}

async function sendDoc(botId, tel, driveId, titulo, nome) {
  const url = `https://drive.google.com/file/d/${driveId}/view?usp=sharing`;
  await send(botId, tel,
    `📄 *${titulo}*\n\n📥 Acesse sua apostila:\n${url}\n\nBons estudos, *${nome || 'aluno(a)'}*! 🎓\n_Smart Cursos Unaí_`
  );
}

async function notify(msg) {
  tracker.mark('concursos', ATEN());
  try {
    await axios.post(`${base()}/send-text`,
      { phone: String(ATEN()), message: String(msg) },
      { headers: hdrs() }
    );
  } catch (e) {
    console.error('[ZAPI] notify ERR:', e.message);
  }
}

module.exports = { send, sendDoc, notify, PIX, ATEN };
