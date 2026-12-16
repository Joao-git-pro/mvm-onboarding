import { generateJson } from '../../../lib/ai';
import { SYSTEM, STAGES } from '../../../lib/prompts';
export const maxDuration = 120;
export async function POST(req){
  const { stage, client, extra } = await req.json();
  const def = STAGES[stage];
  if(!def) return Response.json({ error:'Etapa desconhecida: '+stage }, { status:400 });
  try{
    const { user, image } = def.build(client || {}, extra || {});
    const data = await generateJson(SYSTEM, user, { imageDataUrl: image || undefined });
    return Response.json({ stage, data });
  }catch(e){
    return Response.json({ error:e.message, code:e.code || null }, { status: e.code==='NO_AI_KEY' ? 501 : 502 });
  }
}
