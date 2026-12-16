import { generateImage } from '../../../lib/ai';
import { IMAGE_PROMPTS } from '../../../lib/prompts';
export const maxDuration = 120;
export async function POST(req){
  const { kind, client, direction, index, title } = await req.json();
  try{
    let prompt, size='1024x1024', referenceDataUrl;
    if(kind==='logo'){ prompt=IMAGE_PROMPTS.logo(client, direction, index); if(index===0) referenceDataUrl=client.logoDataUrl||undefined; }
    else if(kind==='banner'){ prompt=IMAGE_PROMPTS.banner(client, direction); size='1640x720'; }
    else if(kind==='cover'){ prompt=IMAGE_PROMPTS.cover(client, direction, title); }
    else return Response.json({ error:'Tipo de imagem desconhecido' }, { status:400 });
    const dataUrl = await generateImage(prompt, { size, referenceDataUrl });
    return Response.json({ dataUrl });
  }catch(e){
    return Response.json({ error:e.message, code:e.code || null }, { status: e.code==='NO_IMAGE_KEY' ? 501 : 502 });
  }
}
