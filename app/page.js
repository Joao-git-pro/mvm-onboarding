'use client';
import { useEffect, useRef, useState } from 'react';

const STEPS = [
  ['diagnostico', 'Diagnóstico + design system'],
  ['identidade', '3 pacotes de identidade (logos, capas, banners)'],
  ['bios', 'Bios e textos de conversão'],
  ['conteudo', 'Calendário 30 dias, vitrine e Stories'],
  ['roteiros', '6 roteiros Loja POP'],
  ['campanha', 'Campanha CMO + remarketing + WhatsApp'],
];
const SEGMENTS = ['Calçados', 'Moda feminina', 'Moda masculina', 'Moda infantil', 'Beleza e cosméticos', 'Eletrônicos', 'Móveis e decoração', 'Alimentos', 'Suplementos', 'Pet shop', 'Papelaria', 'Outro'];
const OBJECTIVES = [['vendas_whatsapp', 'Vendas no WhatsApp'], ['vendas_loja', 'Vendas na loja física'], ['seguidores', 'Crescer seguidores'], ['lancamento', 'Lançamento de loja/produto']];

const initials = n => (n || 'M').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('') || 'M';
const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
const fmtDate = iso => iso ? new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : '—';
const fmtDay = iso => iso ? new Date(iso + 'T12:00:00').toLocaleDateString('pt-BR') : '';
const parseHighlights = text => (text || '').split(/[\n,;]/).map(s => s.trim()).filter(Boolean);

