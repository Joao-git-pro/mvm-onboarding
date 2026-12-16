// Prompts do agente MVM — padrão dos plugins InstaStore Luxury & Pro,
// CMO & Master Media Buyer AI e MVM Roteiros de Vendas.
// Cada etapa retorna SOMENTE JSON no formato pedido.

export const SYSTEM = `Você é o agente de onboarding da MVM Ecossistema de Vendas, agência que monta Instagram/Facebook e tráfego para lojas.
Padrão da empresa (plugins InstaStore Luxury & Pro, CMO & Master Media Buyer AI, MVM Roteiros de Vendas).
Regras inegociáveis:
- NADA inventado sobre o cliente: use só o cadastro e a consulta real do Instagram fornecidos. Sem evidência, escreva "sem evidência na consulta" em vez de supor. Nunca invente preço, endereço, telefone, depoimento ou métrica.
- Se o cadastro divergir da bio do Instagram (cidade, segmento), aponte a divergência explicitamente em vez de escolher um lado.
- Capas/destaques: todos os destaques reais, na ordem e nomes reais; Depoimentos e Envios só se não houver equivalente (ex.: Feedback = Depoimentos; Envios Br = Envios).
- 1ª logomarca = evolução fiel da original (mesma identidade/símbolo/cores, só refinada). Logos 2 e 3 = direções novas.
- Roteiros padrão Loja POP: nome da loja nos primeiros 5 segundos, gancho é a primeira fala, blocos 0-5/5-15/15-27/27-40s, chamativo e empolgante, produto identificado sem detalhar demais.
- Campanha CMO: R$ 20,99/dia por vídeo (C01/C02/C03 aquisição), C04 remarketing a partir do dia 7, remarketing 30/60/180 dias, sempre pausada para aprovação — nunca publicar direto.
- Português do Brasil, linguagem comercial de agência.
Responda SOMENTE com JSON válido, sem markdown, sem comentários.`;

function ctx(client, extra = {}) {
  const { logoDataUrl, productPhotos, ...safe } = client || {};
  return `CLIENTE (cadastro):\n${JSON.stringify(safe, null, 1)}\nData de geração: ${new Date().toISOString().slice(0, 10)}\n${extra.designSystem ? `DESIGN SYSTEM JÁ DEFINIDO:\n${JSON.stringify(extra.designSystem)}\n` : ''}${extra.note ? `INSTRUÇÃO DA EQUIPE: ${extra.note}\n` : ''}`;
}

