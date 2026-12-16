// Agente de IA embutido — STACK GRATUITA por padrão (decisão do João, 16/12/2026).
// Texto GRÁTIS, com fallback automático nesta ordem: Groq free (GPT-OSS 120B texto /
//   Qwen 3.8 27B visão; limites da doc oficial: 10 RPM, 100 RPD, 8K TPM, 200K TPD)
//   > OpenRouter modelos :free (20 RPM, 50/dia sem compra) > Gemini Flash free tier
//   (quando o projeto Google permitir; limites por projeto no AI Studio).
// Pagos (Together/OpenAI/Anthropic/Meta) NUNCA entram sozinhos: só com AI_PROVIDER forçado.
// Imagem GRÁTIS: SVG composto limpo (padrão, sem marca d'água) ou Pollinations Classic
//   sem chave via IMAGE_PROVIDER=pollinations (1 imagem/45s por IP, até 768px, COM logo
//   da Pollinations, sem garantia — ressalva na tela). Fal/Replicate/GPT-Image/Gemini
//   imagem são pagos e só com IMAGE_PROVIDER forçado.
// Instagram GRÁTIS: consulta pública + campo manual; Apify (US$5/mês de crédito free)
//   se APIFY_TOKEN existir; RapidAPI só com INSTAGRAM_PROVIDER=rapidapi.

