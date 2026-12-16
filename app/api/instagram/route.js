export async function GET(req){
  const u=new URL(req.url).searchParams.get('username')?.replace('@','').trim();
  if(!u) return Response.json({error:'Informe o @'},{status:400});
  try{
    const r=await fetch(`https://www.instagram.com/api/v1/users/web_profile_info/?username=${encodeURIComponent(u)}`,{
      headers:{'x-ig-app-id':'936619743392459','User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36','Accept-Language':'pt-BR'}
    });
    if(r.status===404) return Response.json({error:`@${u} não encontrado no Instagram. Confira o @.`},{status:404});
    if(!r.ok) throw new Error('bloqueado '+r.status);
    const d=await r.json(); const x=d.data?.user;
    if(!x) throw new Error('sem dados');
    const edges=x.edge_owner_to_timeline_media?.edges||[];
    const posts=edges.slice(0,12).map(e=>({
      caption:(e.node.edge_media_to_caption?.edges?.[0]?.node?.text||'').slice(0,220),
      likes:e.node.edge_liked_by?.count??e.node.edge_media_preview_like?.count??null,
      comments:e.node.edge_media_to_comment?.count??null,
      date:e.node.taken_at_timestamp?new Date(e.node.taken_at_timestamp*1000).toISOString():null,
      isVideo:!!e.node.is_video,
    }));
    const likes=posts.map(p=>p.likes).filter(v=>v!=null);
    return Response.json({
      username:x.username, fullName:x.full_name, biography:x.biography,
      externalUrl:x.external_url||null,
      followers:x.edge_followed_by?.count, following:x.edge_follow?.count,
      postsCount:x.edge_owner_to_timeline_media?.count,
      profilePic:x.profile_pic_url_hd||x.profile_pic_url,
      isPrivate:!!x.is_private, isVerified:!!x.is_verified,
      highlightCount:x.highlight_reel_count??null,
      posts, avgLikes:likes.length?Math.round(likes.reduce((a,b)=>a+b,0)/likes.length):null,
      lastPostDate:posts[0]?.date||null,
      consultedAt:new Date().toISOString(),
      highlightsNote:'O Instagram não expõe os títulos dos destaques nesta consulta pública. Confira os nomes no perfil e cole no campo de destaques — nada será inventado.',
    });
  }catch(e){
    return Response.json({error:'Não foi possível consultar o perfil público agora (privado ou bloqueio do Instagram). O plano segue só com o cadastro e os destaques preenchidos manualmente — nada será inventado.'},{status:502});
  }
}
