'use strict';
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const labels = {
  en: {
    profile:'Overview', certs:'Certifications', share:'Share profile', eyebrow:'Certificate Portfolio',
    info:'Course details', courseCode:'Course code',
    browse:'View certificates', download:'Download CV', sort:'Sort certificates', recent:'Newest first', old:'Oldest first',
    az:'Name A–Z', view:'Layout', grid:'Grid view', list:'List view', top:'Back to top', close:'Close',
    zoom:'Enlarge certificate', issuer:'Issued by', holder:'Issued to', date:'Issue date', serial:'Credential ID',
    copyID:'Copy credential ID', pass:'Share', pdf:'Open PDF', copied:'Link copied', idCopied:'Credential ID copied'
  },
  th: {
    profile:'หน้าแรก', certs:'ใบรับรอง', share:'แชร์โปรไฟล์', eyebrow:'แฟ้มสะสมใบรับรอง',
    info:'รายละเอียดหลักสูตร', courseCode:'รหัสหลักสูตร',
    browse:'ดูใบรับรอง', download:'ดาวน์โหลด CV', sort:'เรียงใบรับรอง', recent:'ใหม่สุดก่อน', old:'เก่าสุดก่อน',
    az:'ชื่อ A–Z', view:'มุมมอง', grid:'แบบตาราง', list:'แบบรายการ', top:'กลับด้านบน', close:'ปิด',
    zoom:'ขยายใบรับรอง', issuer:'ออกโดย', holder:'ผู้ได้รับใบรับรอง', date:'วันที่ออก', serial:'รหัสใบรับรอง',
    copyID:'คัดลอกรหัสใบรับรอง', pass:'แชร์', pdf:'เปิด PDF', copied:'คัดลอกลิงก์แล้ว', idCopied:'คัดลอกรหัสใบรับรองแล้ว'
  }
};
const store = {
  read(key){ try { return localStorage.getItem('sj.'+key) } catch { return null } },
  save(key, value){ try { localStorage.setItem('sj.'+key,value) } catch {} }
};
const detail = $('#detail'), zoom = $('#zoom-view'), cards = $('#cards');
const home = new URL(location.href);
home.hash = '';
home.search = '';
let lang = store.read('lang') === 'th' || (!store.read('lang') && navigator.language.startsWith('th')) ? 'th' : 'en';
let active = null;
let previousFocus = null;
function dateText(record, full=false) {
  return new Intl.DateTimeFormat(lang==='th'?'th-TH-u-ca-gregory':'en-GB',
    {day:'numeric',month:full?'long':'short',year:'numeric',timeZone:'UTC'}).format(new Date(record.date));
}
function icon(id){
  return '<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
}
function localized(item, key){
  return lang==='th' && item[key+'Th'] ? item[key+'Th'] : item[key];
}
function setField(el, item, key){
  el.lang = lang==='th' && item[key+'Th'] ? 'th' : 'en';
  el.textContent = localized(item,key) || '';
}
function paintCards(){
  const order = $('#sort').value;
  const items = portfolio.credentials.slice().sort((a,b) => order === 'name' ? localized(a,'title').localeCompare(localized(b,'title'),lang) :
    order === 'new' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date));
  cards.replaceChildren();
  $('#total').textContent = items.length;
  for (const item of items) {
    const link = document.createElement('a');
    link.className = 'card';
    link.href = '#certificate/' + item.slug;
    link.setAttribute('aria-haspopup','dialog');
    link.setAttribute('aria-label',item.code+' · '+localized(item,'title')+' · '+dateText(item));
    link.innerHTML = '<div class="picture"><img alt=""><span class="expand">'+icon('expand')+
      '</span></div><div class="card-body"><h3 lang="en"></h3><p lang="en"></p><time>'+icon('calendar')+'</time></div>';
    link.querySelector('img').src = item.slug+'.webp';
    setField(link.querySelector('h3'),item,'title');
    setField(link.querySelector('p'),item,'issuer');
    link.querySelector('time').dateTime = item.date;
    link.querySelector('time').append(dateText(item));
    link.addEventListener('click',e=>{
      if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey) return;
      e.preventDefault();
      previousFocus = link;
      history.pushState({fromGallery:true},'',link.hash);
      route();
    });
    cards.append(link);
  }
}
function setLang(value){
  lang=value;
  document.documentElement.lang=lang;
  all('[data-i]').forEach(el=>el.textContent=labels[lang][el.dataset.i]);
  all('[data-lang]').forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.lang===lang));
  all('[data-label]').forEach(el=>{
    el.title=labels[lang][el.dataset.label];
    el.setAttribute('aria-label',el.title);
  });
  paintCards();
}
function setView(layout){
  cards.classList.toggle('list',layout==='list');
  all('[data-layout]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.layout===layout));
}
function highlight(){
  const root = document.documentElement;
  const bottom = window.scrollY > 20 && Math.ceil(window.scrollY+innerHeight) >= root.scrollHeight-4;
  const collection = $('#certifications').getBoundingClientRect().top <= innerHeight*.4 || bottom;
  all('nav a').forEach((link,index)=>{
    if(index===Number(collection)) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
}
function route(){
  const cert = portfolio.credentials.find(item=>location.hash==='#certificate/'+item.slug);
  if(zoom.open)zoom.close();
  $('#detail-note').hidden = true;
  $('#notice').hidden = true;
  active = cert || null;
  if(!active){
    if(detail.open){
      detail.close();
      previousFocus?.focus({preventScroll:true});
      previousFocus=null;
    }
    document.title=portfolio.name+' | '+labels[lang].eyebrow;
    return;
  }
  document.title = active.code+' | '+portfolio.name;
  $('#code').textContent = active.code;
  setField($('#cert-title'),active,'title');
  $('#issued').textContent = dateText(active,true);
  $('#serial').closest('div').hidden = !active.serial;
  $('#serial').textContent = active.serial ? active.code+'-'+active.serial : '';
  setField($('#issuer'),active,'issuer');
  $('#info').closest('div').hidden = !active.info;
  setField($('#info'),active,'info');
  $('#course-code').closest('div').hidden = !active.courseCode;
  $('#course-code').textContent = active.courseCode ? active.courseCode + (active.pds ? ' · PDS '+active.pds : '') : '';
  // Use a fresh image so a previous credential can never appear under a new title.
  const image = new Image();
  image.id='preview-img';
  image.decoding='sync';
  image.alt=portfolio.name+' · '+localized(active,'title');
  image.src=active.slug+'.webp';
  $('#preview-img').replaceWith(image);
  $('#pdf').href=active.slug+'.pdf';
  if(!detail.open)detail.showModal();
  detail.scrollTop=0;
}
function dismiss(){
  if(history.state?.fromGallery) history.back();
  else {
    history.replaceState(null,'',location.pathname+location.search);
    route();
  }
}
function enlarge(){
  const enlarged=$('#preview-img').cloneNode();
  enlarged.id='large-img';
  $('#large-img').replaceWith(enlarged);
  zoom.setAttribute('aria-label',localized(active,'title'));
  zoom.showModal();
  zoom.scrollLeft=0;
  zoom.scrollTop=0;
}
let timeout;
function notify(text,sticky=false){
  const el=detail.open ? $('#detail-note') : $('#notice');
  clearTimeout(timeout);
  el.textContent=text;
  el.hidden=false;
  timeout=setTimeout(()=>el.hidden=true,sticky?14000:3000);
}
async function copyText(value,key){
  try { await navigator.clipboard.writeText(value); notify(labels[lang][key]) }
  catch { notify(value,true) }
}
async function share(cert){
  const url=location.protocol==='file:'?new URL('https://sxetron2.github.io/certificates/'):new URL(home);
  if(cert)url.hash='certificate/'+cert.slug;
  if(navigator.share){
    try { await navigator.share({title:cert?localized(cert,'title')+' · '+portfolio.name:portfolio.name,url:url.href});return }
    catch(err){if(err.name==='AbortError')return}
  }
  await copyText(url.href,'copied');
}
all('[data-lang]').forEach(btn=>btn.addEventListener('click',()=>{
  setLang(btn.dataset.lang);
  store.save('lang',lang);
  document.title=portfolio.name+' | '+labels[lang].eyebrow;
}));
all('[data-layout]').forEach(btn=>btn.addEventListener('click',()=>{
  setView(btn.dataset.layout);
  store.save('view',btn.dataset.layout);
}));
$('#sort').addEventListener('change',paintCards);
$('#dismiss').addEventListener('click',dismiss);
$('#enlarge').addEventListener('click',enlarge);
$('.close-zoom').addEventListener('click',()=>zoom.close());
zoom.addEventListener('click',e=>{if(e.target===zoom||e.target===$('#large-img'))zoom.close()});
detail.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
detail.addEventListener('click',e=>{if(e.target===detail)dismiss()});
$('.share-profile').addEventListener('click',()=>share(null));
$('#share-cert').addEventListener('click',()=>share(active));
$('.copy-id').addEventListener('click',()=>copyText($('#serial').textContent,'idCopied'));
window.addEventListener('hashchange',route);
window.addEventListener('popstate',route);
window.addEventListener('scroll',highlight,{passive:true});
window.addEventListener('resize',highlight);
setLang(lang);
setView(store.read('view')||'grid');
route();
highlight();
