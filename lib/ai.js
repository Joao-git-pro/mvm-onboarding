// Agente de IA embutido — usa a chave que estiver configurada no ambiente.
// Prioridade texto: MODEL_API_KEY (Meta Model API, muse-wonder-1.0) > OPENAI > ANTHROPIC > GEMINI
// AI_PROVIDER força um provedor (meta|openai|anthropic|gemini) se a chave dele existir.
// Imagem: OpenAI (gpt-image-1) ou Gemini. Meta/Anthropic não geram imagem (SVG composto).

const TEXT_KEYS = { meta: 'MODEL_API_KEY', openai: 'OPENAI_API_KEY', anthropic: 'ANTHROPIC_API_KEY', gemini: 'GEMINI_API_KEY' };
function pickTextProvider() {
  const forced = (process.env.AI_PROVIDER || '').toLowerCase();
  if (TEXT_KEYS[forced] && process.env[TEXT_KEYS[forced]]) return forced;
  for (const name of ['meta', 'openai', 'anthropic', 'gemini']) if (process.env[TEXT_KEYS[name]]) return name;
  return null;
}
export function providerStatus() {
  return {
    meta: !!process.env.MODEL_API_KEY,
    openai: !!process.env.OPENAI_API_KEY,
    anthropic: !!process.env.ANTHROPIC_API_KEY,
    gemini: !!process.env.GEMINI_API_KEY,
    database: !!process.env.DATABASE_URL,
    textProvider: pickTextProvider(),
    imageProvider: process.env.OPENAI_API_KEY ? 'openai'
      : process.env.GEMINI_API_KEY ? 'gemini' : null,
    models: {
      meta: process.env.MODEL_API_MODEL || 'muse-wonder-1.0',
      openai: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      openaiImage: process.env.OPENAI_IMAGE_MODEL || 'gpt-image-1',
      anthropic: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-5',
      gemini: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
      geminiImage: process.env.GEMINI_IMAGE_MODEL || 'gemini-2.5-flash-image',
    },
  };
}

function extractJson(text) {
  if (!text) throw new Error('A IA retornou vazio.');
  const clean = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  try { return JSON.parse(clean); } catch {}
  const start = clean.indexOf('{'); const end = clean.lastIndexOf('}');
  if (start >= 0 && end > start) return JSON.parse(clean.slice(start, end + 1));
  throw new Error('A IA não retornou JSON válido. Tente gerar de novo.');
}

export async function generateJson(system, user, { imageDataUrl } = {}) {
  const st = providerStatus();
  if (!st.textProvider) {
    const e = new Error('Nenhuma chave de IA configurada. Configure MODEL_API_KEY (Meta), OPENAI_API_KEY, ANTHROPIC_API_KEY ou GEMINI_API_KEY nas Environment Variables da Vercel e faça redeploy. Nenhum conteúdo foi gerado.');
    e.code = 'NO_AI_KEY'; throw e;
  }
  let text;
  if (st.textProvider === 'meta') {
    // Meta Model API — OpenAI-compatível (Chat Completions), doc: dev.meta.ai
    const content = [{ type: 'text', text: user }];
    if (imageDataUrl) content.push({ type: 'image_url', image_url: { url: imageDataUrl } });
    const r = await fetch('https://api.meta.ai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.MODEL_API_KEY}` },
      body: JSON.stringify({
        model: st.models.meta,
        messages: [{ role: 'system', content: system }, { role: 'user', content }],
      }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error?.message || `Erro na Meta Model API (${r.status})`);
    text = d.choices?.[0]?.message?.content;
  } else if (st.textProvider === 'openai') {
    const content = [{ type: 'text', text: user }];
    if (imageDataUrl) content.push({ type: 'image_url', image_url: { url: imageDataUrl } });
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
      body: JSON.stringify({
        model: st.models.openai, response_format: { type: 'json_object' },
        messages: [{ role: 'system', content: system }, { role: 'user', content }],
      }),
    });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error?.message || 'Erro na OpenAI');
    text = d.choices?.[0]?.message?.content;
  } else if (st.textProvider === 'anthropic') {
    const content = [{ type: 'text', text: user }];
    if (imageDataUrl) {
      const m = imageDataUrl.match(/^data:([^;]+);base64,(.*)$/);
      if (m) content.unshift({ type: 'image', source: { type: 'base64', media_type: m[1], data: m[2] } });
    }
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: st.models.anthropic, max_tokens: 8192, system, messages: [{ role: 'user', content }] }),
    });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error?.message || 'Erro na Anthropic');
    text = (d.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n');
  } else {
    const parts = [{ text: user }];
    if (imageDataUrl) {
      const m = imageDataUrl.match(/^data:([^;]+);base64,(.*)$/);
      if (m) parts.unshift({ inline_data: { mime_type: m[1], data: m[2] } });
    }
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${st.models.gemini}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts }],
        generationConfig: { responseMimeType: 'application/json' },
      }),
    });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error?.message || 'Erro no Gemini');
    text = (d.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('\n');
  }
  return extractJson(text);
}

