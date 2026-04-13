// pix.js — Validação de comprovante PIX
require('dotenv').config();
const axios = require('axios');

async function check(imgUrl, expected) {
  if (!imgUrl) return { ok: null };
  const url = String(imgUrl).toLowerCase();

  // PDF → confirmação manual (GPT-4o não processa PDFs como imagem)
  if (url.includes('.pdf') || url.includes('pdf')) {
    console.log('[PIX] PDF — confirmação manual');
    return { ok: null, reason: 'pdf' };
  }

  try {
    const r = await axios.post(
      'https://api.openai.com/v1/chat/completions',
      {
        model: 'gpt-4o-mini',
        max_tokens: 100,
        messages: [{
          role: 'user',
          content: [
            { type: 'image_url', image_url: { url: imgUrl, detail: 'low' } },
            { type: 'text', text: 'É comprovante PIX concluído? Qual valor? Responda SOMENTE JSON: {"ok":true,"valor":19.90}' },
          ],
        }],
      },
      { headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' } }
    );
    const j = JSON.parse(r.data.choices[0].message.content.replace(/```.*|```/g, '').trim());
    if (!j.ok) return { ok: false, reason: 'not_pix' };
    if (Math.abs((j.valor || 0) - expected) > 1) return { ok: false, reason: 'wrong_value', paid: j.valor };
    return { ok: true };
  } catch (e) {
    console.error('[PIX] err:', e.message);
    return { ok: null, reason: 'error' };
  }
}

module.exports = { check };