function highlightList(client) {
  const real = parseHighlights(client.highlights);
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const has = keys => real.some(h => keys.some(k => norm(h).includes(k)));
  const list = [...real];
  if (!has(['depoimento', 'feedback', 'avaliac', 'clientes'])) list.push('Depoimentos');
  if (!has(['envio', 'entrega', 'frete'])) list.push('Envios');
  return list;
}
function paletteOf(plan, i) {
  const base = [['#0b3d2e', '#d4af37', '#ffffff'], ['#111827', '#f59e0b', '#ffffff'], ['#3b0764', '#e879f9', '#ffffff']];
  const p = plan?.stages?.diagnostico?.designSystem?.paleta;
  if (p?.length >= 3) {
    const hex = papel => p.find(x => (x.papel || '').toLowerCase().includes(papel))?.hex;
    const bg = hex('prim') || p[0].hex, ac = hex('acento') || hex('secund') || p[1].hex, fg = hex('texto') || '#ffffff';
    return [[bg, ac, fg], [ac, bg, fg], ['#0f1115', ac, '#ffffff']][i] || base[i];
  }
  return base[i];
}
function logoSvg(name, i, plan) {
  const [bg, ac, fg] = paletteOf(plan, i);
  const shapes = [
    `<circle cx="512" cy="420" r="235" fill="none" stroke="${ac}" stroke-width="16"/><circle cx="512" cy="420" r="205" fill="none" stroke="${ac}" stroke-width="3" opacity=".55"/>`,
    `<rect x="292" y="200" width="440" height="440" rx="90" fill="none" stroke="${ac}" stroke-width="16"/>`,
    `<path d="M512 185 L735 610 L289 610 Z" fill="none" stroke="${ac}" stroke-width="16" stroke-linejoin="round"/>`,
  ];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="1024" height="1024" fill="${bg}"/>${shapes[i]}<text x="512" y="${i === 2 ? 545 : 505}" font-family="Georgia,serif" font-size="215" fill="${fg}" text-anchor="middle">${initials(name)}</text><text x="512" y="795" font-family="Arial,sans-serif" font-weight="bold" font-size="66" letter-spacing="7" fill="${fg}" text-anchor="middle">${esc(name.toUpperCase())}</text><line x1="362" y1="845" x2="662" y2="845" stroke="${ac}" stroke-width="5"/></svg>`;
}
function bannerSvg(name, i, plan) {
  const [bg, ac, fg] = paletteOf(plan, i);
  const f = plan?.stages?.diagnostico?.designSystem?.bannerFrases || {};
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1640" height="720"><rect width="1640" height="720" fill="${bg}"/><circle cx="150" cy="90" r="260" fill="${ac}" opacity=".14"/><circle cx="1520" cy="660" r="300" fill="${ac}" opacity=".14"/><circle cx="820" cy="215" r="105" fill="none" stroke="${ac}" stroke-width="10"/><text x="820" y="262" font-family="Georgia,serif" font-size="105" fill="${fg}" text-anchor="middle">${initials(name)}</text><text x="820" y="440" font-family="Arial,sans-serif" font-weight="bold" font-size="76" letter-spacing="6" fill="${fg}" text-anchor="middle">${esc(name.toUpperCase())}</text><text x="820" y="525" font-family="Arial,sans-serif" font-size="42" fill="${fg}" opacity=".92" text-anchor="middle">${esc(f.headline || '')}</text><text x="820" y="600" font-family="Arial,sans-serif" font-size="34" fill="${ac}" text-anchor="middle">${esc(f.cta || '')}</text></svg>`;
}
function coverSvg(title, i, plan) {
  const [bg, ac, fg] = paletteOf(plan, i);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${bg}"/><circle cx="256" cy="256" r="218" fill="none" stroke="${ac}" stroke-width="9"/><circle cx="256" cy="256" r="188" fill="none" stroke="${ac}" stroke-width="2" opacity=".5"/><text x="256" y="300" font-family="Georgia,serif" font-size="118" fill="${fg}" text-anchor="middle">${initials(title)}</text></svg>`;
}
function download(name, href) { const a = document.createElement('a'); a.href = href; a.download = name; a.click(); }
const downloadSvg = (name, svg) => download(name, URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })));
async function composePng({ bgDataUrl, svgFallback, w, h, title, subtitle, cta, palette }) {
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d'); const [bg, ac, fg] = palette;
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  const src = bgDataUrl || ('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgFallback));
  await new Promise(res => {
    const img = new Image();
    img.onload = () => {
      if (bgDataUrl) {
        const s = Math.max(w / img.width, h / img.height);
        ctx.drawImage(img, (w - img.width * s) / 2, (h - img.height * s) / 2, img.width * s, img.height * s);
        ctx.fillStyle = 'rgba(0,0,0,.38)'; ctx.fillRect(0, 0, w, h);
      } else ctx.drawImage(img, 0, 0, w, h);
      res();
    };
    img.onerror = res; img.src = src;
  });
  if (bgDataUrl && title) {
    ctx.textAlign = 'center'; ctx.fillStyle = fg;
    ctx.font = `bold ${Math.round(w * 0.052)}px Arial`; ctx.fillText(title.toUpperCase(), w / 2, h * 0.58);
    if (subtitle) { ctx.font = `${Math.round(w * 0.028)}px Arial`; ctx.fillText(subtitle, w / 2, h * 0.70); }
    if (cta) { ctx.font = `bold ${Math.round(w * 0.024)}px Arial`; ctx.fillStyle = ac; ctx.fillText(cta, w / 2, h * 0.81); }
  }
  return canvas.toDataURL('image/png');
}

export default function Page() {
  const [view, setView] = useState('novo');
  const [clients, setClients] = useState([]);
  const [selId, setSelId] = useState(null);
  const [health, setHealth] = useState(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState('');
  const [tab, setTab] = useState('diagnostico');
  const [form, setForm] = useState({ name: '', type: 'varejo', cep: '', city: '', state: '', neighborhood: '', segment: 'Calçados', instagram: '', facebook: '', objective: 'vendas_whatsapp', budget: '', whatsapp: '', notes: '', highlights: '', logoDataUrl: '', logoName: '', productPhotos: [] });
  const [ig, setIg] = useState(null);
  const [igError, setIgError] = useState('');
  const [scriptNote, setScriptNote] = useState({});
  const clientsRef = useRef([]); clientsRef.current = clients;
  const sel = clients.find(c => c.id === selId) || null;

  useEffect(() => {
    try { setClients(JSON.parse(localStorage.getItem('mvm-clients-v2') || '[]')); } catch {}
    fetch('/api/health').then(r => r.json()).then(async h => {
      setHealth(h);
      try {
        const r = await fetch('/api/clients'); const d = await r.json();
        if (d.clients?.length) {
          const local = clientsRef.current;
          const deleted = new Set(JSON.parse(localStorage.getItem('mvm-deleted-v1') || '[]').map(String));
          const localIds = new Set(local.map(c => String(c.id)));
          const merged = [...local, ...d.clients.filter(c => !localIds.has(String(c.id)) && !deleted.has(String(c.id)))];
          setClients(merged); clientsRef.current = merged;
          try { localStorage.setItem('mvm-clients-v2', JSON.stringify(merged)); } catch {}
        }
      } catch {}
    }).catch(() => {});
  }, []);

  function persist(list) {
    setClients(list); clientsRef.current = list;
    try { localStorage.setItem('mvm-clients-v2', JSON.stringify(list)); }
    catch { setMsg('Atenção: o navegador ficou sem espaço para salvar imagens grandes. Configure DATABASE_URL para persistir no banco.'); }
  }
  function saveClient(client) {
    const list = clientsRef.current.some(c => c.id === client.id)
      ? clientsRef.current.map(c => c.id === client.id ? client : c)
      : [client, ...clientsRef.current];
    persist(list);
    if (health?.database) fetch('/api/clients', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(client) }).catch(() => {});
    return client;
  }
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  async function cepLookup() {
    if (form.cep.replace(/\D/g, '').length !== 8) return setMsg('Digite o CEP com 8 números.');
    setBusy('cep');
    const r = await fetch('/api/cep?cep=' + form.cep); const d = await r.json(); setBusy('');
    if (d.error) return setMsg(d.error);
    setForm(f => ({ ...f, city: d.localidade, state: d.uf, neighborhood: d.bairro || '' }));
    setMsg(`CEP localizado: ${d.bairro ? d.bairro + ', ' : ''}${d.localidade}/${d.uf}`);
  }
  async function igLookup(handle) {
    const h = (handle || form.instagram).replace('@', '').trim();
    if (!h) return setMsg('Informe o @ do Instagram.');
    setBusy('ig'); setIgError('');
    const r = await fetch('/api/instagram?username=' + encodeURIComponent(h));
    const d = await r.json(); setBusy('');
    if (d.error) { setIg(null); setIgError(d.error); return null; }
    setIg(d);
    setMsg(`Instagram consultado: @${d.username} · ${Number(d.followers || 0).toLocaleString('pt-BR')} seguidores · ${d.postsCount} posts`);
    return d;
  }
  function readFiles(files, cb) {
    [...files].slice(0, 6).forEach(file => {
      const reader = new FileReader();
      reader.onload = () => cb(reader.result, file.name);
      reader.readAsDataURL(file);
    });
  }
  function register(e) {
    e.preventDefault();
    if (!form.name.trim() || !form.instagram.trim()) return setMsg('Nome da loja e Instagram são obrigatórios.');
    const client = { ...form, id: Date.now(), instagram: form.instagram.replace('@', '').trim(), instagramData: ig, igError: igError || null, createdAt: new Date().toISOString(), plan: null };
    saveClient(client); setSelId(client.id); setView('cliente'); setTab('gerar');
    setMsg('Cliente cadastrado. Agora gere o plano completo.');
  }
  async function callStage(stage, client, extra = {}) {
    const r = await fetch('/api/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ stage, client, extra }) });
    const d = await r.json();
    if (d.error) throw new Error(d.error);
    return d.data;
  }
  async function callImage(kind, client, direction, index, title) {
    const r = await fetch('/api/image', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind, client, direction, index, title }) });
    const d = await r.json();
    if (d.error) throw new Error(d.error);
    return d.dataUrl;
  }
  async function generateIdentity(client, plan) {
    const ds = plan.stages.diagnostico?.designSystem;
    const directions = ds?.direcoes?.length === 3 ? ds.direcoes : [
      { nome: 'Evolução fiel', conceito: 'Mesma identidade da logo atual, refinada' },
      { nome: 'Monograma tipográfico', conceito: 'Iniciais da loja em tipografia premium' },
      { nome: 'Símbolo abstrato', conceito: 'Símbolo novo e memorável do segmento' },
    ];
    const titles = highlightList(client);
    const packages = []; let imageError = null;
    for (let i = 0; i < 3; i++) {
      const pkg = { direction: directions[i], logoAi: null, bannerAi: null, coversAi: {} };
      if (health?.imageProvider) {
        try { pkg.logoAi = await callImage('logo', client, directions[i], i); } catch (e) { imageError = e.message; }
        try { pkg.bannerAi = await callImage('banner', client, directions[i], i); } catch (e) { imageError = e.message; }
        for (const t of titles) {
          try { pkg.coversAi[t] = await callImage('cover', client, directions[i], i, t); }
          catch (e) { imageError = e.message; break; }
        }
      }
      packages.push(pkg); plan.packages = [...packages];
      saveClient({ ...client, plan: { ...plan } });
    }
    plan.imageError = imageError; plan.highlightTitles = titles;
    return plan;
  }
  async function generatePlan(client, { restart = false } = {}) {
    if (!health?.textProvider) { setView('config'); return setMsg('Configure uma chave de IA para gerar o plano — veja a tela de Configuração.'); }
    let current = { ...client };
    const consulted = current.instagramData?.consultedAt;
    if (!consulted || Date.now() - new Date(consulted).getTime() > 24 * 3600 * 1000) {
      const fresh = await igLookup(current.instagram);
      if (fresh) current = { ...current, instagramData: fresh, igError: null };
    }
    const extraScripts = current.plan?.extraScripts || [];
    let plan = restart || !current.plan
      ? { stages: {}, packages: [], steps: {}, generatedAt: new Date().toISOString(), extraScripts }
      : { ...current.plan, stages: { ...current.plan.stages }, steps: { ...current.plan.steps } };
    current = saveClient({ ...current, plan });
    for (const [stage, label] of STEPS) {
      if (plan.steps[stage] === 'pronto' && !restart) continue;
      setBusy(stage); plan.steps[stage] = 'gerando';
      current = saveClient({ ...current, plan: { ...plan } });
      try {
        if (stage === 'identidade') plan = await generateIdentity(current, plan);
        else plan.stages[stage] = await callStage(stage, current, { designSystem: plan.stages.diagnostico?.designSystem });
        plan.steps[stage] = 'pronto'; delete plan.error;
      } catch (e) {
        plan.steps[stage] = 'erro'; plan.error = `${label}: ${e.message}`;
        saveClient({ ...current, plan: { ...plan } }); setBusy('');
        return setMsg(`A geração parou em "${label}". O progresso ficou salvo — corrija e clique em Continuar geração. Detalhe: ${e.message}`);
      }
      current = saveClient({ ...current, plan: { ...plan } });
    }
    setBusy(''); setTab('diagnostico');
    setMsg('Plano completo gerado no padrão MVM.');
  }
  async function addScript(client) {
    setBusy('roteiroExtra');
    try {
      const titles = [...(client.plan.stages.roteiros?.roteiros || []), ...(client.plan.extraScripts || [])].map(r => r.titulo);
      const d = await callStage('roteiroExtra', client, { existingTitles: titles });
      saveClient({ ...client, plan: { ...client.plan, extraScripts: [...(client.plan.extraScripts || []), d.roteiro] } });
      setMsg('Roteiro extra gerado.');
    } catch (e) { setMsg(e.message); }
    setBusy('');
  }
  async function regenScript(client, index, isExtra) {
    const note = scriptNote[(isExtra ? 'x' : 'r') + index];
    if (!note?.trim()) return setMsg('Escreva o que mudar nesse roteiro e aperte Enter.');
    setBusy('regen' + index);
    try {
      const current = isExtra ? client.plan.extraScripts[index] : client.plan.stages.roteiros.roteiros[index];
      const d = await callStage('roteiroExtra', client, { alteracao: note, current });
      const plan = { ...client.plan, stages: { ...client.plan.stages }, extraScripts: [...(client.plan.extraScripts || [])] };
      if (isExtra) plan.extraScripts[index] = d.roteiro;
      else plan.stages.roteiros = { roteiros: plan.stages.roteiros.roteiros.map((r, i) => i === index ? d.roteiro : r) };
      saveClient({ ...client, plan }); setMsg('Roteiro refeito com a alteração.');
    } catch (e) { setMsg(e.message); }
    setBusy('');
  }

  function startEdit(client) {
    setForm({ name: '', type: 'varejo', cep: '', city: '', state: '', neighborhood: '', segment: 'Calçados', instagram: '', facebook: '', objective: 'vendas_whatsapp', budget: '', whatsapp: '', notes: '', highlights: '', logoDataUrl: '', logoName: '', productPhotos: [], ...client });
    setIg(client.instagramData || null); setIgError(client.igError || '');
    setSelId(client.id); setView('editar');
  }
  function saveEdit(e) {
    e.preventDefault();
    if (!form.name.trim() || !form.instagram.trim()) return setMsg('Nome da loja e Instagram são obrigatórios.');
    const updated = { ...sel, ...form, id: sel.id, plan: sel.plan, createdAt: sel.createdAt,
      instagram: form.instagram.replace('@', '').trim(),
      instagramData: ig && ig.username === form.instagram.replace('@', '').trim() ? ig : (form.instagram.replace('@','').trim() === sel.instagram ? sel.instagramData : null),
      igError: igError || null, editedAt: new Date().toISOString() };
    saveClient(updated); setView('cliente');
    setMsg('Cadastro atualizado. Regere o plano inteiro ou as etapas que quiser a partir do cadastro editado.');
  }
  function deleteClient(client) {
    if (!window.confirm(`Excluir ${client.name} e todo o plano gerado? Isso não tem volta.`)) return;
    const deleted = new Set(JSON.parse(localStorage.getItem('mvm-deleted-v1') || '[]').map(String));
    deleted.add(String(client.id));
    try { localStorage.setItem('mvm-deleted-v1', JSON.stringify([...deleted])); } catch {}
    persist(clientsRef.current.filter(c => c.id !== client.id));
    if (health?.database) fetch('/api/clients?id=' + encodeURIComponent(client.id), { method: 'DELETE' }).catch(() => {});
    setSelId(null); setView('clientes'); setMsg(`Cliente ${client.name} excluído.`);
  }
  async function reconsult(client) {
    const fresh = await igLookup(client.instagram);
    if (fresh) { saveClient({ ...client, instagramData: fresh, igError: null }); setMsg(`Instagram reconsultado: @${fresh.username} · ${Number(fresh.followers || 0).toLocaleString('pt-BR')} seguidores.`); }
    else if (igError) saveClient({ ...client, igError });
  }
  async function regenStage(client, stage) {
    if (!health?.textProvider) { setView('config'); return setMsg('Configure uma chave de IA para regerar — veja a tela de Configuração.'); }
    const label = STEPS.find(([s]) => s === stage)?.[1] || stage;
    let plan2 = client.plan ? { ...client.plan, stages: { ...client.plan.stages }, steps: { ...client.plan.steps } }
      : { stages: {}, packages: [], steps: {}, generatedAt: new Date().toISOString(), extraScripts: [] };
    setBusy(stage); plan2.steps[stage] = 'gerando';
    let current = saveClient({ ...client, plan: plan2 });
    try {
      if (stage === 'identidade') plan2 = await generateIdentity(current, plan2);
      else plan2.stages[stage] = await callStage(stage, current, { designSystem: plan2.stages.diagnostico?.designSystem });
      plan2.steps[stage] = 'pronto'; delete plan2.error;
      saveClient({ ...current, plan: { ...plan2 } });
      setMsg(`Etapa "${label}" regerada a partir do cadastro atual.`);
    } catch (e) {
      plan2.steps[stage] = 'erro'; plan2.error = `${label}: ${e.message}`;
      saveClient({ ...current, plan: { ...plan2 } });
      setMsg(`Falha ao regerar "${label}": ${e.message}`);
    }
    setBusy('');
  }

  const plan = sel?.plan;
  const diag = plan?.stages?.diagnostico;
  const allScripts = [...(plan?.stages?.roteiros?.roteiros || []).map((r, i) => ({ r, i, extra: false })),
                      ...(plan?.extraScripts || []).map((r, i) => ({ r, i, extra: true }))];
  const stepsDone = STEPS.filter(([s]) => plan?.steps?.[s] === 'pronto').length;

  return (
    <div className="shell">
      <aside className="side no-print">
        <div className="brand"><div className="brandMark">M</div><div><strong>MVM</strong><span>Ecossistema de Vendas</span></div></div>
        <nav>
          <button className={view === 'novo' ? 'on' : ''} onClick={() => setView('novo')}>＋ Novo cliente</button>
          <button className={view === 'clientes' || view === 'cliente' ? 'on' : ''} onClick={() => setView('clientes')}>Clientes cadastrados <em>{clients.length}</em></button>
          <button className={view === 'config' ? 'on' : ''} onClick={() => setView('config')}>⚙ Configuração / IA</button>
        </nav>
        <div className="sideStatus">
          <p><i className={health?.textProvider ? 'dot ok' : 'dot bad'} /> Agente de IA: {health ? (health.textProvider || 'sem chave') : '…'}</p>
          <p><i className={health?.imageProvider ? 'dot ok' : 'dot bad'} /> Imagens IA: {health ? (health.imageProvider || 'SVG composto') : '…'}</p>
          <p><i className={health?.database ? 'dot ok' : 'dot warn'} /> Banco: {health ? (health.database ? 'Postgres' : 'navegador') : '…'}</p>
        </div>
      </aside>

      <main className="main no-print">
        {msg && <div className="msg" onClick={() => setMsg('')}>{msg}</div>}
        {!health?.textProvider && health && view !== 'config' && (
          <div className="alert">⚠ Nenhuma chave de IA configurada — cadastro e consulta funcionam, mas a geração do plano precisa de uma chave de IA na Vercel — recomendado <b>GROQ_API_KEY</b> grátis em console.groq.com. <button className="link" onClick={() => setView('config')}>Ver passo a passo</button></div>
        )}

        {view === 'config' && (
          <section className="card">
            <h1>Configuração — stack gratuita de IA</h1>
            <p><b>Recomendação gratuita final:</b> <code>GROQ_API_KEY</code> (texto+visão) + <code>OPENROUTER_API_KEY</code> (reserva :free) + imagem em SVG limpo + Instagram público/manual. Pagos nunca entram sozinhos — só forçando <code>AI_PROVIDER</code>/<code>IMAGE_PROVIDER</code>.</p>
            <h3>1 · Agente de IA (texto) — gratuitos com fallback automático</h3>
            <table className="tbl"><tbody>
              <tr><td><code>GROQ_API_KEY</code></td><td><b>GRÁTIS · recomendado.</b> GPT-OSS 120B (texto) + Qwen 3.8 27B (lê logo/fotos) em console.groq.com, sem cartão. Limites free: 10 req/min, 100/dia, 8K tokens/min, 200K/dia — plano completo usa várias chamadas, então 1–2 clientes/dia com folga</td><td>{health?.groq ? '✅ configurada' : '—'}</td></tr>
              <tr><td><code>OPENROUTER_API_KEY</code></td><td><b>GRÁTIS · reserva.</b> Modelos <code>:free</code> via openrouter/free em openrouter.ai — 20 req/min, 50/dia sem comprar nada; disponibilidade varia</td><td>{health?.openrouter ? '✅ configurada' : '—'}</td></tr>
              <tr><td><code>GEMINI_API_KEY</code></td><td><b>GRÁTIS quando o projeto permite.</b> Gemini Flash free tier com visão; limite por projeto no AI Studio — projeto com billing/sem free tier retorna erro e o sistema cai pra próxima rota</td><td>{health?.gemini ? '✅ configurada' : '—'}</td></tr>
              <tr><td><code>TOGETHER_API_KEY</code> · <code>OPENAI_API_KEY</code> · <code>ANTHROPIC_API_KEY</code> · <code>MODEL_API_KEY</code></td><td><b>PAGO · opção manual.</b> Together/OpenAI/Claude/Meta Muse Wonder (US$4/M) só rodam com <code>AI_PROVIDER</code> forçado</td><td>{(health?.together||health?.openai||health?.anthropic||health?.meta) ? '✅ presente (manual)' : '—'}</td></tr>
            </tbody></table>
            <h3>2 · Imagens — gratuito limpo por padrão</h3>
            <table className="tbl"><tbody>
              <tr><td>SVG composto</td><td><b>GRÁTIS · padrão.</b> Logo/banner/capas compostos com a paleta e tipografia reais, sem marca d'água — é o que vai pro cliente sem custo</td><td>{health?.imageProvider === 'svg' ? '✅ ativo' : health?.imageProvider}</td></tr>
              <tr><td><code>IMAGE_PROVIDER=pollinations</code></td><td><b>GRÁTIS · opcional, com ressalvas.</b> Pollinations Classic sem chave: 1 imagem a cada 45s por IP, até 768px, <b>com logo da Pollinations na imagem</b> e sem garantia — serve pra fundo/textura, não pra logo final do cliente</td><td>{health?.imageProvider === 'pollinations' ? '✅ ativo' : '—'}</td></tr>
              <tr><td><code>FAL_KEY</code> · <code>REPLICATE_API_TOKEN</code></td><td><b>PAGO · opção manual.</b> Flux Schnell ~US$0,003–0,025/imagem, só com <code>IMAGE_PROVIDER=fal</code> ou <code>replicate</code></td><td>{(health?.fal||health?.replicate) ? '✅ presente (manual)' : '—'}</td></tr>
            </tbody></table>
            <h3>3 · Dados do Instagram — gratuito por padrão</h3>
            <table className="tbl"><tbody>
              <tr><td><code>APIFY_TOKEN</code></td><td><b>GRÁTIS (créditos).</b> Apify plano free: US$5/mês de crédito sem cartão; coleta bio/seguidores/posts. Quando o crédito acaba, volta pra consulta pública</td><td>{health?.apify ? '✅ configurada' : '—'}</td></tr>
              <tr><td><code>RAPIDAPI_KEY</code></td><td><b>PAGO · opção manual.</b> RapidAPI só com <code>INSTAGRAM_PROVIDER=rapidapi</code> + <code>RAPIDAPI_INSTAGRAM_HOST</code></td><td>{health?.rapidapi ? '✅ configurada' : '—'}</td></tr>
              <tr><td colSpan="2"><b>GRÁTIS · padrão:</b> consulta pública (pode ser bloqueada pelo Instagram) + campo manual de destaques. <b>Graph API</b> só para contas conectadas/autorizadas pelo cliente, com app Meta — preparo futuro, sem fingir conexão.</td><td>{health?.instagramProvider || 'publico'}</td></tr>
              <tr><td><code>DATABASE_URL</code></td><td>Postgres/Supabase — clientes salvos entre aparelhos</td><td>{health?.database ? '✅ configurado' : '— (navegador)'}</td></tr>
            </tbody></table>
            <h3>Passo a passo na Vercel</h3>
            <ol className="steps">
              <li>Pegue as chaves gratuitas: <b>console.groq.com</b> → API Keys (GROQ_API_KEY) e <b>openrouter.ai</b> → Keys (OPENROUTER_API_KEY). Opcional: <b>console.apify.com</b> (APIFY_TOKEN, US$5/mês free).</li>
              <li><b>vercel.com</b> → projeto <b>mvm-onboarding</b> → <b>Settings</b> → <b>Environment Variables</b> → adicione a variável em Production. A da Groq sozinha já libera a geração; a do OpenRouter é a reserva quando o limite free apertar.</li>
              <li>Modelos são configuráveis: <code>GROQ_MODEL</code>, <code>GROQ_VISION_MODEL</code>, <code>OPENROUTER_MODEL</code> (mantenha um modelo <code>:free</code> pra continuar grátis); <code>AI_PROVIDER</code>/<code>IMAGE_PROVIDER</code> forçam um provedor.</li>
              <li><b>Deployments</b> → ⋯ no último deploy → <b>Redeploy</b>. O status aqui do lado mostra o provedor ativo.</li>
            </ol>
            <p className="muted">Chaves ficam só no servidor da Vercel, nunca no código nem no navegador.</p>
          </section>
        )}

        {(view === 'novo' || view === 'editar') && (
          <form className="card" onSubmit={view === 'editar' ? saveEdit : register}>
            <h1>{view === 'editar' ? `Editar cadastro — ${sel?.name || ''}` : 'Novo cliente'}</h1>
            <p className="muted">Cadastre a loja, consulte o Instagram real e gere o plano completo no padrão MVM: diagnóstico, 3 pacotes de identidade, bios, calendário, vitrine, Stories, roteiros, campanha e PDF.</p>
            <div className="grid2">
              <label>Nome da loja *<input value={form.name} onChange={e => set('name', e.target.value)} placeholder="Ex.: Shoes Palmas" /></label>
              <label>Tipo de venda<select value={form.type} onChange={e => set('type', e.target.value)}><option value="varejo">Varejo</option><option value="atacado">Atacado</option><option value="ambos">Atacado e varejo</option></select></label>
              <label>CEP<div className="row"><input value={form.cep} onChange={e => set('cep', e.target.value)} placeholder="00000-000" /><button type="button" className="btn ghost" disabled={busy === 'cep'} onClick={cepLookup}>{busy === 'cep' ? 'Buscando…' : 'Buscar'}</button></div></label>
              <label>Cidade/UF<input value={[form.neighborhood, form.city && `${form.city}/${form.state}`].filter(Boolean).join(' · ')} readOnly placeholder="Preenchido pelo CEP" /></label>
              <label>Segmento<select value={form.segment} onChange={e => set('segment', e.target.value)}>{SEGMENTS.map(s => <option key={s}>{s}</option>)}</select></label>
              <label>Objetivo<select value={form.objective} onChange={e => set('objective', e.target.value)}>{OBJECTIVES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
              <label>Instagram da loja *<div className="row"><input value={form.instagram} onChange={e => set('instagram', e.target.value)} placeholder="@loja" /><button type="button" className="btn ghost" disabled={busy === 'ig'} onClick={() => igLookup()}>{busy === 'ig' ? 'Consultando…' : 'Consultar'}</button></div></label>
              <label>Facebook (opcional)<input value={form.facebook} onChange={e => set('facebook', e.target.value)} placeholder="facebook.com/loja" /></label>
              <label>Orçamento de anúncios (opcional)<input value={form.budget} onChange={e => set('budget', e.target.value)} placeholder="Ex.: R$ 100/dia" /></label>
              <label>WhatsApp da loja (opcional)<input value={form.whatsapp} onChange={e => set('whatsapp', e.target.value)} placeholder="(00) 00000-0000" /></label>
            </div>
            {ig && (
              <div className="igCard">
                {ig.profilePic && <img src={ig.profilePic} alt="" />}
                <div>
                  <strong>@{ig.username}</strong> {ig.fullName && <span>· {ig.fullName}</span>}
                  <p>{Number(ig.followers || 0).toLocaleString('pt-BR')} seguidores · {Number(ig.following || 0).toLocaleString('pt-BR')} seguindo · {ig.postsCount} posts{ig.avgLikes != null && ` · média ${ig.avgLikes} curtidas`}{ig.lastPostDate && ` · último post ${fmtDay(ig.lastPostDate.slice(0, 10))}`}</p>
                  {ig.biography && <p className="bio">{ig.biography}</p>}
                  <p className="muted">Consultado em {fmtDate(ig.consultedAt)}. {ig.highlightsNote}</p>
                </div>
              </div>
            )}
            {igError && <div className="alert">{igError}</div>}
            <label>Destaques reais do Instagram (um por linha, na ordem do perfil)
              <textarea rows={4} value={form.highlights} onChange={e => set('highlights', e.target.value)} placeholder={'Envios Br\nLocalização\nFeedback\n…'} />
              <small className="muted">Capas serão geradas para TODOS eles. Depoimentos e Envios só entram se não houver equivalente.</small>
            </label>
            <div className="grid2">
              <label>Logo atual da loja<input type="file" accept="image/*" onChange={e => readFiles(e.target.files, (url, name) => setForm(f => ({ ...f, logoDataUrl: url, logoName: name })))} />
                {form.logoDataUrl && <span className="row"><img className="thumb" src={form.logoDataUrl} alt="" /><small>{form.logoName} — a 1ª logo será evolução fiel dela</small>{view === 'editar' && <button type="button" className="btn small ghost" onClick={() => setForm(f => ({ ...f, logoDataUrl: '', logoName: '' }))}>Remover logo</button>}</span>}</label>
              <label>Fotos de produtos<input type="file" accept="image/*" multiple onChange={e => readFiles(e.target.files, url => setForm(f => ({ ...f, productPhotos: [...f.productPhotos, url].slice(0, 6) })))} />
                <span className="row">{form.productPhotos.map((p, i) => <span key={i}><img className="thumb" src={p} alt="" />{view === 'editar' && <button type="button" className="btn small ghost" onClick={() => setForm(f => ({ ...f, productPhotos: f.productPhotos.filter((_, j) => j !== i) }))}>✕</button>}</span>)}</span></label>
            </div>
            <label>Observações<textarea rows={2} value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="O que a equipe já sabe da loja…" /></label>
            <div className="row"><button className="btn big" type="submit">{view === 'editar' ? 'Salvar alterações' : 'Cadastrar cliente'}</button>
            {view === 'editar' && <button type="button" className="btn ghost" onClick={() => setView('cliente')}>Cancelar</button>}</div>
            {view === 'editar' && <p className="muted">Salvar não apaga o plano atual. Depois, regere o plano inteiro ou só as etapas afetadas. Edições ficam salvas neste navegador{health?.database ? ' e no banco' : ' (configure DATABASE_URL para valer em todos os aparelhos)'}.</p>}
          </form>
        )}

        {view === 'clientes' && (
          <section className="card">
            <h1>Clientes cadastrados</h1>
            {!clients.length && <p className="muted">Nenhum cliente ainda. Cadastre o primeiro em “Novo cliente”.</p>}
            <div className="clientGrid">
              {clients.map(c => (
                <article key={c.id} className="clientCard" onClick={() => { setSelId(c.id); setView('cliente'); setTab(c.plan ? 'diagnostico' : 'gerar'); }}>
                  <div className="avatar">{c.instagramData?.profilePic ? <img src={c.instagramData.profilePic} alt="" /> : initials(c.name)}</div>
                  <strong>{c.name}</strong>
                  <span>@{c.instagram} · {c.segment}</span>
                  <span>{[c.city && `${c.city}/${c.state}`, c.type].filter(Boolean).join(' · ')}</span>
                  <em>{c.plan ? `Plano: ${STEPS.filter(([s]) => c.plan.steps?.[s] === 'pronto').length}/${STEPS.length} etapas` : 'Sem plano gerado'}</em>
                  <span className="row" onClick={e => e.stopPropagation()}>
                    <button className="btn small ghost" onClick={() => startEdit(c)}>✏️ Editar</button>
                    <button className="btn small ghost" onClick={() => deleteClient(c)}>🗑 Excluir</button>
                  </span>
                </article>
              ))}
            </div>
          </section>
        )}

        {view === 'cliente' && sel && (
          <>
            <section className="card head">
              <div className="avatar big">{sel.instagramData?.profilePic ? <img src={sel.instagramData.profilePic} alt="" /> : initials(sel.name)}</div>
              <div className="grow">
                <h1>{sel.name}</h1>
                <p className="muted">@{sel.instagram} · {sel.segment} · {sel.type}{sel.city && ` · ${sel.city}/${sel.state}`}
                  {sel.instagramData && ` · ${Number(sel.instagramData.followers || 0).toLocaleString('pt-BR')} seguidores (consulta ${fmtDate(sel.instagramData.consultedAt)})`}</p>
                {sel.igError && <p className="warnText">{sel.igError}</p>}
                {diag?.diagnostico?.divergencias?.length > 0 && <p className="warnText">⚠ Divergência: {diag.diagnostico.divergencias.join(' · ')}</p>}
              </div>
              <div className="headBtns">
                <button className="btn" disabled={!!busy} onClick={() => generatePlan(sel)}>{busy ? 'Gerando…' : plan ? (stepsDone === STEPS.length ? 'Gerar de novo' : 'Continuar geração') : 'Gerar plano completo'}</button>
                {plan && stepsDone > 0 && <button className="btn ghost" disabled={!!busy} onClick={() => generatePlan(sel, { restart: true })}>Regerar tudo</button>}
                {plan && <button className="btn ghost" onClick={() => window.print()}>Baixar PDF</button>}
                <button className="btn ghost" disabled={!!busy} onClick={() => startEdit(sel)}>✏️ Editar cadastro</button>
                <button className="btn ghost" disabled={busy === 'ig'} onClick={() => reconsult(sel)}>{busy === 'ig' ? 'Consultando…' : '↻ Reconsultar Instagram'}</button>
                <button className="btn ghost" disabled={!!busy} onClick={() => deleteClient(sel)}>🗑 Excluir</button>
              </div>
            </section>

            <section className="card">
              <h3>Geração em etapas {plan && `— ${stepsDone}/${STEPS.length}`}</h3>
              <ul className="stepList">
                {STEPS.map(([s, label]) => (
                  <li key={s} className={plan?.steps?.[s] || ''}>
                    <span>{plan?.steps?.[s] === 'pronto' ? '✅' : plan?.steps?.[s] === 'gerando' ? '⏳' : plan?.steps?.[s] === 'erro' ? '❌' : '○'}</span>{label}
                    <button className="btn small ghost" disabled={!!busy} onClick={() => regenStage(sel, s)}>{busy === s ? 'Gerando…' : plan?.steps?.[s] === 'pronto' ? 'Regerar etapa' : 'Gerar etapa'}</button>
                  </li>
                ))}
              </ul>
              {plan?.error && <div className="alert">{plan.error}</div>}
              {plan?.imageError && <div className="alert">Imagens: {plan.imageError} A identidade foi composta em SVG com a paleta do design system.</div>}
              {!plan && <p className="muted">Nenhum plano gerado ainda. Clique em “Gerar plano completo” — as etapas salvam o progresso e retomam de onde pararam.</p>}
            </section>

            {plan && (
              <>
                <div className="tabs">
                  {[['diagnostico', 'Diagnóstico'], ['identidade', 'Identidade'], ['bios', 'Bios'], ['conteudo', 'Conteúdo'], ['roteiros', 'Roteiros'], ['campanha', 'Campanha']].map(([t, l]) => (
                    <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{l}</button>
                  ))}
                </div>

                {tab === 'diagnostico' && diag && (
                  <section className="card">
                    <div className="scoreRow">
                      <div className="score"><strong>{diag.diagnostico?.instaScore ?? '—'}</strong><span>/100 InstaScore</span></div>
                      <div className="score meta"><strong>{diag.diagnostico?.meta ?? 98}</strong><span>meta após melhorias</span></div>
                      <p className="grow">{diag.diagnostico?.resumoExecutivo}</p>
                    </div>
                    <h3>O que identificamos no perfil hoje</h3>
                    {(diag.diagnostico?.pontos || []).map((p, i) => (
                      <div key={i} className="item"><strong>{p.nome} — {p.nota ?? 'sem evidência'}/10</strong><p>{p.evidencia}</p><p className="muted">Correção: {p.correcao}</p></div>
                    ))}
                    <h3>Plano de melhorias</h3>
                    {(diag.diagnostico?.planoMelhorias || []).map((p, i) => <div key={i} className="item"><strong>{p.frente}</strong><p>{p.oQueFaremos}</p></div>)}
                    <h3>Posicionamento</h3>
                    <p><b>Público:</b> {diag.posicionamento?.publico}<br /><b>Diferencial:</b> {diag.posicionamento?.diferencial}<br /><b>Tom de voz:</b> {diag.posicionamento?.tomDeVoz}<br /><b>Promessa:</b> {diag.posicionamento?.promessa}</p>
                    <h3>Design system — {diag.designSystem?.estilo}</h3>
                    <div className="swatches">{(diag.designSystem?.paleta || []).map((c, i) => (
                      <div key={i} className="swatch"><i style={{ background: c.hex }} /><strong>{c.hex}</strong><span>{c.papel} · {c.uso}</span></div>
                    ))}</div>
                    <p className="muted">Tipografia: {diag.designSystem?.tipografia?.titulos} / {diag.designSystem?.tipografia?.texto} · Logo atual: {diag.designSystem?.logoOriginalAnalise}</p>
                  </section>
                )}

                {tab === 'identidade' && (
                  <section className="card">
                    <h3>3 pacotes de identidade</h3>
                    {sel.logoDataUrl && <p className="muted">Logo atual: <img className="thumb" src={sel.logoDataUrl} alt="" /> — o pacote 1 é a evolução fiel dela.</p>}
                    {(plan.packages || []).map((pkg, i) => (
                      <div key={i} className="pkg">
                        <h4>Pacote {i + 1} — {pkg.direction?.nome}</h4>
                        <p className="muted">{pkg.direction?.conceito}</p>
                        <div className="pkgRow">
                          <figure>
                            {pkg.logoAi ? <img className="logoImg" src={pkg.logoAi} alt="" /> : <span dangerouslySetInnerHTML={{ __html: logoSvg(sel.name, i, plan) }} className="svgBox" />}
                            <figcaption>Logo 1024×1024</figcaption>
                            <button className="btn small" onClick={async () => download(`logo-${i + 1}.png`, await composePng({ bgDataUrl: pkg.logoAi, svgFallback: logoSvg(sel.name, i, plan), w: 1024, h: 1024, palette: paletteOf(plan, i) }))}>Baixar PNG</button>
                            {!pkg.logoAi && <button className="btn small ghost" onClick={() => downloadSvg(`logo-${i + 1}.svg`, logoSvg(sel.name, i, plan))}>SVG</button>}
                          </figure>
                          <figure className="grow">
                            {pkg.bannerAi ? <img className="bannerImg" src={pkg.bannerAi} alt="" /> : <span dangerouslySetInnerHTML={{ __html: bannerSvg(sel.name, i, plan) }} className="svgBox wide" />}
                            <figcaption>Banner Facebook 1640×720</figcaption>
                            <button className="btn small" onClick={async () => {
                              const f = diag?.designSystem?.bannerFrases || {};
                              download(`banner-facebook-${i + 1}.png`, await composePng({ bgDataUrl: pkg.bannerAi, svgFallback: bannerSvg(sel.name, i, plan), w: 1640, h: 720, title: sel.name, subtitle: f.headline, cta: f.cta, palette: paletteOf(plan, i) }));
                            }}>Baixar PNG</button>
                            {!pkg.bannerAi && <button className="btn small ghost" onClick={() => downloadSvg(`banner-facebook-${i + 1}.svg`, bannerSvg(sel.name, i, plan))}>SVG</button>}
                          </figure>
                        </div>
                        <p className="muted">Capas de destaque ({(plan.highlightTitles || []).length}):</p>
                        <div className="covers">
                          {(plan.highlightTitles || []).map(t => (
                            <figure key={t}>
                              {pkg.coversAi?.[t] ? <img className="coverImg" src={pkg.coversAi[t]} alt="" /> : <span dangerouslySetInnerHTML={{ __html: coverSvg(t, i, plan) }} className="svgBox cover" />}
                              <figcaption>{t}</figcaption>
                              <button className="btn small ghost" onClick={async () => download(`capa-${t}.png`, await composePng({ bgDataUrl: pkg.coversAi?.[t], svgFallback: coverSvg(t, i, plan), w: 512, h: 512, palette: paletteOf(plan, i) }))}>PNG</button>
                            </figure>
                          ))}
                        </div>
                      </div>
                    ))}
                    {!plan.packages?.length && <p className="muted">Identidade ainda não gerada — rode a geração.</p>}
                  </section>
                )}

                {tab === 'bios' && plan.stages.bios && (
                  <section className="card">
                    <h3>3 bios de Instagram</h3>
                    <div className="grid3">{plan.stages.bios.biosInstagram?.map((b, i) => (
                      <div key={i} className="item"><strong>{b.nome}</strong><pre>{(b.linhas || []).join('\n')}</pre><small className="muted">{b.caracteres} caracteres</small></div>
                    ))}</div>
                    <h3>Bios de Facebook</h3>
                    {plan.stages.bios.biosFacebook?.map((b, i) => (
                      <div key={i} className="item"><strong>{b.nome}</strong><p>{b.apresentacao}</p><p className="muted">{b.sobre}</p></div>
                    ))}
                    <h3>Mensagem do link da bio (WhatsApp)</h3>
                    <div className="bubble">{plan.stages.bios.mensagemLinkBio}</div>
                    <h3>Melhorias do perfil</h3>
                    <ul>{plan.stages.bios.melhoriasPerfil?.map((m, i) => <li key={i}>{m}</li>)}</ul>
                  </section>
                )}

                {tab === 'conteudo' && plan.stages.conteudo && (
                  <section className="card">
                    <h3>Calendário de 30 dias</h3>
                    <div className="tableWrap"><table className="tbl"><thead><tr><th>Data</th><th>Formato</th><th>Tema</th><th>Gancho</th><th>CTA</th><th>Funil</th></tr></thead>
                      <tbody>{plan.stages.conteudo.calendario?.map((d, i) => (
                        <tr key={i} className={d.dataComercial ? 'highlightRow' : ''}><td>{fmtDay(d.data)}{d.dataComercial && <b> ★ {d.dataComercial}</b>}</td><td>{d.formato}</td><td>{d.tema}</td><td>{d.gancho}</td><td>{d.cta}</td><td>{d.etapaFunil}</td></tr>
                      ))}</tbody></table></div>
                    <h3>Vitrine — 9 posts (3 fixados + 6)</h3>
                    <div className="grid3">{plan.stages.conteudo.vitrine?.map((p, i) => (
                      <div key={i} className="item"><strong>{p.fixado ? '📌 Fixado' : 'Post'} {p.posicao} — {p.tema}</strong><p>{p.legenda}</p><small className="muted">{(p.hashtags || []).join(' ')}</small></div>
                    ))}</div>
                    <h3>7 Stories diários</h3>
                    {plan.stages.conteudo.storiesDiarios?.map((s, i) => <div key={i} className="item"><strong>{s.ordem}. {s.tipo}</strong><p>{s.roteiro}</p><small className="muted">CTA: {s.cta}</small></div>)}
                    <h3>Roteiro de Stories por destaque</h3>
                    {plan.stages.conteudo.storiesDestaques?.map((s, i) => (
                      <div key={i} className="item"><strong>{s.destaque}</strong><ol>{(s.stories || []).map((x, j) => <li key={j}>{x}</li>)}</ol></div>
                    ))}
                  </section>
                )}

                {tab === 'roteiros' && (
                  <section className="card">
                    <h3>Roteiros de vídeo até 40s — padrão Loja POP ({allScripts.length})</h3>
                    {allScripts.map(({ r, i, extra }) => (
                      <div key={(extra ? 'x' : 'r') + i} className="item">
                        <strong>{r.titulo}</strong> <span className="muted">· {r.angulo}{extra ? ' · extra' : ''}</span>
                        {(r.blocos || []).map((b, j) => <p key={j}><b>{b.tempo}</b> — “{b.fala}” <span className="muted">[{b.cena}]</span></p>)}
                        <p className="muted">CTA: {r.cta} · Legenda: {r.legendaSugerida}</p>
                        <div className="row">
                          <input placeholder="Regerar com alterações: escreva o que mudar e aperte Enter"
                            value={scriptNote[(extra ? 'x' : 'r') + i] || ''}
                            onChange={e => setScriptNote(s => ({ ...s, [(extra ? 'x' : 'r') + i]: e.target.value }))}
                            onKeyDown={e => { if (e.key === 'Enter') regenScript(sel, i, extra); }} />
                          <button className="btn small ghost" disabled={!!busy} onClick={() => regenScript(sel, i, extra)}>Regerar</button>
                        </div>
                      </div>
                    ))}
                    <button className="btn" disabled={!!busy} onClick={() => addScript(sel)}>{busy === 'roteiroExtra' ? 'Gerando…' : '＋ Gerar mais um roteiro'}</button>
                  </section>
                )}

                {tab === 'campanha' && plan.stages.campanha && (
                  <section className="card">
                    <h3>Campanha CMO — 7 blocos (sempre pausada para aprovação)</h3>
                    <p><b>1 · Objetivo:</b> {plan.stages.campanha.campanha?.bloco1Objetivo}</p>
                    <h4>2 · Estrutura</h4>
                    <div className="tableWrap"><table className="tbl"><thead><tr><th>Conjunto</th><th>Nome</th><th>Público</th><th>R$/dia</th><th>Início</th></tr></thead>
                      <tbody>{plan.stages.campanha.campanha?.bloco2Estrutura?.map((c, i) => <tr key={i}><td>{c.conjunto}</td><td>{c.nome}</td><td>{c.publico}</td><td>{Number(c.orcamentoDia).toFixed(2).replace('.', ',')}</td><td>{c.inicio}</td></tr>)}</tbody></table></div>
                    <h4>3 · Anúncios</h4>
                    {plan.stages.campanha.campanha?.bloco3Anuncios?.map((a, i) => <div key={i} className="item"><strong>{a.conjunto} — {a.headline}</strong><p>{a.texto}</p><small className="muted">CTA: {a.cta} · Criativo: {a.criativo}</small></div>)}
                    <h4>4 · Configuração</h4>
                    <ol>{plan.stages.campanha.campanha?.bloco4Configuracao?.map((l, i) => <li key={i}>{l}</li>)}</ol>
                    <h4>5 · Mensagens rastreáveis</h4>
                    {plan.stages.campanha.campanha?.bloco5MensagensRastreaveis?.map((m, i) => <div key={i} className="bubble"><b>{m.origem}:</b> {m.mensagem}</div>)}
                    <h4>6 · Auditoria</h4>
                    <ul>{plan.stages.campanha.campanha?.bloco6Auditoria?.map((l, i) => <li key={i}>{l}</li>)}</ul>
                    <h4>7 · Checklist pré-publicação</h4>
                    {plan.stages.campanha.campanha?.bloco7Checklist?.map((c, i) => (
                      <label key={i} className="check">
                        <input type="checkbox" checked={!!c.ok} onChange={e => {
                          const p = { ...sel.plan, stages: { ...sel.plan.stages } };
                          p.stages.campanha = { ...p.stages.campanha, campanha: { ...p.stages.campanha.campanha, bloco7Checklist: p.stages.campanha.campanha.bloco7Checklist.map((x, j) => j === i ? { ...x, ok: e.target.checked } : x) } };
                          saveClient({ ...sel, plan: p });
                        }} /> {c.item} <span className="muted">{c.obs}</span>
                      </label>
                    ))}
                    <h3>Remarketing 30/60/180</h3>
                    {plan.stages.campanha.remarketing?.map((r, i) => <div key={i} className="item"><strong>{r.janela}</strong><p>{r.publico}</p><div className="bubble">{r.mensagem}</div><small className="muted">{r.oferta}</small></div>)}
                    <h3>Mensagens de WhatsApp</h3>
                    {plan.stages.campanha.mensagensWhatsApp?.map((m, i) => <div key={i}><strong>{m.nome}</strong><div className="bubble">{m.texto}</div></div>)}
                    <h3>Mensagem para o cliente</h3>
                    <div className="bubble">{plan.stages.campanha.mensagemCliente}</div>
                  </section>
                )}
              </>
            )}
          </>
        )}
      </main>

      {sel && plan && <PrintPlan client={sel} plan={plan} scripts={allScripts} />}
    </div>
  );
}

