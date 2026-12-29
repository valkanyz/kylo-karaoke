'use strict';
const $=q=>document.querySelector(q), $$=q=>[...document.querySelectorAll(q)];
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const norm=s=>s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/['’`]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const fmt=n=>n.toLocaleString('en-US'), label=v=>v===0?'Built-in':v<0?'USB':'Vol. '+v;
const badge=v=>'<span class="source '+(v===0?'':v<0?'usb':'pack')+'">'+label(v)+'</span>';
const display=s=>['OPM','K-POP','J-POP','R&B'].includes(s)?s:s.slice(0,1)+s.slice(1).toLowerCase();
const perPage=50, storeKey='kylo-karaoke-list-v1';
const count=new Map(), sources=new Set(), cats=new Set(), genres=new Set();
const rows=SONGS.map(([n,t,a,v,c,g],i)=>{
  count.set(n,1+(count.get(n)||0));
  if(v>0)sources.add(v);
  if(c)cats.add(c);
  if(g)g.split('/').forEach(x=>genres.add(x));
  const title=norm(t),artist=norm(a),words=[title,artist,n].join(' ');
  return {n,t,a,v,c,g,i,title,artist,words,short:title.replaceAll(' ','')+' '+artist.replaceAll(' ',''),key:[v,n,t,a,i].join('|')};
});
function populate(name,values,format){
  for(const val of values)$(name).add(new Option(format(val),val));
}
populate('#vol',[...sources].sort((a,b)=>a-b),v=>'Volume '+v);
populate('#category',[...cats].sort(),display);
populate('#genre',[...genres].sort(),display);
let saved=new Set();
try{const local=JSON.parse(localStorage.getItem(storeKey)||'[]');saved=new Set(rows.filter(r=>local.includes(r.key)).map(r=>r.key))}catch{}
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const sort={
  title:(a,b)=>cmp(a.title,b.title)||cmp(a.artist,b.artist)||a.n-b.n,
  artist:(a,b)=>cmp(a.artist,b.artist)||sort.title(a,b),
  number:(a,b)=>a.n-b.n||sort.title(a,b),
  recent:(a,b)=>b.v-a.v||sort.title(a,b)
};
const orders={};
for(const [name,fn] of Object.entries(sort))orders[name]=rows.slice().sort(fn);
let source='all',mine=false,page=0,found=[],timer;
const search=$('#search'),modal=$('#modal'),panel=$('#panel');
function toast(msg){
  clearTimeout(timer);$('#toast').textContent=msg;
  timer=setTimeout(()=>$('#toast').textContent='',2000);
}
function toggle(r){
  const b=saved.has(r.key);
  if(b)saved.delete(r.key);else saved.add(r.key);
  try{localStorage.setItem(storeKey,JSON.stringify([...saved]));if(!modal.open)toast(b?'Removed from My list':'Saved to My list')}
  catch{if(!modal.open)toast('Saved for this visit only')}
  const pos=window.scrollY;
  render(false);window.scrollTo(0,pos);
}
function card(r){
  const on=saved.has(r.key);
  return '<div class="row song" data-id="'+r.i+'"><div class="code">'+r.n+(count.get(r.n)>1?'<small class="shared">Shared no.</small>':'')+'</div>'+
    '<button class="title" aria-label="'+esc(r.t+' by '+r.a+', number '+r.n)+'">'+esc(r.t)+'</button><div class="artist">'+esc(r.a)+'</div>'+badge(r.v)+
    '<button class="like" aria-label="Save '+esc(r.t)+'" aria-pressed="'+on+'">'+icon('heart')+'</button></div>';
}
function render(reset=true){
  if(reset)page=0;
  const raw=search.value.trim(),query=norm(raw),tokens=query.split(' ').filter(Boolean);
  const vol=$('#vol').value,cat=$('#category').value,genre=$('#genre').value,field=$('#field').value;
  $('#packTools').hidden=source!=='packs';
  $('#packInfo').textContent=vol?'20 songs':'260 songs';
  $('#usbTools').hidden=source!=='usb';
  $('#catLabel').hidden=$('#genreLabel').hidden=source==='usb';
  search.placeholder=({title:'Search song titles',artist:'Search artists',number:'Search song numbers'})[field]||'Search title, artist or song number';
  search.inputMode=field==='number'?'numeric':'search';
  const filterCount=[field,cat,genre].filter(Boolean).length;
  $('#filters').classList.toggle('active',!!filterCount);$('#filterCount').hidden=!filterCount;$('#filterCount').textContent=filterCount;
  $('#clear').hidden=!raw;$('kbd').hidden=!!raw;
  $('#saved').setAttribute('aria-pressed',mine);$('#savedCount').textContent=saved.size;
  $$('[data-src]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.src===source));
  $('#remove').hidden=!(mine||filterCount||raw||source!=='all');
  const ord=$('#sortBy').value;
  found=orders[ord].filter(r=>{
    if(mine&&!saved.has(r.key))return false;
    if((source==='usb'&&r.v!==-1)||(source==='built'&&r.v!==0)||(source==='packs'&&r.v<1))return false;
    if((vol&&r.v!==+vol)||(cat&&cat!==r.c)||(genre&&!r.g.split('/').includes(genre)))return false;
    if(field && raw){
      if(field==='number')return r.n.includes(raw);
      const value=r[field];
      if(!tokens.length)return (field==='title'?r.t:r.a).includes(raw);
      return tokens.every(q=>value.includes(q)||value.replaceAll(' ','').includes(q));
    }
    return !raw||(tokens.length?tokens.every(q=>r.words.includes(q)||r.short.includes(q)):(r.t+' '+r.a).includes(raw));
  });
  if(query&&ord==='title'){
    const score=r=>r.n===query?-1:r.title===query?0:r.artist===query?1:r.n.startsWith(query)?2:r.title.startsWith(query)?3:r.artist.startsWith(query)?4:r.title.includes(query)?5:6;
    found.sort((a,b)=>score(a)-score(b));
  }
  let n=found.length, pages=Math.ceil(n/perPage);
  page=Math.max(0,Math.min(page,pages-1));
  $('#total').textContent=fmt(n)+(mine?' saved':n===1?' result':n===rows.length?' listings':' results');
  $('#results').innerHTML=found.slice(page*perPage,(page+1)*perPage).map(card).join('');
  $('#paging').hidden=pages<=1;$('#page').textContent=(page+1)+' / '+pages;
  $('#prev').disabled=!page;$('#next').disabled=page+1>=pages;
  $('#empty').hidden=n>0;$$('.mix').forEach(b=>b.disabled=!n);
  if(!n){
    const empty=mine&&!saved.size;
    $('#empty h2').textContent=empty?'Your list is empty':'No matching songs';
    $('#empty p').textContent=empty?'Tap a heart to save songs on this device.':'Try fewer words or clear your filters.';
  }
}
function topOfList(){window.scrollTo(0,Math.max(0,$('header').offsetHeight-45))}
function refresh(){render();if($('.searchBox').classList.contains('docked'))topOfList()}
function filters(open){panel.hidden=!open;$('#filters').setAttribute('aria-expanded',open)}
function resetFilters(){for(const el of $$('select:not(#sortBy)'))el.value=''}
function reset(){
  source='all';search.value='';mine=false;resetFilters();filters(false);$('#sortBy').value='title';refresh();
}
function show(html){
  $('#content').innerHTML=html;
  if(!modal.open)modal.showModal();
}
function detail(r,random=false){
  let subtitle=[r.c&&display(r.c),r.g&&r.g.split('/').map(display).join(' / ')].filter(Boolean).join(' · ');
  const on=saved.has(r.key);
  show(badge(r.v)+'<h2 id="dialogTitle">'+esc(r.t)+'</h2><div>'+esc(r.a)+'</div>'+
   '<div class="big">'+r.n+'</div><p>'+(r.v<0?'Keep the song USB connected.':r.v?'Requires song update volume '+r.v+'.':'Built into the Soprano 10 Digital.')+'</p>'+
   (count.get(r.n)>1?'<p class="warn">The catalog lists more than one song for this number. Check the title on the player.</p>':'')+
   (subtitle?'<small>'+esc(subtitle)+'</small>':'')+
   '<div class="tools"><button class="solid" id="addSong" aria-pressed="'+on+'">'+icon('heart')+(on?'Saved':'Save song')+'</button>'+
   (random?'<button id="again">'+icon('shuffle')+'Another</button>':'<button id="copyNumber">'+icon('copy')+'Copy number</button>')+'</div>');
  $('#addSong').onclick=()=>{toggle(r);detail(r,random);$('#addSong').focus()};
  if(random)$('#again').onclick=()=>pick(r);
  else $('#copyNumber').onclick=e=>copy(e.currentTarget,r.n);
}
async function copy(button,str){
  try{await navigator.clipboard.writeText(str);button.textContent='Copied!'}
  catch{const el=document.createElement('input');el.readOnly=true;el.value=str;button.replaceWith(el);el.focus();el.select()}
}
function pick(old){
  const pool=found.length>1?found.filter(r=>r!==old):found;
  if(pool.length)detail(pool[Math.floor(Math.random()*pool.length)],true);
}
$('#results').onclick=e=>{
  const el=e.target.closest('.song');if(!el)return;
  const r=rows[el.dataset.id];
  if(e.target.closest('.like')){
    toggle(r);if(!e.detail)$('#results [data-id="'+r.i+'"] .like')?.focus({preventScroll:true});
  }else detail(r);
};
$('#saved').onclick=()=>{const want=!mine;reset();mine=want;refresh()};
$('#filters').onclick=()=>{filters(panel.hidden);if(!panel.hidden)topOfList()};
$('#reset').onclick=()=>{for(const el of $$('#panel select'))el.value='';refresh()};
$('#remove').onclick=$('#empty button').onclick=reset;
$('#clear').onclick=()=>{search.value='';refresh();search.focus()};
search.oninput=refresh;
for(const s of $$('select'))s.onchange=()=>{if(s.id==='vol'&&s.value)source='packs';refresh()};
for(const b of $$('[data-src]'))b.onclick=()=>{source=b.dataset.src;$('#vol').value='';if(source==='usb'){$('#category').value='';$('#genre').value=''}refresh()};
for(const b of $$('.mix'))b.onclick=()=>pick();
$('#prev').onclick=()=>{page--;render(false);topOfList()};
$('#next').onclick=()=>{page++;render(false);topOfList()};
$('.close').onclick=()=>modal.close();
modal.onclick=e=>{if(e.target===modal){const b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)modal.close()}};
$('#share').onclick=()=>{
  const link='https://valkanyz.github.io/kylo-karaoke/';
  show('<h2 id="dialogTitle">Share Kylo Karaoke</h2><img src="qr.svg" alt="Scan to open Kylo Karaoke"><p>Scan the code to open the songbook on your phone.</p><button class="solid" id="copyLink">'+icon('copy')+'Copy link</button>');
  $('#copyLink').onclick=e=>copy(e.currentTarget,link);
};
$('#about').onclick=()=>show('<h2 id="dialogTitle">About Kylo Karaoke</h2><p>Search by artist, title, or number. Choose Custom songs for USB extras, or Song packs to pick a volume. Tap a song to see its number.</p><p>10,000 built-in listings, 260 songs from 13 updates, and 112 USB extras. Pack songs require that volume to be installed. USB extras need the drive connected.</p><p>The official catalog uses 49 numbers more than once. Those entries are marked “Shared no.”</p><p>My list is saved only in this browser.</p>');
document.addEventListener('keydown',e=>{
  if(modal.open||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key==='/'&&e.target!==search){e.preventDefault();search.focus()}
  if(e.key==='Escape'&&e.target===search){e.preventDefault();$('#clear').click()}
});
const dock=()=>$('.searchBox').classList.toggle('docked',$('.searchBox').getBoundingClientRect().top<=0);
window.addEventListener('scroll',dock,{passive:true});dock();render();