const TEXT_KEYS = {
  groq: 'GROQ_API_KEY', together: 'TOGETHER_API_KEY', openrouter: 'OPENROUTER_API_KEY',
  gemini: 'GEMINI_API_KEY', openai: 'OPENAI_API_KEY', anthropic: 'ANTHROPIC_API_KEY', meta: 'MODEL_API_KEY',
};
const FREE_TEXT_ORDER = ['groq', 'openrouter', 'gemini'];
const FREE_VISION_ORDER = ['groq', 'gemini', 'openrouter'];
// Visão gratuita: Qwen 3.8 27B na Groq e Gemini Flash leem logo/fotos.
const OPENAI_COMPAT = {
  groq: { url: 'https://api.groq.com/openai/v1/chat/completions', key: 'GROQ_API_KEY', json: true },
  together: { url: 'https://api.together.xyz/v1/chat/completions', key: 'TOGETHER_API_KEY', json: true },
  openrouter: { url: 'https://openrouter.ai/api/v1/chat/completions', key: 'OPENROUTER_API_KEY', json: false },
  meta: { url: 'https://api.meta.ai/v1/chat/completions', key: 'MODEL_API_KEY', json: false },
  openai: { url: 'https://api.openai.com/v1/chat/completions', key: 'OPENAI_API_KEY', json: true },
};
function textProviders({ needsVision = false } = {}) {
  const forced = (process.env.AI_PROVIDER || '').toLowerCase();
  if (TEXT_KEYS[forced] && process.env[TEXT_KEYS[forced]]) return [forced];
  const order = needsVision ? FREE_VISION_ORDER : FREE_TEXT_ORDER;
  return order.filter(name => process.env[TEXT_KEYS[name]]);
}
function pickTextProvider(opts) { return textProviders(opts)[0] || null; }
function pickImageProvider() {
  const forced = (process.env.IMAGE_PROVIDER || '').toLowerCase();
  if (forced === 'pollinations' || forced === 'svg') return forced;
  const keys = { fal: 'FAL_KEY', replicate: 'REPLICATE_API_TOKEN', openai: 'OPENAI_API_KEY', gemini: 'GEMINI_API_KEY' };
  if (keys[forced] && process.env[keys[forced]]) return forced;
  return 'svg'; // grátis e limpo por padrão; pago nunca entra sozinho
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
    instagramProvider: (process.env.INSTAGRAM_PROVIDER || '').toLowerCase() === 'rapidapi' && process.env.RAPIDAPI_KEY ? 'rapidapi'
      : process.env.APIFY_TOKEN ? 'apify' : 'publico',
    models: {
      groq: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
      groqVision: process.env.GROQ_VISION_MODEL || 'qwen/qwen3.8-27b',
      together: process.env.TOGETHER_MODEL || 'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8',
      openrouter: process.env.OPENROUTER_MODEL || 'openrouter/free',
      gemini: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
      geminiImage: process.env.GEMINI_IMAGE_MODEL || 'gemini-2.5-flash-image',
      openai: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      openaiImage: process.env.OPENAI_IMAGE_MODEL || 'gpt-image-1',
      anthropic: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-5',
      meta: process.env.MODEL_API_MODEL || 'muse-wonder-1.0',
      falImage: process.env.FAL_IMAGE_MODEL || 'fal-ai/flux/schnell',
      replicateImage: process.env.REPLICATE_IMAGE_MODEL || 'black-forest-labs/flux-schnell',
    },
    stack: 'gratuita',
    costs: {
      texto: 'GRÁTIS: Groq free (10 RPM, 100/dia, 8K tokens/min, 200K/dia) → OpenRouter :free (20 RPM, 50/dia) → Gemini Flash free tier (limite por projeto). Pagos só com AI_PROVIDER forçado.',
      imagem: 'GRÁTIS: SVG composto limpo (padrão) ou Pollinations sem chave (1/45s, até 768px, com marca). Pagos só com IMAGE_PROVIDER forçado.',
      instagram: 'GRÁTIS: consulta pública + manual; Apify US$5/mês de crédito free se houver token.',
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
  const providers = textProviders({ needsVision: !!imageDataUrl });
  if (!providers.length) {
    const e = new Error('Nenhuma chave gratuita configurada. Pegue GROQ_API_KEY grátis em console.groq.com (recomendado) ou OPENROUTER_API_KEY em openrouter.ai, coloque nas Environment Variables da Vercel e faça redeploy. Nenhum conteúdo foi gerado.');
    e.code = 'NO_AI_KEY'; throw e;
  }
  let lastErr;
  for (const provider of providers) {
    try { return await generateJsonWith(provider, system, user, imageDataUrl); }
    catch (e) { lastErr = e; }
  }
  throw new Error(`Provedores gratuitos indisponíveis agora (${providers.join(', ')}). Último erro: ${lastErr?.message || 'desconhecido'}. Limite diário/minuto do free tier é a causa comum — tente em alguns minutos.`);
}

async function generateJsonWith(provider, system, user, imageDataUrl) {
  const st = providerStatus();
  let text;
  if (OPENAI_COMPAT[provider]) {
    const cfg = OPENAI_COMPAT[provider];
    const content = [{ type: 'text', text: user }];
    if (imageDataUrl) content.push({ type: 'image_url', image_url: { url: imageDataUrl } });
    const body = { model: provider === 'groq' && imageDataUrl ? st.models.groqVision : st.models[provider], messages: [{ role: 'system', content: system }, { role: 'user', content }] };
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
  if (st.imageProvider === 'svg') {
    const e = new Error('Modo gratuito: identidade composta em SVG limpo com a paleta (sem marca d\'água). Pollinations grátis é opcional via IMAGE_PROVIDER=pollinations, mas tem marca e limite de 1 imagem a cada 45s.');
    e.code = 'NO_IMAGE_KEY'; throw e;
  }
  if (st.imageProvider === 'pollinations') {
    const [w, h] = size === '1640x720' ? [768, 337] : [768, 768];
    const seed = Math.floor(Math.random() * 100000);
    const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt.slice(0, 1500))}?width=${w}&height=${h}&seed=${seed}&safe=true`;
    const r = await fetch(url);
    if (!r.ok) throw new Error(`Pollinations grátis indisponível/limite (HTTP ${r.status}; 1 imagem a cada 45s por IP). Identidade composta em SVG.`);
    const buf = Buffer.from(await r.arrayBuffer());
    return `data:${r.headers.get('content-type') || 'image/jpeg'};base64,${buf.toString('base64')}`;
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
