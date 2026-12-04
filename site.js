(async function(){
  const $=id=>document.getElementById(id);
  const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const src=v=>esc(/^(https?:|data:|blob:)/i.test(v)?v:String(v).split("/").map(encodeURIComponent).join("/"));
  let data=window.SEED, active="";
  try{const r=await fetch("songs.json",{cache:"no-store"});if(r.ok)data=await r.json();}catch{}
  $("songs").innerHTML=data.songs.map(s=>`<article class="song"><div class="art">${s.cover?`<img src="${src(s.cover)}" alt="" loading="lazy" onerror="this.replaceWith('♫')">`:"♫"}</div><div><h3>${esc(s.title)}</h3><p>${esc(s.artist)}</p></div>${s.type==="video"?`<video controls preload="metadata" src="${src(s.media)}"></video>`:`<audio controls preload="none" src="${src(s.media)}"></audio>`}</article>`).join("");
  const cards=[...$("songs").children];
  cards.forEach((c,i)=>{if(data.songs[i].type==="video"){c.className="song clip";c.querySelector(".art").remove();c.prepend(c.querySelector("video"));$("videos").append(c);}});
  function filter(){
    const q=$("search").value.trim().toLowerCase();let n=0;
    data.songs.forEach((s,i)=>{const ok=(!active||s.artistKey===active)&&`${s.title} ${s.artist}`.toLowerCase().includes(q);cards[i].style.display=ok?"":"none";if(ok)n++;else cards[i].querySelector("audio,video").pause();});
    $("empty").hidden=n>0;
    $("videoBox").hidden=![...$("videos").children].some(c=>c.style.display!=="none");
    $("cats").innerHTML=[{key:"",name:"همه"},...data.categories].map(c=>`<button class="${c.key===active?"on":""}" data-key="${esc(c.key)}">${esc(c.name)}</button>`).join("");
  }
  $("cats").addEventListener("click",e=>{const b=e.target.closest("button");if(b){active=b.dataset.key;filter();}});
  $("search").addEventListener("input",filter);
  document.addEventListener("play",e=>document.querySelectorAll("audio,video").forEach(m=>{if(m!==e.target)m.pause();}),true);
  ["play","pause","ended"].forEach(t=>document.addEventListener(t,e=>e.target.closest(".song")?.classList.toggle("playing",!e.target.paused&&!e.target.ended&&e.target.tagName==="AUDIO"),true));
  filter();
})();
