# MVM Onboarding de Clientes

Sistema de onboarding de clientes da MVM Ecossistema de Vendas: cadastro da loja (CEP com busca automática, segmento, atacado/varejo, Instagram obrigatório, Facebook opcional, logo atual), consulta pública do Instagram, 3 pacotes de identidade (logo + capas de todos os destaques reais + banner do Facebook 1640×720) e geração do plano completo no padrão da empresa — diagnóstico com InstaScore, 3 bios, calendário de 30 dias com datas comerciais, vitrine de 9 posts, Stories, 6 roteiros de até 40s (padrão Loja POP) e campanha CMO em 7 blocos (R$ 20,99/vídeo, remarketing, sempre pausada).

## Rodar local

```bash
npm install
cp .env.example .env.local   # preencha as chaves
npm run dev
```

## Variáveis de ambiente (Vercel → Settings → Environment Variables)

| Variável | Obrigatória | Para quê |
|---|---|---|
| `OPENAI_API_KEY` | Sim, para gerar o plano | Geração dos textos do plano (diagnóstico, bios, calendário, roteiros, campanha). Sem ela o sistema avisa e não finge geração. |
| `OPENAI_MODEL` | Não | Modelo usado (padrão `gpt-4o-mini`). |
| `DATABASE_URL` | Não | Postgres/Supabase para persistir clientes entre aparelhos. Sem ela, cadastros ficam no navegador (localStorage). |

Depois de configurar as variáveis na Vercel, faça um redeploy para valerem.

## Regras do padrão MVM

- 1ª logomarca = evolução fiel da logo atual; pacotes 2 e 3 = novas direções.
- Capas para **todos** os destaques reais do perfil, na ordem e com os nomes reais; Depoimentos/Envios só se não houver equivalente.
- Nada inventado sobre o cliente: se a consulta do Instagram falhar ou o perfil for privado, o sistema avisa e pede preenchimento manual.
- Campanha sempre em rascunho pausado; publicação exige acesso Meta do cliente com consentimento, sem guardar senha.
