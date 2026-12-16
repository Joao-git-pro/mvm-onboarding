export async function GET(){return Response.json({ok:true,aiConfigured:!!process.env.OPENAI_API_KEY,databaseConfigured:!!process.env.DATABASE_URL})}