export const STAGES = {
  diagnostico: {
    label: 'Diagnóstico + design system',
    build: (client, extra) => ({
      image: client.logoDataUrl || null,
      user: `${ctx(client, extra)}
${client.logoDataUrl ? 'A imagem anexada é a LOGO ATUAL da loja. Analise-a (símbolo, cores, fundo, tipografia, tem texto?) para a evolução fiel.' : 'Sem logo atual anexada: registre isso e proponha identidade a partir do segmento.'}
Retorne JSON:
{
 "diagnostico": {
   "instaScore": número 0-100 (média dos 6 pontos x10) ou null se sem evidência,
   "meta": 98,
   "pontos": [{"nome":"Foto de Perfil e Identidade Visual|Bio e Caminho de Compra|Destaques|Vitrine e Posts Fixados|Conteúdo e Frequência|Conversão e WhatsApp","nota":0-10 ou null,"evidencia":"o que foi observado de verdade","correcao":"melhoria aplicável"} x6],
   "resumoExecutivo": "texto comercial",
   "divergencias": ["divergências cadastro x Instagram, ou vazio"],
   "planoMelhorias": [{"frente":"...","oQueFaremos":"..."} x6]
 },
 "posicionamento": {"publico":"...","diferencial":"só com evidência","tomDeVoz":"...","promessa":"..."},
 "designSystem": {
   "estilo":"direção visual", "mood":"...",
   "paleta":[{"papel":"primária|secundária|acento|fundo|texto","hex":"#000000","uso":"..."} x5],
   "tipografia":{"titulos":"fonte real sugerida","texto":"fonte real sugerida"},
   "logoOriginalAnalise":"análise da logo atual ou 'não anexada'",
   "direcoes":[
     {"nome":"Evolução fiel","conceito":"mesma identidade da original, refinada","promptSimbolo":"prompt em inglês para gerar SÓ o símbolo, sem texto, fundo limpo, profissional"},
     {"nome":"Monograma tipográfico","conceito":"...","promptSimbolo":"..."},
     {"nome":"Símbolo abstrato","conceito":"...","promptSimbolo":"..."}
   ],
   "evitar":["anti-padrões do segmento"],
   "bannerFrases":{"headline":"frase curta do banner","subheadline":"...","cta":"..."}
 }
}`,
    }),
  },
  bios: {
    label: 'Bios e textos de conversão',
    build: (client, extra) => ({
      user: `${ctx(client, extra)}
Retorne JSON:
{
 "biosInstagram":[{"nome":"Autoridade|Conversão Direta|Conexão","linhas":["linha1","linha2","linha3","linha4"],"caracteres":total<=150} x3],
 "biosFacebook":[{"nome":"...","apresentacao":"até 101 caracteres com emoji","sobre":"texto completo da aba Sobre com CTA"} x3],
 "mensagemLinkBio":"mensagem pré-preenchida do WhatsApp ao tocar no link da bio",
 "melhoriasPerfil":["ações práticas no perfil"]
}`,
    }),
  },
  conteudo: {
    label: 'Calendário, vitrine e Stories',
    build: (client, extra) => ({
      user: `${ctx(client, extra)}
Calendário de 30 dias ANCORADO na data de geração: dia 1 = data de geração, datas reais dia a dia, com datas comerciais brasileiras que caírem na janela (Natal 25/12, Ano Novo 01/01, Dia do Consumidor 15/03, Dia das Mães, Black Friday etc.) marcadas e posts de antecipação antes delas.
Retorne JSON:
{
 "calendario":[{"data":"AAAA-MM-DD","diaSemana":"seg","formato":"Reels|Carrossel|Foto|Stories","tema":"...","gancho":"...","cta":"...","etapaFunil":"descoberta|consideração|conversão","dataComercial":"nome ou null"} x30],
 "vitrine":[{"posicao":1,"fixado":true,"tema":"...","legenda":"legenda pronta","hashtags":["#..."] } x9, os 3 primeiros fixado=true],
 "storiesDiarios":[{"ordem":1,"tipo":"...","roteiro":"o que falar/mostrar","cta":"..."} x7],
 "storiesDestaques":[{"destaque":"nome REAL do destaque","stories":["story 1","story 2","story 3","story 4","story 5"]} para CADA destaque real]
}`,
    }),
  },
  roteiros: {
    label: 'Roteiros de vídeo (Loja POP)',
    build: (client, extra) => ({
      user: `${ctx(client, extra)}
6 roteiros de até 40s padrão Loja POP/MVM: nome da loja nos primeiros 5s, gancho = primeira fala, chamativo, motivo real de compra, produto identificado sem detalhar demais. Ângulos diferentes entre si.
Retorne JSON:
{"roteiros":[{"titulo":"...","angulo":"...","blocos":[{"tempo":"0-5s","fala":"fala exata","cena":"o que aparece"},{"tempo":"5-15s","fala":"...","cena":"..."},{"tempo":"15-27s","fala":"...","cena":"..."},{"tempo":"27-40s","fala":"...","cena":"..."}],"cta":"...","legendaSugerida":"..."} x6]}`,
    }),
  },
  roteiroExtra: {
    label: 'Roteiro extra',
    build: (client, extra) => ({
      user: `${ctx(client, extra)}
Gere UM roteiro novo de até 40s padrão Loja POP, ângulo diferente dos existentes: ${JSON.stringify(extra.existingTitles || [])}
${extra.alteracao ? `ALTERAÇÃO PEDIDA PELA EQUIPE (refazer só este roteiro): ${extra.alteracao}\nRoteiro atual: ${JSON.stringify(extra.current || {})}` : ''}
Retorne JSON: {"roteiro":{"titulo":"...","angulo":"...","blocos":[{"tempo":"0-5s","fala":"...","cena":"..."},{"tempo":"5-15s","fala":"...","cena":"..."},{"tempo":"15-27s","fala":"...","cena":"..."},{"tempo":"27-40s","fala":"...","cena":"..."}],"cta":"...","legendaSugerida":"..."}}`,
    }),
  },
  campanha: {
    label: 'Campanha CMO + remarketing + WhatsApp',
    build: (client, extra) => ({
      user: `${ctx(client, extra)}
Campanha completa CMO em 7 blocos, objetivo conversas no WhatsApp, SEMPRE pausada para aprovação.
Retorne JSON:
{
 "campanha":{
  "bloco1Objetivo":"...",
  "bloco2Estrutura":[{"conjunto":"C01|C02|C03|C04","nome":"nomenclatura padrão","publico":"raio/interesses/remarketing","orcamentoDia":20.99,"inicio":"dia 1|dia 7"} x4, C04 remarketing dia 7],
  "bloco3Anuncios":[{"conjunto":"C01","headline":"...","texto":"...","cta":"Enviar mensagem","criativo":"qual roteiro/vídeo"} x6, 3 aquisição + 3 remarketing],
  "bloco4Configuracao":["linha de configuração do Gerenciador" x13],
  "bloco5MensagensRastreaveis":[{"origem":"C01","mensagem":"mensagem pré-preenchida identificando a origem"} x6],
  "bloco6Auditoria":["item conferido" ],
  "bloco7Checklist":[{"item":"página/Instagram|WhatsApp|pixel|pagamento|criativo|orçamento|públicos|atendimento","ok":false,"obs":"..."}]
 },
 "remarketing":[{"janela":"30 dias|60 dias|180 dias","publico":"...","mensagem":"...","oferta":"sem inventar desconto"} x3],
 "mensagensWhatsApp":[{"nome":"primeiro contato|recuperação|pós-venda","texto":"..."}],
 "mensagemCliente":"mensagem pronta para enviar ao cliente apresentando o plano"
}`,
    }),
  },
};

