// Consulta do Instagram — fluxo MVM: API de dados coleta o perfil bruto ->
// agente de texto gera o plano -> prompts visuais -> API de imagens gera as capas.
// GRÁTIS por padrão: consulta pública + campo manual. Apify entra se houver token
// (plano free: US$5/mês de crédito, sem cartão). RapidAPI é pago/opcional e só roda
// com INSTAGRAM_PROVIDER=rapidapi. Nada é inventado.
// Graph API: só para contas conectadas/autorizadas pelo cliente (exige app Meta +
// login do cliente); estrutura preparada na tela de Configuração, sem fingir conexão.
export const maxDuration = 120;

function normalize(x, source) {
  const posts = (x.posts || []).slice(0, 12);
  const likes = posts.map(p => p.likes).filter(v => v != null);
  return {
    username: x.username, fullName: x.fullName || null, biography: x.biography || '',
    externalUrl: x.externalUrl || null,
    followers: x.followers ?? null, following: x.following ?? null,
    postsCount: x.postsCount ?? null, profilePic: x.profilePic || null,
    isPrivate: !!x.isPrivate, isVerified: !!x.isVerified,
    highlightCount: x.highlightCount ?? null,
    highlights: x.highlights || null,
    posts, avgLikes: likes.length ? Math.round(likes.reduce((a, b) => a + b, 0) / likes.length) : null,
    lastPostDate: posts[0]?.date || null,
    consultedAt: new Date().toISOString(), source,
    highlightsNote: x.highlights?.length
      ? 'Títulos dos destaques coletados pela API de dados.'
      : 'Esta consulta não expõe os títulos dos destaques. Confira os nomes no perfil e cole no campo de destaques — nada será inventado.',
  };
}

async function viaApify(u) {
  const actor = process.env.APIFY_INSTAGRAM_ACTOR || 'apify~instagram-scraper';
  const r = await fetch(`https://api.apify.com/v2/acts/${actor}/run-sync-get-dataset-items?timeout=110`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.APIFY_TOKEN}` },
    body: JSON.stringify({
      directUrls: [`https://www.instagram.com/${u}/`],
      resultsType: 'details', resultsLimit: 1,
    }),
  });
  if (!r.ok) throw new Error('Apify ' + r.status);
  const items = await r.json();
  const x = Array.isArray(items) ? items[0] : null;
  if (!x || x.error) throw new Error('Apify sem dados');
  const posts = (x.latestPosts || []).map(p => ({
    caption: (p.caption || '').slice(0, 220),
    likes: p.likesCount ?? null, comments: p.commentsCount ?? null,
    date: p.timestamp || null, isVideo: p.type === 'Video',
  }));
  return normalize({
    username: x.username || u, fullName: x.fullName, biography: x.biography,
    externalUrl: x.externalUrl, followers: x.followersCount, following: x.followsCount,
    postsCount: x.postsCount, profilePic: x.profilePicUrlHD || x.profilePicUrl,
    isPrivate: x.private, isVerified: x.verified,
    highlightCount: x.highlightReelCount ?? null,
    highlights: Array.isArray(x.highlights) ? x.highlights.map(h => h.title || h).filter(Boolean) : null,
    posts,
  }, 'apify');
}

async function viaRapidApi(u) {
  const host = process.env.RAPIDAPI_INSTAGRAM_HOST;
  const path = process.env.RAPIDAPI_INSTAGRAM_PATH || '/user/info?username={username}';
  const r = await fetch(`https://${host}${path.replace('{username}', encodeURIComponent(u))}`, {
    headers: { 'X-RapidAPI-Key': process.env.RAPIDAPI_KEY, 'X-RapidAPI-Host': host },
  });
  if (!r.ok) throw new Error('RapidAPI ' + r.status);
  const d = await r.json();
  const x = d.data?.user || d.data || d.user || d;
  if (!x || !(x.username || x.full_name || x.fullName)) throw new Error('RapidAPI sem dados');
  return normalize({
    username: x.username || u, fullName: x.full_name || x.fullName,
    biography: x.biography || x.bio, externalUrl: x.external_url || x.externalUrl,
    followers: x.edge_followed_by?.count ?? x.follower_count ?? x.followersCount,
    following: x.edge_follow?.count ?? x.following_count ?? x.followsCount,
    postsCount: x.edge_owner_to_timeline_media?.count ?? x.media_count ?? x.postsCount,
    profilePic: x.profile_pic_url_hd || x.profile_pic_url || x.profilePicUrl,
    isPrivate: x.is_private ?? x.isPrivate, isVerified: x.is_verified ?? x.isVerified,
    highlightCount: x.highlight_reel_count ?? null, posts: [],
  }, 'rapidapi');
}

async function viaPublico(u) {
  const r = await fetch(`https://www.instagram.com/api/v1/users/web_profile_info/?username=${encodeURIComponent(u)}`, {
    headers: { 'x-ig-app-id': '936619743392459', 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36', 'Accept-Language': 'pt-BR' },
  });
  if (r.status === 404) { const e = new Error(`@${u} não encontrado no Instagram. Confira o @.`); e.status = 404; throw e; }
  if (!r.ok) throw new Error('bloqueado ' + r.status);
  const d = await r.json(); const x = d.data?.user;
  if (!x) throw new Error('sem dados');
  const edges = x.edge_owner_to_timeline_media?.edges || [];
  const posts = edges.slice(0, 12).map(e => ({
    caption: (e.node.edge_media_to_caption?.edges?.[0]?.node?.text || '').slice(0, 220),
    likes: e.node.edge_liked_by?.count ?? e.node.edge_media_preview_like?.count ?? null,
    comments: e.node.edge_media_to_comment?.count ?? null,
    date: e.node.taken_at_timestamp ? new Date(e.node.taken_at_timestamp * 1000).toISOString() : null,
    isVideo: !!e.node.is_video,
  }));
  return normalize({
    username: x.username, fullName: x.full_name, biography: x.biography,
    externalUrl: x.external_url, followers: x.edge_followed_by?.count,
    following: x.edge_follow?.count, postsCount: x.edge_owner_to_timeline_media?.count,
    profilePic: x.profile_pic_url_hd || x.profile_pic_url,
    isPrivate: x.is_private, isVerified: x.is_verified,
    highlightCount: x.highlight_reel_count ?? null, posts,
  }, 'publico');
}

export async function GET(req) {
  const u = new URL(req.url).searchParams.get('username')?.replace('@', '').trim();
  if (!u) return Response.json({ error: 'Informe o @' }, { status: 400 });
  const routes = [];
  if ((process.env.INSTAGRAM_PROVIDER || '').toLowerCase() === 'rapidapi' && process.env.RAPIDAPI_KEY && process.env.RAPIDAPI_INSTAGRAM_HOST) routes.push(viaRapidApi);
  else if (process.env.APIFY_TOKEN) routes.push(viaApify);
  routes.push(viaPublico);
  let lastErr;
  for (const route of routes) {
    try { return Response.json(await route(u)); }
    catch (e) { if (e.status === 404) return Response.json({ error: e.message }, { status: 404 }); lastErr = e; }
  }
  return Response.json({ error: 'Não foi possível consultar o perfil agora (privado, bloqueio do Instagram ou API de dados indisponível). O plano segue só com o cadastro e os destaques preenchidos manualmente — nada será inventado.' }, { status: 502 });
}