function PrintPlan({ client, plan, scripts }) {
  const diag = plan.stages.diagnostico;
  const [bg, ac] = paletteOf(plan, 0);
  return (
    <div className="printOnly">
      <div className="printCover" style={{ background: bg }}>
        <p>MVM ECOSSISTEMA DE VENDAS</p>
        <h1>{client.name}</h1>
        <p>Plano de onboarding · @{client.instagram} · {client.segment}{client.city && ` · ${client.city}/${client.state}`}</p>
        <p>Gerado em {fmtDate(plan.generatedAt)}</p>
      </div>
      {client.instagramData && <>
        <h2>O perfil hoje</h2>
        <p>@{client.instagramData.username} — {Number(client.instagramData.followers || 0).toLocaleString('pt-BR')} seguidores, {client.instagramData.postsCount} posts. Bio: {client.instagramData.biography || '—'} (consulta em {fmtDate(client.instagramData.consultedAt)})</p>
      </>}
      {diag && <>
        <h2>Diagnóstico oficial — InstaScore {diag.diagnostico?.instaScore ?? '—'}/100 → meta {diag.diagnostico?.meta ?? 98}/100</h2>
        <p>{diag.diagnostico?.resumoExecutivo}</p>
        {(diag.diagnostico?.pontos || []).map((p, i) => <p key={i}><b>{p.nome} ({p.nota ?? '—'}/10):</b> {p.evidencia} Correção: {p.correcao}</p>)}
        <h2>Plano de melhorias</h2>
        {(diag.diagnostico?.planoMelhorias || []).map((p, i) => <p key={i}><b>{p.frente}:</b> {p.oQueFaremos}</p>)}
        <h2>Design system</h2>
        <p>{diag.designSystem?.estilo} · {(diag.designSystem?.paleta || []).map(c => `${c.papel} ${c.hex}`).join(' · ')}</p>
      </>}
      {(plan.packages || []).map((pkg, i) => (
        <div key={i} className="printPkg">
          <h2>Identidade {i + 1} — {pkg.direction?.nome}</h2>
          <p>{pkg.direction?.conceito}</p>
          {pkg.logoAi ? <img src={pkg.logoAi} style={{ width: 220 }} alt="" /> : <span dangerouslySetInnerHTML={{ __html: logoSvg(client.name, i, plan) }} className="svgBox printLogo" />}
          {pkg.bannerAi ? <img src={pkg.bannerAi} style={{ width: '100%' }} alt="" /> : <span dangerouslySetInnerHTML={{ __html: bannerSvg(client.name, i, plan) }} className="svgBox wide" />}
          <div className="covers">{(plan.highlightTitles || []).map(t => (
            <figure key={t}>{pkg.coversAi?.[t] ? <img className="coverImg" src={pkg.coversAi[t]} alt="" /> : <span dangerouslySetInnerHTML={{ __html: coverSvg(t, i, plan) }} className="svgBox cover" />}<figcaption>{t}</figcaption></figure>
          ))}</div>
        </div>
      ))}
      {plan.stages.bios && <>
        <h2>Bios de Instagram</h2>
        {plan.stages.bios.biosInstagram?.map((b, i) => <pre key={i}>{b.nome}{'\n'}{(b.linhas || []).join('\n')}</pre>)}
        <h2>Bios de Facebook</h2>
        {plan.stages.bios.biosFacebook?.map((b, i) => <p key={i}><b>{b.nome}:</b> {b.apresentacao} — {b.sobre}</p>)}
      </>}
      {plan.stages.conteudo && <>
        <h2>Calendário de 30 dias</h2>
        <table className="tbl"><tbody>{plan.stages.conteudo.calendario?.map((d, i) => <tr key={i}><td>{fmtDay(d.data)}{d.dataComercial && ` ★ ${d.dataComercial}`}</td><td>{d.formato}</td><td>{d.tema}</td><td>{d.cta}</td></tr>)}</tbody></table>
        <h2>Vitrine — 9 posts</h2>
        {plan.stages.conteudo.vitrine?.map((p, i) => <p key={i}><b>{p.fixado ? 'Fixado' : 'Post'} {p.posicao} — {p.tema}:</b> {p.legenda} {(p.hashtags || []).join(' ')}</p>)}
      </>}
      <h2>Roteiros de vídeo (até 40s)</h2>
      {scripts.map(({ r }, i) => <div key={i}><h3>{r.titulo}</h3>{(r.blocos || []).map((b, j) => <p key={j}><b>{b.tempo}:</b> “{b.fala}” [{b.cena}]</p>)}</div>)}
      {plan.stages.campanha && <>
        <h2>Campanha CMO</h2>
        <p>{plan.stages.campanha.campanha?.bloco1Objetivo}</p>
        {(plan.stages.campanha.campanha?.bloco2Estrutura || []).map((c, i) => <p key={i}><b>{c.conjunto}</b> {c.nome} — {c.publico} — R$ {Number(c.orcamentoDia).toFixed(2).replace('.', ',')}/dia ({c.inicio})</p>)}
        <h2>Remarketing</h2>
        {(plan.stages.campanha.remarketing || []).map((r, i) => <p key={i}><b>{r.janela}:</b> {r.mensagem}</p>)}
        <h2>Próximos passos</h2>
        <p>Aprovar identidade e bios, aplicar capas e banner, gravar os roteiros e liberar a campanha pausada para revisão final antes de publicar.</p>
      </>}
    </div>
  );
}
