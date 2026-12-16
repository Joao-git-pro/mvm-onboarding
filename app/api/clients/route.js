import pg from 'pg';
import zlib from 'zlib';
let pool;
async function db(){
  if(!process.env.DATABASE_URL) return null;
  if(!pool) pool=new pg.Pool({ connectionString:process.env.DATABASE_URL, ssl:{ rejectUnauthorized:false } });
  await pool.query(`CREATE TABLE IF NOT EXISTS mvm_clients (id TEXT PRIMARY KEY, data JSONB NOT NULL, updated_at TIMESTAMPTZ DEFAULT now())`);
  return pool;
}
// Cliente importado do Muse: dado real fica só na variável de ambiente da
// Vercel (SEED_CLIENT_GZ_B64 = JSON gzip+base64), nunca no repositório.
function seedClients(){
  const raw = process.env.SEED_CLIENT_GZ_B64;
  if(!raw) return [];
  try{
    const client = JSON.parse(zlib.gunzipSync(Buffer.from(raw,'base64')).toString('utf8'));
    return Array.isArray(client) ? client : [client];
  }catch{ return []; }
}
export async function GET(){
  const seeds = seedClients();
  const p=await db();
  if(!p){
    if(seeds.length) return Response.json({ clients:seeds, seeded:true });
    return Response.json({error:'DATABASE_URL não configurada — clientes ficam no navegador.',code:'NO_DB'},{status:501});
  }
  const r=await p.query('SELECT data FROM mvm_clients ORDER BY updated_at DESC');
  const fromDb = r.rows.map(x=>x.data);
  const ids = new Set(fromDb.map(c=>String(c.id)));
  return Response.json({ clients:[...fromDb, ...seeds.filter(c=>!ids.has(String(c.id)))] });
}
export async function POST(req){
  const p=await db(); if(!p) return Response.json({error:'DATABASE_URL não configurada.',code:'NO_DB'},{status:501});
  const client=await req.json();
  await p.query(`INSERT INTO mvm_clients(id,data,updated_at) VALUES($1,$2,now()) ON CONFLICT(id) DO UPDATE SET data=$2,updated_at=now()`,[String(client.id),JSON.stringify(client)]);
  return Response.json({ ok:true });
}
export async function DELETE(req){
  const p=await db(); if(!p) return Response.json({error:'DATABASE_URL não configurada.',code:'NO_DB'},{status:501});
  const id=new URL(req.url).searchParams.get('id');
  await p.query('DELETE FROM mvm_clients WHERE id=$1',[String(id)]);
  return Response.json({ ok:true });
}
