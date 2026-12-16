'use client';
import {useEffect,useState} from 'react';

const palettes=[['#0b3d2e','#d4af37','#ffffff'],['#111827','#f59e0b','#ffffff'],['#7c2d12','#fde68a','#ffffff']];
function initials(n){return n.split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0].toUpperCase()).join('')||'M'}
function logoSvg(name,i){const[bg,ac,fg]=palettes[i];return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="1024" height="1024" fill="${bg}"/><circle cx="512" cy="430" r="240" fill="none" stroke="${ac}" stroke-width="18"/><text x="512" y="510" font-family="Georgia,serif" font-size="220" fill="${fg}" text-anchor="middle">${initials(name)}</text><text x="512" y="790" font-family="Arial" font-size="72" letter-spacing="6" fill="${fg}" text-anchor="middle">${name.toUpperCase()}</text></svg>`}
function bannerSvg(name,i){const[bg,ac,fg]=palettes[i];return `<svg xmlns="http://www.w3.org/2000/svg" width="1640" height="720"><rect width="1640" height="720" fill="${bg}"/><circle cx="820" cy="300" r="150" fill="none" stroke="${ac}" stroke-width="12"/><text x="820" y="355" font-family="Georgia,serif" font-size="130" fill="${fg}" text-anchor="middle">${initials(name)}</text><text x="820" y="560" font-family="Arial" font-size="84" letter-spacing="8" fill="${fg}" text-anchor="middle">${name.toUpperCase()}</text></svg>`}
function coverSvg(title,i){const[bg,ac,fg]=palettes[i];return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><circle cx="256" cy="256" r="250" fill="${bg}"/><circle cx="256" cy="256" r="215" fill="none" stroke="${ac}" stroke-width="10"/><text x="256" y="285" font-family="Georgia,serif" font-size="90" fill="${fg}" text-anchor="middle">${initials(title)}</text></svg>`}
const dl=(name,content)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type:'image/svg+xml'}));a.download=name;a.click()};