export async function generateImage(prompt, { size = '1024x1024', referenceDataUrl } = {}) {
  const st = providerStatus();
  if (!st.imageProvider) {
    const e = new Error((st.textProvider === 'anthropic' || st.textProvider === 'meta')
      ? 'A chave configurada gera texto, mas não imagem. Para logos/banners/capas gerados por IA, adicione OPENAI_API_KEY ou GEMINI_API_KEY. Enquanto isso o sistema compõe a identidade em SVG com a paleta do design system.'
      : 'Nenhuma chave de imagem configurada (OPENAI_API_KEY ou GEMINI_API_KEY).');
    e.code = 'NO_IMAGE_KEY'; throw e;
  }
  if (st.imageProvider === 'openai') {
    let r;
    if (referenceDataUrl) {
      const m = referenceDataUrl.match(/^data:([^;]+);base64,(.*)$/);
      const form = new FormData();
      form.append('model', st.models.openaiImage);
      form.append('prompt', prompt);
      form.append('size', size === '1640x720' ? '1536x1024' : '1024x1024');
      if (m) form.append('image', new Blob([Buffer.from(m[2], 'base64')], { type: m[1] }), 'logo-original.png');
      r = await fetch('https://api.openai.com/v1/images/edits', {
        method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` }, body: form,
      });
    } else {
      r = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
        body: JSON.stringify({ model: st.models.openaiImage, prompt, size: size === '1640x720' ? '1536x1024' : '1024x1024' }),
      });
    }
    const d = await r.json();
    if (!r.ok) throw new Error(d.error?.message || 'Erro ao gerar imagem na OpenAI');
    const b64 = d.data?.[0]?.b64_json;
    if (!b64) throw new Error('A OpenAI não retornou a imagem.');
    return `data:image/png;base64,${b64}`;
  }
  // Gemini image
  const parts = [{ text: prompt }];
  if (referenceDataUrl) {
    const m = referenceDataUrl.match(/^data:([^;]+);base64,(.*)$/);
    if (m) parts.unshift({ inline_data: { mime_type: m[1], data: m[2] } });
  }
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${st.models.geminiImage}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
    body: JSON.stringify({ contents: [{ role: 'user', parts }] }),
  });
  const d = await r.json();
  if (!r.ok) throw new Error(d.error?.message || 'Erro ao gerar imagem no Gemini');
  const img = (d.candidates?.[0]?.content?.parts || []).find(p => p.inline_data || p.inlineData);
  const data = img?.inline_data?.data || img?.inlineData?.data;
  const mime = img?.inline_data?.mime_type || img?.inlineData?.mimeType || 'image/png';
  if (!data) throw new Error('O Gemini não retornou a imagem.');
  return `data:${mime};base64,${data}`;
}
