(async function(){
var B=String(window.__dalB||"https://fatih2222.github.io/Dal/"),D=document,L=location,R="dal-bm-box";
function Q(x,r){return(r||D).querySelector(x)}
function QA(x){return Array.prototype.slice.call(D.querySelectorAll(x))}
function sl(ms){return new Promise(function(r){setTimeout(r,ms)})}
function mk(t,css,txt){var e=D.createElement(t);if(css)e.style.cssText=css;if(txt!=null)e.textContent=txt;return e}
function cl(){var o=Q("#"+R);if(o)o.remove()}
function box(title,sub,btns,err){
cl();
var o=mk("div","position:fixed;left:0;right:0;margin:0 auto;bottom:16px;width:min(440px,calc(100vw - 24px));z-index:2147483647;background:#fff;color:#1F1B2E;border:2px solid "+(err?"#B3261E":"#7C3AED")+";border-radius:18px;padding:16px;font:16px/1.4 system-ui,sans-serif;box-shadow:0 8px 32px rgba(0,0,0,.4);box-sizing:border-box;text-align:left");
o.id=R;
o.append(mk("div","font-weight:700;font-size:17px;margin-bottom:4px;word-break:break-word",title));
o.append(mk("div","color:"+(err?"#B3261E":"#5B5670")+";margin-bottom:12px;font-size:15px",sub));
var row=mk("div","display:flex;gap:8px;flex-wrap:wrap");
btns.forEach(function(b){
var x=mk("button","flex:1 1 auto;min-height:48px;padding:0 16px;border-radius:24px;font:700 16px system-ui,sans-serif;cursor:pointer;border:2px solid #7C3AED;"+(b[2]?"background:#7C3AED;color:#fff":"background:#fff;color:#6D28D9"),b[0]);
x.type="button";
x.onclick=function(){b[1](x)};
row.append(x)
});
o.append(row);
D.body.append(o);
return o
}
function fail(t,s){box(t,s,[["Kapat",cl]],1)}
function sec(s){return String(s).trim().split(":").reduce(function(a,b){return a*60+(+b||0)},0)}
function fmt(n){n=Math.max(0,Math.floor(n));var h=Math.floor(n/3600),m=Math.floor((n-h*3600)/60),s=n-h*3600-m*60;return(h?h+":"+(m<10?"0":"")+m:m)+":"+(s<10?"0":"")+s}
try{
var u=new URL(L.href),id=null;
if(/(^|\.)youtube\.com$/.test(u.hostname)){
id=u.searchParams.get("v");
var mm=u.pathname.match(/^\/(?:shorts|live|embed)\/([\w-]{11})/);
if(!id&&mm)id=mm[1]
}
if(!id||!/^[\w-]{11}$/.test(id)){fail("Önce bir YouTube videosu aç","Bu yer imi bir YouTube videosunun sayfasında çalışır. Videoyu aç, sonra yer imine tekrar dokun.");return}
box("Dal","Altyazı aranıyor…",[["Kapat",cl]]);
var meta=null,caps=null;
function take(p){
if(!p||!p.videoDetails||p.videoDetails.videoId!==id)return;
if(!meta)meta=p.videoDetails;
var t=p.captions&&p.captions.playerCaptionsTracklistRenderer&&p.captions.playerCaptionsTracklistRenderer.captionTracks;
if(!caps&&t&&t.length)caps=t
}
try{var pl=Q("#movie_player")||Q(".html5-video-player");if(pl&&pl.getPlayerResponse)take(pl.getPlayerResponse())}catch(e){}
try{take(window.ytInitialPlayerResponse)}catch(e){}
if(!caps){
try{
var html=await(await fetch("/watch?v="+id,{credentials:"include"})).text();
var mt=html.match(/ytInitialPlayerResponse\s*=\s*(\{[\s\S]+?\})\s*;\s*(?:var\s|<\/script>)/);
if(mt)take(JSON.parse(mt[1]))
}catch(e){}
}
var lines=[],how="";
if(caps){
var en=caps.filter(function(t){return/^en($|[-_])/i.test(t.languageCode||"")});
var tr=en.filter(function(t){return t.kind!=="asr"})[0]||en[0],tl="";
if(!tr){tr=caps.filter(function(t){return t.isTranslatable!==false})[0];tl="&tlang=en"}
if(tr&&tr.baseUrl){
try{
var cu=new URL(tr.baseUrl,L.href);
cu.protocol=L.protocol;cu.host=L.host;
cu.searchParams.set("fmt","json3");
var tu=cu.toString()+tl;
var txt=await(await fetch(tu,{credentials:"include"})).text();
if(txt&&txt.length>20){
var j=JSON.parse(txt);
(j.events||[]).forEach(function(e){
if(!e.segs)return;
var s=e.segs.map(function(g){return g.utf8||""}).join("").replace(/\s+/g," ").trim();
if(s)lines.push([Math.floor((e.tStartMs||0)/1000),s])
});
how="a"
}
}catch(e){}
}
}
function evs(j,out){
(j.events||[]).forEach(function(e){
if(!e.segs)return;
var s=e.segs.map(function(g){return g.utf8||""}).join("").replace(/\s+/g," ").trim();
if(s)out.push([Math.floor((e.tStartMs||0)/1000),s])
})
}
if(lines.length<2){
var pp=Q("#movie_player")||Q(".html5-video-player"),on=false,prev=null,played=false,cap=null,su=null,po=null;
var okU=function(n){return n.indexOf("/api/timedtext")>0&&n.indexOf("v="+id)>0&&/[?&]lang=en(&|$)/.test(n)&&n.indexOf("tlang=")<0};
var oOpen=XMLHttpRequest.prototype.open,oSend=XMLHttpRequest.prototype.send,oFetch=window.fetch;
function keep(b){if(typeof b==="string"&&b.length>20&&!cap)cap=b}
function dec(x){
var r;
try{
if(x.responseType===""||x.responseType==="text")r=x.responseText;
else if(x.responseType==="json")r=JSON.stringify(x.response);
else if(x.responseType==="arraybuffer"&&x.response)r=new TextDecoder().decode(x.response);
else if(x.responseType==="blob"&&x.response&&x.response.text){x.response.text().then(keep);return}
}catch(e){}
keep(r)
}
try{
if(performance.setResourceTimingBufferSize)performance.setResourceTimingBufferSize(5000);
if(window.PerformanceObserver){po=new PerformanceObserver(function(l){l.getEntries().forEach(function(e){if(okU(e.name)&&e.name.indexOf("pot=")>0)su=e.name})});po.observe({entryTypes:["resource"]})}
}catch(e){}
try{
XMLHttpRequest.prototype.open=function(m,u){try{this.__dalU=String(u)}catch(e){}return oOpen.apply(this,arguments)};
XMLHttpRequest.prototype.send=function(){
var x=this;
try{if(x.__dalU&&okU(x.__dalU))x.addEventListener("loadend",function(){dec(x)})}catch(e){}
return oSend.apply(this,arguments)
};
window.fetch=function(a){
var p=oFetch.apply(this,arguments);
try{
var u=typeof a==="string"?a:a&&a.url;
if(u&&okU(String(u)))p.then(function(r){r.clone().text().then(keep)}).catch(function(){})
}catch(e){}
return p
}
}catch(e){}
try{
if(pp&&pp.setOption){
box("Dal","İngilizce altyazı okunuyor…",[["Kapat",cl]]);
try{prev=pp.getOption("captions","track")}catch(e){}
pp.loadModule("captions");on=true;
var other=null,hasMan=false,hasAsr=false;
(caps||[]).forEach(function(t){
var c=t.languageCode||"";
if(/^en($|[-_])/i.test(c)){if(t.kind==="asr")hasAsr=true;else hasMan=true}
else if(!other)other=c
});
var want=(!hasMan&&hasAsr)?{languageCode:"en",kind:"asr"}:{languageCode:"en"};
if(other){pp.setOption("captions","track",{languageCode:other});await sl(500)}
pp.setOption("captions","track",want);
var nz=0,wa=0,gr=0,pl1=0;
for(var z=0;z<200&&nz<40&&!cap;z++){
if(pp.classList.contains("ad-showing")){
if(!wa)box("Dal","Reklam bitince altyazı okunacak…",[["Kapat",cl]]);
nz=0;wa=1
}else{
if(wa){pp.setOption("captions","track",want);wa=0}
nz++;
if(nz===12&&!su&&!pl1){var vv=Q("video");if(vv&&vv.paused&&pp.playVideo){pp.playVideo();played=true}pl1=1}
}
if(su)gr++;
if(gr>8)break;
await sl(250)
}
}
}catch(e){}
try{XMLHttpRequest.prototype.open=oOpen;XMLHttpRequest.prototype.send=oSend;window.fetch=oFetch}catch(e){}
try{if(po)po.disconnect()}catch(e){}
try{
if(played&&pp.pauseVideo)pp.pauseVideo();
if(on){
if(prev&&prev.languageCode)pp.setOption("captions","track",prev);
else pp.unloadModule("captions")
}
}catch(e){}
try{
if(cap){var l1=[];evs(JSON.parse(cap),l1);if(l1.length>1){lines=l1;how="c"}}
}catch(e){}
if(lines.length<2&&su){
try{
var t2=await(await oFetch(su,{credentials:"include"})).text();
if(t2&&t2.length>20){var l2=[];evs(JSON.parse(t2),l2);if(l2.length>1){lines=l2;how="p"}}
}catch(e){}
}
}
if(lines.length<2){
var S="ytd-transcript-segment-renderer,ytm-transcript-segment-renderer,transcript-segment-view-model";
box("Dal","Transkript paneli açılıyor…",[["Kapat",cl]]);
var clicked=false;
for(var i=0;i<36&&!Q(S);i++){
if(!clicked){
var bt=Q("ytd-video-description-transcript-section-renderer button")||Q("ytm-video-description-transcript-section-renderer button")||Q("[target-id=engagement-panel-searchable-transcript] button")||Q("button[aria-label*=ranscript],button[aria-label*=ranskript]");
if(bt){bt.click();clicked=true}
}
await sl(250)
}
await sl(300);
var got=[];
QA(S).forEach(function(e){
var a=Q(".segment-timestamp,.ytwTranscriptSegmentViewModelTimestamp,[class*=imestamp]:not([class*=A11y])",e),b=Q(".segment-text,[role=text],.ytAttributedStringHost,yt-formatted-string",e);
var tt=a?a.textContent.trim():"",x=(b&&b!==a?b.textContent:"").replace(/\s+/g," ").trim();
if(/^\d+(:\d{1,2}){1,2}$/.test(tt)&&x)got.push([sec(tt),x])
});
if(got.length>lines.length){lines=got;how="b"}
}
if(lines.length<2){
if(caps&&!caps.some(function(t){return/^en($|[-_])/i.test(t.languageCode||"")}))fail("İngilizce altyazı yok","Bu videonun İngilizce altyazısı bulunamadı. Başka bir video dene.");
else if(!caps&&!Q("ytd-video-description-transcript-section-renderer,ytm-video-description-transcript-section-renderer"))fail("Bu videoda altyazı yok","Videonun altyazısı ya da transkripti bulunamadı. Altyazılı bir video seç.");
else if(/^m\./.test(L.hostname))fail("Mobil sitede transkript alınamadı","Chrome’da ⋮ menüsünden “Masaüstü sitesi”ni işaretle, sayfa yenilenince yer imine tekrar dokun.");
else fail("Transkript alınamadı","YouTube altyazıyı vermedi. Sayfayı yenileyip yer imine bir kez daha dokun; olmazsa transkripti elle kopyala.");
return
}
var title=(meta&&meta.title)||D.title.replace(/\s*-\s*YouTube$/,""),ch=(meta&&meta.author)||"",dur=+((meta&&meta.lengthSeconds)||0);
if(!dur){var vd=Q("video");if(vd&&isFinite(vd.duration))dur=Math.round(vd.duration)}
var json=JSON.stringify({v:1,id:id,title:title.slice(0,200),channel:ch.slice(0,100),dur:dur,lines:lines});
var bytes=new TextEncoder().encode(json);
try{
var cs=new CompressionStream("gzip"),w=cs.writable.getWriter();
w.write(bytes);w.close();
bytes=new Uint8Array(await new Response(cs.readable).arrayBuffer())
}catch(e){}
var bin="";
for(var k=0;k<bytes.length;k+=8192)bin+=String.fromCharCode.apply(null,bytes.subarray(k,k+8192));
var pay=btoa(bin).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
var link=B+"#vadd="+pay;
var plain="https://www.youtube.com/watch?v="+id+"\n\n"+lines.map(function(l){return fmt(l[0])+"\n"+l[1]}).join("\n");
function copy(btn){
var done=function(){btn.textContent="Kopyalandı"};
var old=function(){
var ta=mk("textarea","position:fixed;left:0;top:0;opacity:0");
ta.value=plain;D.body.append(ta);ta.focus();ta.select();
var ok=false;
try{ok=D.execCommand("copy")}catch(e){}
ta.remove();
if(ok)done();else btn.textContent="Kopyalanamadı"
};
if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(plain).then(done,old);
else old()
}
var wd=lines.slice(0,60).map(function(l){return l[1]}).join(" ").toLowerCase().match(/[a-zçğıöşü']+/g)||[],en=wd.filter(function(w){return/^(the|and|to|of|is|that|you|in|it|we|a|i|this|for|was|have)$/.test(w)}).length,eng=wd.length<8||en/wd.length>0.12;
var o=box(title,lines.length+" satır, zamanlı"+(ch?" · "+ch:"")+(eng?"":". Metin İngilizce görünmüyor: YouTube senin dilindeki transkripti verdi. Transkript panelinde dili İngilizce yapıp yer imine tekrar dokun."),[
["Dal’a ekle",function(){window.open(link,"_blank")},1],
["Kopyala",copy],
["Kapat",cl]
],!eng);
o.setAttribute("data-dal-lines",String(lines.length));
o.setAttribute("data-dal-how",how);
o.__dal={link:link,plain:plain,lines:lines,title:title,channel:ch,dur:dur,how:how}
}catch(e){fail("Bir şey ters gitti",String(e&&e.message||e))}
})();