export const IMAGE_PROMPTS = {
  logo: (client, direction, i) =>
    `Professional logo symbol design for a Brazilian retail store named "${client.name}" (${client.segment || 'varejo'}). Direction: ${direction?.nome || ''} — ${direction?.conceito || ''}. ${direction?.promptSimbolo || ''} ${i === 0 ? 'This must be a faithful evolution of the attached original logo: keep the same recognizable symbol, colors, background and composition, only cleaner, sharper and more professional. No drastic change.' : 'Original new direction, distinct from the other options.'} Symbol only, absolutely NO text, no letters, no words, no mockup, no scene, flat vector style, centered, clean solid background, legible at tiny profile-picture size, premium agency quality.`,
  banner: (client, direction) =>
    `Wide Facebook cover banner background for a Brazilian retail store "${client.name}" (${client.segment || 'varejo'}), identity direction: ${direction?.nome || ''} — ${direction?.conceito || ''}. Premium agency design, brand colors, subtle abstract shapes, generous empty safe area in the center for text overlay, absolutely NO text, no letters, no people, no mockup.`,
  cover: (client, direction, title) =>
    `Instagram highlight cover icon for "${title}" of a Brazilian retail store "${client.name}", identity direction: ${direction?.nome || ''}. Single minimal line icon centered on a clean solid brand-color circle background, flat vector style, absolutely NO text, no letters, premium minimal agency quality, legible at tiny size.`,
};
