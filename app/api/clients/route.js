import pg from 'pg';
let pool;
async function db(){
  if(!process.env.DATABASE_URL) return null;
  if(!pool) pool=new pg.Pool({ connectionString:process.env.DATABASE_URL, ssl:{ rejectUnauthorized:false } });
  await pool.query(`CREATE TABLE IF NOT EXISTS mvm_clients (id TEXT PRIMARY KEY, data JSONB NOT NULL, updated_at TIMESTAMPTZ DEFAULT now())`);
  return pool;
}
export async function GET(){
  const p=await db(); if(!p) return Response.json({error:'DATABASE_URL não configurada — clientes ficam no navegador.',code:'NO_DB'},{status:501});
  const r=await p.query('SELECT data FROM mvm_clients ORDER BY updated_at DESC');
  return Response.json({ clients:r.rows.map(x=>x.data) });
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
