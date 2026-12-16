# MVM Onboarding de Clientes

Sistema de onboarding de clientes da MVM Ecossistema de Vendas, com agente de IA embutido.
Produção: https://mvm-onboarding-jao20.vercel.app

## O que faz
- Áreas separadas: Novo cliente / Clientes cadastrados / Configuração
- Cadastro completo (CEP/ViaCEP, segmento, atacado/varejo, Instagram obrigatório, Facebook opcional, logo atual, fotos, objetivo, orçamento/WhatsApp)
- Consulta pública real do Instagram (bio, foto, seguidores, posts, média de curtidas, data da consulta; aviso honesto se falhar; destaques reais em campo manual)
- Geração em etapas com progresso salvo e retomada: diagnóstico InstaScore + plano de melhorias, design system, 3 pacotes de identidade (logo 1 evolução fiel da original, capas de todos os destaques reais, banner Facebook 1640×720, downloads PNG/SVG), 3 bios Instagram + Facebook, calendário 30 dias com datas comerciais BR, vitrine 9 posts, 7 Stories diários, roteiro de Stories por destaque, 6 roteiros 40s Loja POP (gerar mais um / regerar com alterações), remarketing 30/60/180, campanha CMO 7 blocos (R$ 20,99/vídeo, C04 dia 7, checklist), mensagens WhatsApp e PDF de apresentação

## Agente de IA (chave no servidor)
Configure UMA das variáveis na Vercel (Settings → Environment Variables) e faça redeploy.
Prioridade: Meta > OpenAI > Anthropic > Gemini (`AI_PROVIDER` força um provedor).
- `MODEL_API_KEY` — Meta Model API (dev.meta.ai), modelo `muse-wonder-1.0`, texto (imagem via SVG composto ou outra chave)
- `OPENAI_API_KEY` — texto + imagem
- `ANTHROPIC_API_KEY` — texto (Claude); imagem cai para SVG composto
- `GEMINI_API_KEY` — texto + imagem
Modelos opcionais: `MODEL_API_MODEL`, `OPENAI_MODEL`, `OPENAI_IMAGE_MODEL`, `ANTHROPIC_MODEL`, `GEMINI_MODEL`, `GEMINI_IMAGE_MODEL`.
Sem chave, o sistema avisa e não finge geração.

## Banco (opcional)
`DATABASE_URL` (Postgres/Supabase) persiste os clientes entre aparelhos.
Sem banco, os clientes ficam no navegador (localStorage) e a tela avisa.

## Rodar local
`npm install && npm run dev`
