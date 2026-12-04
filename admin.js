const DEFAULT_CATEGORIES = [
  {key:"cee",name:"SAJAD"},{key:"weeknd",name:"GERAMY"},
  {key:"drake",name:"SAMI LOW"},{key:"all",name:"سایر"},{key:"sajad",name:"دریای تنها / سایر"}
];
const $ = id => document.getElementById(id);
let categories = DEFAULT_CATEGORIES.slice();
let songs = [];
const picked = {};
function renderCategories(selected){
  const select=$("artistKey");
  select.innerHTML=categories.map(c=>`<option value="${esc(c.key)}">${esc(c.name)}</option>`).join("");
  if(selected && categories.some(c=>c.key===selected)) select.value=selected;
  else select.value=categories[0]?.key||"all";
}
function makeKey(name){return "custom_"+name.trim().toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g,"_")+"_"+Date.now().toString(36);}
function fa(n){ return Number(n).toLocaleString("fa-IR"); }
let activeCategory="";
function renderCategoryBar(){
  if(activeCategory&&!categories.some(c=>c.key===activeCategory))activeCategory="";
  $("catBar").innerHTML=[{key:"",name:"همه"},...categories].map(c=>`<button type="button" class="btn btn-ghost${c.key===activeCategory?" active":""}" data-cat="${esc(c.key)}">${esc(c.name)} (${fa(songs.filter(s=>!c.key||s.artistKey===c.key).length)})</button>`).join("");
}
$("catBar").addEventListener("click",e=>{
  const b=e.target.closest("[data-cat]");if(!b)return;
  activeCategory=b.dataset.cat;
  if(activeCategory&&!$("editId").value)$("artistKey").value=activeCategory;
  render();
});
function render(){
  renderCategoryBar();
  $("totalCount").textContent=fa(songs.length);
  $("audioCount").textContent=fa(songs.filter(s=>s.type==="audio").length);
  $("videoCount").textContent=fa(songs.filter(s=>s.type==="video").length);
  $("listCount").textContent=fa(songs.length)+" مورد";
  const q=$("search").value.trim().toLowerCase(), f=$("filter").value;
  const filtered=songs.filter(s=>(!activeCategory||s.artistKey===activeCategory)&&(f==="all"||s.type===f)&&(`${s.title} ${s.artist}`.toLowerCase().includes(q)));
  $("songList").innerHTML=filtered.map(s=>`
    <article class="song-row">
      ${s.cover?`<img class="cover" src="${esc(s.cover)}" onerror="this.style.display='none'" alt="">`:`<div class="cover">♫</div>`}
      <div class="song-meta"><strong>${esc(s.title)}</strong><small>${esc(s.artist)} <span class="tag">${s.type==="video"?"ویدیو":"آهنگ"}</span></small></div>
      <div class="row-actions"><button class="icon-btn" title="ویرایش" data-edit="${esc(s.id)}">✎</button><button class="icon-btn delete" title="حذف" data-delete="${esc(s.id)}">×</button></div>
    </article>`).join("");
  $("emptyState").hidden=filtered.length>0;
}
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function cleanPath(v){
  let p=v.trim().replace(/^["']+|["']+$/g,"");
  if(/^(https?:|data:|blob:)/i.test(p)) return p;
  p=p.replace(/\\/g,"/");
  const m=p.match(/(?:^|\/)((?:COVER|SONG|VIDEO)\/[^/]+)$/i);
  return m?m[1]:p;
}
["cover","media"].forEach(id=>$(id).addEventListener("change",()=>{$(id).value=cleanPath($(id).value);}));
document.querySelectorAll("[data-pick]").forEach(input=>{
  input.addEventListener("change",()=>{
    const file=input.files[0];if(!file)return;
    const id=input.dataset.pick;
    const video=file.type.startsWith("video/");
    if(file.size>50*1024*1024){alert("فایل بزرگ‌تر از ۵۰ مگابایته.");input.value="";return;}
    const folder=id==="cover"?"COVER":video?"VIDEO":"SONG";
    const path=folder+"/"+Date.now()+"-"+file.name.replace(/[^A-Za-z0-9\u0600-\u06ff._-]+/g,"_");
    picked[id]={file,path};
    $(id).value=path;
    if(id==="media")$("type").value=video?"video":"audio";
    input.value="";
  });
});
function resetForm(){ delete picked.cover;delete picked.media;$("songForm").reset();renderCategories();$("editId").value="";$("formTitle").textContent="افزودن محتوای جدید";$("saveBtn").textContent="ذخیره محتوا"; }
$("songForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const id=$("editId").value;
  const item={id:id||String(Date.now()),title:$("title").value.trim(),artist:$("artist").value.trim(),artistKey:$("artistKey").value,type:$("type").value,cover:cleanPath($("cover").value),media:cleanPath($("media").value)};
  const category=categories.find(c=>c.key===item.artistKey);
  const ok=await publish(async()=>{
    for(const key of ["cover","media"]){
      const p=picked[key];
      if(p && p.path===item[key]) item[key]=await uploadFile(p);
    }
  },data=>{
    if(category && !data.categories.some(c=>c.key===category.key)) data.categories.push(category);
    data.songs=data.songs.some(s=>s.id===item.id)?data.songs.map(s=>s.id===item.id?item:s):[item,...data.songs];
  });
  if(ok)resetForm();
});
$("cancelBtn").addEventListener("click",resetForm);
$("addCategoryBtn").addEventListener("click",async()=>{
  const name=$("newCategory").value.trim();
  const status=$("categoryStatus");
  if(!name){status.textContent="اول اسم دسته را داخل کادر بنویس.";status.classList.add("error");$("newCategory").focus();return;}
  if(categories.some(c=>c.name.trim().toLowerCase()===name.toLowerCase())){
    status.textContent="این دسته از قبل وجود دارد.";status.classList.add("error");return;
  }
  const key=makeKey(name);
  if(!await publish(null,data=>data.categories.push({key,name})))return;
  renderCategories(key);
  activeCategory=key;render();
  $("newCategory").value="";
  status.textContent="دسته «"+name+"» اضافه شد و در فهرست بالا انتخاب شد.";
  status.classList.remove("error");
});
$("newCategory").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();$("addCategoryBtn").click();}});
document.querySelectorAll("[data-paste]").forEach(btn=>{
  btn.addEventListener("click",async()=>{
    const field=$(btn.dataset.paste);
    try{
      if(navigator.clipboard && window.isSecureContext){
        const value=await navigator.clipboard.readText();
        if(value){field.value=value.trim();field.dispatchEvent(new Event("input",{bubbles:true}));field.focus();}
        else {field.focus();alert("کلیپ‌بورد خالی است؛ داخل کادر نگه دار و Paste را بزن.");}
      }else{
        field.focus();
        const value=prompt("لینک کپی‌شده را اینجا Paste کن:");
        if(value!==null)field.value=value.trim();
      }
    }catch(err){
      field.focus();
      const value=prompt("دسترسی مستقیم به کلیپ‌بورد ممکن نیست. لینک را اینجا Paste کن:");
      if(value!==null)field.value=value.trim();
    }
  });
});
$("search").addEventListener("input",render);$("filter").addEventListener("change",render);
$("songList").addEventListener("click",e=>{
  const edit=e.target.closest("[data-edit]"), del=e.target.closest("[data-delete]");
  if(edit){const s=songs.find(x=>x.id===edit.dataset.edit);if(!s)return;
    $("editId").value=s.id;$("title").value=s.title;$("artist").value=s.artist;renderCategories(s.artistKey||"all");$("type").value=s.type||"audio";$("cover").value=s.cover||"";$("media").value=s.media||"";
    $("formTitle").textContent="ویرایش محتوا";$("saveBtn").textContent="ثبت تغییرات";window.scrollTo({top:0,behavior:"smooth"});
  }
  if(del){const s=songs.find(x=>x.id===del.dataset.delete);if(s&&confirm(`محتوای «${s.title}» حذف شود؟`)){publish(null,data=>{data.songs=data.songs.filter(x=>x.id!==s.id);}).then(ok=>{if(ok&&$("editId").value===s.id)resetForm();});}}
});
$("exportBtn").addEventListener("click",()=>{
  const blob=new Blob([JSON.stringify(songs,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download="music045-songs.json";a.click();URL.revokeObjectURL(url);
});
renderCategories();
render();
loadSettings();
refresh();

// ---------- GitHub ----------
const SETTINGS_KEY="music045_github_v1";
let busy=false;
function settings(){return {owner:$("ghOwner").value.trim(),repo:$("ghRepo").value.trim(),branch:$("ghBranch").value.trim()||"main",token:$("ghToken").value.trim()};}
function loadSettings(){
  let s={};try{s=JSON.parse(localStorage.getItem(SETTINGS_KEY))||{};}catch{}
  if(location.hostname.endsWith(".github.io")){
    const owner=location.hostname.split(".")[0], first=location.pathname.split("/")[1];
    s.owner=s.owner||owner;
    s.repo=s.repo||(first&&!first.endsWith(".html")?first:owner+".github.io");
  }
  $("ghOwner").value=s.owner||"";$("ghRepo").value=s.repo||"";$("ghBranch").value=s.branch||"main";$("ghToken").value=s.token||"";
}
function status(text,error){$("ghStatus").textContent=text;$("ghStatus").classList.toggle("error",!!error);}
async function api(path,options={}){
  const s=settings();
  const url=`https://api.github.com/repos/${s.owner}/${s.repo}/contents/${path.split("/").map(encodeURIComponent).join("/")}`;
  const res=await fetch(options.method?url:url+"?ref="+encodeURIComponent(s.branch),{...options,cache:"no-store",headers:{Authorization:"Bearer "+s.token,Accept:"application/vnd.github+json"}});
  if(!res.ok){
    const err=new Error({401:"توکن اشتباه یا منقضی شده.",403:"توکن مجوز Contents: Read and write نداره (یا محدودیت درخواست).",404:"ریپو، برنچ یا فایل پیدا نشد؛ تنظیمات و دسترسی توکن رو چک کن.",409:"تداخل ذخیره‌سازی؛ دوباره امتحان کن.",422:"گیت‌هاب درخواست رو قبول نکرد."}[res.status]||"خطای گیت‌هاب "+res.status);
    err.status=res.status;throw err;
  }
  return res.json();
}
const toBase64=blob=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result.split(",")[1]||"");r.onerror=()=>no(r.error);r.readAsDataURL(blob);});
async function put(path,blob,sha){
  return api(path,{method:"PUT",body:JSON.stringify({message:"panel: "+path,content:await toBase64(blob),branch:settings().branch,sha})});
}
async function uploadFile(p){
  status("در حال آپلود "+p.file.name+" ... صفحه رو نبند.");
  try{await put(p.path,p.file);}
  catch(err){if(err.status!==422)throw err;await api(p.path);} // already uploaded on an earlier try
  return p.path;
}
async function readRemote(){
  const f=await api("songs.json");
  const bytes=Uint8Array.from(atob(f.content.replace(/\s/g,"")),c=>c.charCodeAt(0));
  return {sha:f.sha,data:JSON.parse(new TextDecoder().decode(bytes))};
}
function show(data){songs=data.songs;categories=data.categories;renderCategories($("artistKey").value);render();}
async function refresh(){
  try{
    const s=settings();
    if(s.token&&s.owner&&s.repo){show((await readRemote()).data);status("به گیت‌هاب وصل شد ✓");}
    else{$("ghBox").open=true;let d=window.SEED;try{const r=await fetch("songs.json",{cache:"no-store"});if(r.ok)d=await r.json();}catch{}show(d);status("برای انتشار، تنظیمات گیت‌هاب رو وارد کن.");}
  }catch(err){status(err.message,true);}
}
async function publish(upload,change){
  const s=settings();
  if(!s.owner||!s.repo||!s.token){status("اول یوزرنیم، ریپو و توکن رو وارد و ذخیره کن.",true);alert("تنظیمات گیت‌هاب کامل نیست.");return false;}
  if(busy){alert("صبر کن کار قبلی تموم بشه.");return false;}
  busy=true;$("saveBtn").disabled=true;
  try{
    await readRemote();
    if(upload)await upload();
    status("در حال انتشار...");
    const {sha,data}=await readRemote();
    change(data);
    await put("songs.json",new Blob([JSON.stringify(data,null,2)]),sha);
    show(data);status("منتشر شد ✓ یکی دو دقیقه دیگه روی سایت دیده می‌شه.");
    return true;
  }catch(err){status(err.message,true);alert("انتشار انجام نشد: "+err.message);return false;}
  finally{busy=false;$("saveBtn").disabled=false;}
}
$("ghSave").addEventListener("click",()=>{
  try{localStorage.setItem(SETTINGS_KEY,JSON.stringify(settings()));}catch{}
  refresh();
});
