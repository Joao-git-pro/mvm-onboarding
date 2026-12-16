import { providerStatus } from '../../../lib/ai';
export async function GET(){ return Response.json({ ok:true, ...providerStatus() }); }