export default function Page(){
 const [clients,setClients]=useState([]);const [sel,setSel]=useState(null);const [health,setHealth]=useState(null);
 const [form,setForm]=useState({name:'',type:'varejo',cep:'',city:'',state:'',segment:'',instagram:'',facebook:'',objective:'vendas_whatsapp',budget:'',whatsapp:'',notes:'',highlights:'',logoName:''});
 const [msg,setMsg]=useState('');const [plan,setPlan]=useState('');const [ig,setIg]=useState(null);const [busy,setBusy]=useState(false);
 useEffect(()=>{setClients(JSON.parse(localStorage.getItem('mvm-clients')||'[]'));fetch('/api/health').then(r=>r.json()).then(setHealth)},[]);
 const save=list=>{setClients(list);localStorage.setItem('mvm-clients',JSON.stringify(list))};
 async function cepLookup(){const r=await fetch('/api/cep?cep='+form.cep);const d=await r.json();if(d.error)return setMsg(d.error);setForm({...form,city:d.localidade,state:d.uf,notes:(form.notes+' '+d.bairro).trim()});setMsg('CEP localizado: '+d.localidade+'/'+d.uf)}
 async function igLookup(){setBusy(true);const r=await fetch('/api/instagram?username='+encodeURIComponent(form.instagram));const d=await r.json();setBusy(false);if(d.error)return setMsg(d.error);setIg(d);setMsg('Instagram consultado: @'+d.username+' · '+d.followers.toLocaleString('pt-BR')+' seguidores')}
 function register(e){e.preventDefault();if(!form.name||!form.instagram)return setMsg('Nome da loja e Instagram são obrigatórios.');const c={...form,id:Date.now(),instagramData:ig,createdAt:new Date().toISOString()};save([c,...clients]);setSel(c);setMsg('Cliente cadastrado.')}
 async function generate(c){setBusy(true);setPlan('');const r=await fetch('/api/generate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(c)});const d=await r.json();setBusy(false);if(d.error)return setMsg(d.error);setPlan(d.plan);const list=clients.map(x=>x.id===c.id?{...x,plan:d.plan}:x);save(list)}
 const input={width:'100%',padding:10,margin:'4px 0 12px',borderRadius:8,border:'1px solid #333',background:'#1a1e26',color:'#fff'};
 const btn={padding:'10px 18px',borderRadius:8,border:0,background:'#d4af37',color:'#111',fontWeight:700,cursor:'pointer',marginRight:8};
 const highlights=sel?sel.highlights.split(',').map(s=>s.trim()).filter(Boolean):[];
 return <main style={{maxWidth:1100,margin:'0 auto',padding:24}}>
  <h1>MVM Onboarding de Clientes</h1>
  <p style={{color:'#aaa'}}>Cadastro da loja → consulta do Instagram → plano completo no padrão MVM (InstaStore + CMO + Roteiros).</p>
  {health&&!health.aiConfigured&&<div style={{background:'#3a2b00',padding:14,borderRadius:10}}>⚠️ Geração com IA ainda não configurada: falta <b>OPENAI_API_KEY</b> nas Environment Variables da Vercel. Cadastro, CEP, consulta do Instagram e pacotes de identidade funcionam; o plano de textos só gera depois da chave.</div>}
  {health&&!health.databaseConfigured&&<p style={{color:'#888'}}>Banco não configurado (DATABASE_URL): cadastros ficam salvos neste navegador.</p>}
  {msg&&<p style={{background:'#1a1e26',padding:12,borderRadius:8}}>{msg}</p>}
  <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:24}}>
   <section><h2>Novo cliente</h2><form onSubmit={register}>
    <label>Nome da loja*</label><input style={input} value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/>
    <label>Tipo</label><select style={input} value={form.type} onChange={e=>setForm({...form,type:e.target.value})}><option value="varejo">Varejo</option><option value="atacado">Atacado</option><option value="ambos">Atacado e varejo</option></select>
    <label>CEP</label><div style={{display:'flex',gap:8}}><input style={input} value={form.cep} onChange={e=>setForm({...form,cep:e.target.value})}/><button type="button" style={{...btn,height:42}} onClick={cepLookup}>Buscar</button></div>
    <label>Cidade/UF</label><input style={input} value={form.city+(form.state?'/'+form.state:'')} readOnly/>
    <label>Segmento</label><input style={input} value={form.segment} onChange={e=>setForm({...form,segment:e.target.value})} placeholder="Ex.: Calçados"/>
    <label>Instagram* (@)</label><div style={{display:'flex',gap:8}}><input style={input} value={form.instagram} onChange={e=>setForm({...form,instagram:e.target.value})}/><button type="button" style={{...btn,height:42}} onClick={igLookup}>Consultar</button></div>
    {ig&&<p style={{color:'#9c9'}}>@{ig.username} · {ig.followers.toLocaleString('pt-BR')} seguidores · {ig.posts} posts<br/>{ig.biography}</p>}
    <label>Facebook (opcional)</label><input style={input} value={form.facebook} onChange={e=>setForm({...form,facebook:e.target.value})}/>
    <label>Destaques reais do perfil (separados por vírgula)</label><input style={input} value={form.highlights} onChange={e=>setForm({...form,highlights:e.target.value})} placeholder="Envios, Localização, Feedback..."/>
    <label>Logo atual da loja (arquivo)</label><input style={input} type="file" accept="image/*" onChange={e=>setForm({...form,logoName:e.target.files[0]?.name||''})}/>
    <label>Objetivo</label><select style={input} value={form.objective} onChange={e=>setForm({...form,objective:e.target.value})}><option value="vendas_whatsapp">Vendas no WhatsApp</option><option value="seguidores">Seguidores</option><option value="loja_fisica">Movimento na loja física</option></select>
    <label>Orçamento diário (opcional)</label><input style={input} value={form.budget} onChange={e=>setForm({...form,budget:e.target.value})}/>
    <label>WhatsApp (opcional)</label><input style={input} value={form.whatsapp} onChange={e=>setForm({...form,whatsapp:e.target.value})}/>
    <label>Observações</label><textarea style={input} value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})}/>
    <button style={btn}>Cadastrar cliente</button></form></section>
   <section><h2>Clientes cadastrados</h2>
    {clients.length===0&&<p style={{color:'#888'}}>Nenhum cliente ainda.</p>}
    {clients.map(c=><div key={c.id} style={{background:'#1a1e26',padding:14,borderRadius:10,marginBottom:10}}>
      <b>{c.name}</b> · @{c.instagram.replace('@','')} · {c.city}/{c.state}<br/>
      <button style={{...btn,marginTop:8}} onClick={()=>{setSel(c);setPlan(c.plan||'')}}>Abrir</button>
      <button style={{...btn,background:'#333',color:'#fff'}} onClick={()=>generate(c)} disabled={busy}>{busy?'Gerando...':'Gerar plano completo'}</button>
    </div>)}
   </section>
  </div>
  {sel&&<section style={{marginTop:32}}><h2>{sel.name} — pacotes de identidade</h2>
   <p style={{color:'#aaa'}}>Pacote 1 = evolução fiel da logo atual ({sel.logoName||'anexe a logo no cadastro'}); pacotes 2 e 3 = novas direções. Capas para todos os destaques reais informados.</p>
   {[0,1,2].map(i=><div key={i} style={{background:'#1a1e26',padding:16,borderRadius:12,marginBottom:16}}>
     <h3>Pacote {i+1}{i===0?' — evolução fiel':''}</h3>
     <div dangerouslySetInnerHTML={{__html:logoSvg(sel.name,i).replace('width="1024" height="1024"','width="180" height="180"')}}/>
     <div dangerouslySetInnerHTML={{__html:bannerSvg(sel.name,i).replace('width="1640" height="720"','width="100%"')}}/>
     <div style={{display:'flex',gap:12,flexWrap:'wrap'}}>{highlights.map(h=><figure key={h} style={{margin:0,textAlign:'center'}}><div dangerouslySetInnerHTML={{__html:coverSvg(h,i).replace('width="512" height="512"','width="84" height="84"')}}/><figcaption>{h}</figcaption></figure>)}</div>
     <button style={{...btn,marginTop:10}} onClick={()=>dl(`logo-pacote${i+1}.svg`,logoSvg(sel.name,i))}>Baixar logo</button>
     <button style={btn} onClick={()=>dl(`banner-facebook-pacote${i+1}.svg`,bannerSvg(sel.name,i))}>Baixar banner 1640×720</button>
     {highlights.map(h=><button key={h} style={{...btn,background:'#333',color:'#fff',marginTop:6}} onClick={()=>dl(`capa-${h}-pacote${i+1}.svg`,coverSvg(h,i))}>Capa {h}</button>)}
   </div>)}
   {(plan||sel.plan)&&<><h2>Plano gerado</h2><pre style={{whiteSpace:'pre-wrap',background:'#fff',color:'#111',padding:24,borderRadius:12}}>{plan||sel.plan}</pre><button style={btn} onClick={()=>window.print()}>Imprimir / salvar PDF</button></>}
  </section>}
 </main>
}
