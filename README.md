# MVM Onboarding de Clientes

Sistema de onboarding de clientes da MVM Ecossistema de Vendas, com agente de IA embutido.
Produção: https://mvm-onboarding-jao20.vercel.app

## O que faz
- Áreas separadas: Novo cliente / Clientes cadastrados / Configuração
- Cadastro completo (CEP/ViaCEP, segmento, atacado/varejo, Instagram obrigatório, Facebook opcional, logo atual, fotos, objetivo, orçamento/WhatsApp)
- Consulta pública real do Instagram (bio, foto, seguidores, posts, média de curtidas, data da consulta; aviso honesto se falhar; destaques reais em campo manual)
- Geração em etapas com progresso salvo e retomada: diagnóstico InstaScore + plano de melhorias, design system, 3 pacotes de identidade (logo 1 evolução fiel da original, capas de todos os destaques reais, banner Facebook 1640×720, downloads PNG/SVG), 3 bios Instagram + Facebook, calendário 30 dias com datas comerciais BR, vitrine 9 posts, 7 Stories diários, roteiro de Stories por destaque, 6 roteiros 40s Loja POP (gerar mais um / regerar com alterações), remarketing 30/60/180, campanha CMO 7 blocos (R$ 20,99/vídeo, C04 dia 7, checklist), mensagens WhatsApp e PDF de apresentação

## Agente de IA — stack gratuita por padrão
Texto GRÁTIS com fallback automático: Groq free (GPT-OSS 120B + Qwen 3.8 27B visão;
10 RPM, 100/dia, 8K TPM, 200K TPD) → OpenRouter modelos `:free` (20 RPM, 50/dia)
→ Gemini Flash free tier (quando o projeto permitir). Pagos (Together/OpenAI/
Anthropic/Meta) só com `AI_PROVIDER` forçado.
- `GROQ_API_KEY` — grátis em console.groq.com (recomendado)
- `OPENROUTER_API_KEY` — grátis em openrouter.ai (reserva :free)
- `GEMINI_API_KEY` — free tier quando o projeto Google permitir
Imagem GRÁTIS: SVG composto limpo (padrão) ou Pollinations sem chave via
`IMAGE_PROVIDER=pollinations` (1/45s, até 768px, com marca — não usar em logo final).
Fal/Replicate/GPT-Image são pagos e só com `IMAGE_PROVIDER` forçado.
Instagram GRÁTIS: consulta pública + campo manual; `APIFY_TOKEN` opcional
(plano free US$5/mês de crédito). RapidAPI só com `INSTAGRAM_PROVIDER=rapidapi`.
Sem chave gratuita, o sistema avisa e não finge geração.

## Banco (opcional)
`DATABASE_URL` (Postgres/Supabase) persiste os clientes entre aparelhos.
Sem banco, os clientes ficam no navegador (localStorage) e a tela avisa.

## Rodar local
`npm install && npm run dev`
