// Agente de IA embutido — Diretrizes de Arquitetura e Custos MVM.
// Texto (barato primeiro): Groq > Together > OpenRouter (Llama 4, US$0,10–0,60/M tokens)
//   > Gemini 2.5 Flash / GPT-4o mini (visão da logo/fotos) > Anthropic > Meta Muse Wonder
//   por último (US$4/M entrada, US$20/M saída — opção, não padrão).
// AI_PROVIDER força um provedor se a chave dele existir.
// Imagem dedicada: Fal.ai Flux Schnell > Replicate Flux Schnell > GPT-Image > Imagen/Gemini.
//   Sem nenhuma: SVG composto com aviso (na tela).
// Instagram (dados): Apify > RapidAPI > consulta pública > campo manual. Ver app/api/instagram.

const TEXT_KEYS = {
  groq: 'GROQ_API_KEY', together: 'TOGETHER_API_KEY', openrouter: 'OPENROUTER_API_KEY',
  gemini: 'GEMINI_API_KEY', openai: 'OPENAI_API_KEY', anthropic: 'ANTHROPIC_API_KEY', meta: 'MODEL_API_KEY',
};
const TEXT_ORDER = ['groq', 'together', 'openrouter', 'gemini', 'openai', 'anthropic', 'meta'];
// Provedores cujo modelo padrão lê imagem (logo atual/fotos)
const VISION = new Set(['groq', 'together', 'openrouter', 'gemini', 'openai', 'anthropic', 'meta']);
const OPENAI_COMPAT = {
  groq: { url: 'https://api.groq.com/openai/v1/chat/completions', key: 'GROQ_API_KEY', json: true },
  together: { url: 'https://api.together.xyz/v1/chat/completions', key: 'TOGETHER_API_KEY', json: true },
  openrouter: { url: 'https://openrouter.ai/api/v1/chat/completions', key: 'OPENROUTER_API_KEY', json: true },
  meta: { url: 'https://api.meta.ai/v1/chat/completions', key: 'MODEL_API_KEY', json: false },
  openai: { url: 'https://api.openai.com/v1/chat/completions', key: 'OPENAI_API_KEY', json: true },
};
function pickTextProvider({ needsVision = false } = {}) {
  const forced = (process.env.AI_PROVIDER || '').toLowerCase();
  if (TEXT_KEYS[forced] && process.env[TEXT_KEYS[forced]]) return forced;
  const order = needsVision ? TEXT_ORDER.filter(n => VISION.has(n)) : TEXT_ORDER;
  for (const name of order) if (process.env[TEXT_KEYS[name]]) return name;
  return null;
}
function pickImageProvider() {
  const forced = (process.env.IMAGE_PROVIDER || '').toLowerCase();
  const keys = { fal: 'FAL_KEY', replicate: 'REPLICATE_API_TOKEN', openai: 'OPENAI_API_KEY', gemini: 'GEMINI_API_KEY' };
  if (keys[forced] && process.env[keys[forced]]) return forced;
  for (const name of ['fal', 'replicate', 'openai', 'gemini']) if (process.env[keys[name]]) return name;
  return null;
}
export function providerStatus() {
  return {
    groq: !!process.env.GROQ_API_KEY,
    together: !!process.env.TOGETHER_API_KEY,
    openrouter: !!process.env.OPENROUTER_API_KEY,
    gemini: !!process.env.GEMINI_API_KEY,
    openai: !!process.env.OPENAI_API_KEY,
    anthropic: !!process.env.ANTHROPIC_API_KEY,
    meta: !!process.env.MODEL_API_KEY,
    fal: !!process.env.FAL_KEY,
    replicate: !!process.env.REPLICATE_API_TOKEN,
    apify: !!process.env.APIFY_TOKEN,
    rapidapi: !!process.env.RAPIDAPI_KEY,
    database: !!process.env.DATABASE_URL,
    textProvider: pickTextProvider(),
    visionProvider: pickTextProvider({ needsVision: true }),
    imageProvider: pickImageProvider(),
    instagramProvider: process.env.APIFY_TOKEN ? 'apify'
      : (process.env.RAPIDAPI_KEY && process.env.RAPIDAPI_INSTAGRAM_HOST) ? 'rapidapi' : 'publico',
    models: {
      groq: process.env.GROQ_MODEL || 'meta-llama/llama-4-maverick-17b-128e-instruct',
      together: process.env.TOGETHER_MODEL || 'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8',
      openrouter: process.env.OPENROUTER_MODEL || 'meta-llama/llama-4-maverick',
      gemini: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
      geminiImage: process.env.GEMINI_IMAGE_MODEL || 'gemini-2.5-flash-image',
      openai: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      openaiImage: process.env.OPENAI_IMAGE_MODEL || 'gpt-image-1',
      anthropic: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-5',
      meta: process.env.MODEL_API_MODEL || 'muse-wonder-1.0',
      falImage: process.env.FAL_IMAGE_MODEL || 'fal-ai/flux/schnell',
      replicateImage: process.env.REPLICATE_IMAGE_MODEL || 'black-forest-labs/flux-schnell',
    },
    costs: {
      texto: 'Groq/Together/OpenRouter (Llama 4): ~US$0,10–0,60 por milhão de tokens · Gemini 2.5 Flash / GPT-4o mini: faixa barata com visão · Meta Muse Wonder: US$4/M entrada e US$20/M saída (último recurso)',
      imagem: 'Flux Schnell (Fal.ai/Replicate): ~US$0,003–0,025 por imagem · GPT-Image/Imagen: ~US$0,03–0,04 por imagem',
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
  const provider = imageDataUrl ? st.visionProvider : st.textProvider;
  if (!provider) {
    const e = new Error('Nenhuma chave de IA configurada. Configure GROQ_API_KEY, TOGETHER_API_KEY, OPENROUTER_API_KEY, GEMINI_API_KEY, OPENAI_API_KEY, ANTHROPIC_API_KEY ou MODEL_API_KEY nas Environment Variables da Vercel e faça redeploy. Nenhum conteúdo foi gerado.');
    e.code = 'NO_AI_KEY'; throw e;
  }
  let text;
  if (OPENAI_COMPAT[provider]) {
    const cfg = OPENAI_COMPAT[provider];
    const content = [{ type: 'text', text: user }];
    if (imageDataUrl) content.push({ type: 'image_url', image_url: { url: imageDataUrl } });
    const body = { model: st.models[provider], messages: [{ role: 'system', content: system }, { role: 'user', content }] };
    if (cfg.json) body.response_format = { type: 'json_object' };
    const r = await fetch(cfg.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env[cfg.key]}` },
      body: JSON.stringify(body),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error?.message || `Erro no provedor ${provider} (${r.status})`);
    text = d.choices?.[0]?.message?.content;
  } else if (provider === 'anthropic') {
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
    const e = new Error((provider === 'anthropic' || st.textProvider === 'meta')
      ? 'A chave configurada gera texto, mas não imagem. Para logos/banners/capas gerados por IA, adicione OPENAI_API_KEY ou GEMINI_API_KEY. Enquanto isso o sistema compõe a identidade em SVG com a paleta do design system.'
      : 'Nenhuma chave de imagem configurada (OPENAI_API_KEY ou GEMINI_API_KEY).');
    e.code = 'NO_IMAGE_KEY'; throw e;
  }
  if (st.imageProvider === 'fal') {
    const r = await fetch(`https://fal.run/${st.models.falImage}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Key ${process.env.FAL_KEY}` },
      body: JSON.stringify({ prompt, image_size: size === '1640x720' ? 'landscape_16_9' : 'square_hd', num_images: 1, output_format: 'png' }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.detail?.[0]?.msg || d.detail || `Erro no Fal.ai (${r.status})`);
    const url = d.images?.[0]?.url;
    if (!url) throw new Error('O Fal.ai não retornou a imagem.');
    const img = await fetch(url);
    const buf = Buffer.from(await img.arrayBuffer());
    return `data:${img.headers.get('content-type') || 'image/png'};base64,${buf.toString('base64')}`;
  }
  if (st.imageProvider === 'replicate') {
    const r = await fetch(`https://api.replicate.com/v1/models/${st.models.replicateImage}/predictions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.REPLICATE_API_TOKEN}`, Prefer: 'wait' },
      body: JSON.stringify({ input: { prompt, aspect_ratio: size === '1640x720' ? '16:9' : '1:1', output_format: 'png', num_outputs: 1 } }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.detail || `Erro no Replicate (${r.status})`);
    const url = Array.isArray(d.output) ? d.output[0] : d.output;
    if (!url) throw new Error('O Replicate não retornou a imagem.');
    const img = await fetch(url);
    const buf = Buffer.from(await img.arrayBuffer());
    return `data:${img.headers.get('content-type') || 'image/png'};base64,${buf.toString('base64')}`;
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
