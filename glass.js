/* Hintergrundauswahl und Lichtbrechung */
Object.assign(T.de,{bg:'Hell / Dunkel',wall:'Hintergrund',photo:'Eigenes Foto',plain:'Ohne',glass:'Glas',clear:'Klar',milky:'Milchig',photoFail:'Dieses Bild konnte nicht geladen werden.',photoFull:'Das Foto bleibt nur bis zum Schließen, weil der Speicher voll ist.'});
Object.assign(T.en,{bg:'Light / dark',wall:'Background',photo:'Own photo',plain:'None',glass:'Glass',clear:'Clear',milky:'Frosted',photoFail:'This image could not be loaded.',photoFull:'Storage is full, so the photo only lasts until you close the app.'});

/* Eingebaute Hintergründe: gestaffelte Wellen in vier Farben plus Sonne */
const WALLS={
  see:['#bfe3ee','#7cc0d8','#3d8fb5','#1f5f86','#fff3d6'],
  sand:['#fbe3c8','#f3b78a','#dd7f5f','#a94f4c','#fff6e6'],
  wald:['#dcebc9','#9cc58d','#4f9271','#23594f','#fdf6c9'],
  bluete:['#fde0e6','#f6a9bd','#d96a94','#8c3f78','#fff1dc'],
  nacht:['#131a3a','#24356b','#1c5a78','#0c2438','#f2e7c4']
};
const DARK_WALLS=['nacht'];
const wallUrl=k=>{
  const c=WALLS[k];
  return 'url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1200" preserveAspectRatio="xMidYMid slice"><rect width="1600" height="1200" fill="'+c[0]+'"/><circle cx="1080" cy="330" r="150" fill="'+c[4]+'"/>'+
    '<path d="M0 470C300 330 520 620 860 480S1380 380 1600 500V1200H0Z" fill="'+c[1]+'"/><path d="M0 720C260 820 480 560 820 700S1340 860 1600 660V1200H0Z" fill="'+c[2]+'"/><path d="M0 960C320 840 620 1060 940 940S1420 900 1600 980V1200H0Z" fill="'+c[3]+'"/></svg>')+'")';
};
const wallEl=document.createElement('div');wallEl.id='wall';document.body.prepend(wallEl);
let photo=localStorage.getItem('wmt-photo'),wall=localStorage.getItem('wmt-wall')||'see';

const box=$('settingsModal').querySelector('.box');
box.insertBefore(Object.assign(document.createElement('div'),{innerHTML:
  '<span class="wtitle" data-t="wall"></span><div class="walls">'+
  Object.keys(WALLS).map(k=>'<button data-wall="'+k+'" aria-label="'+k+'"></button>').join('')+
  '<button data-wall="plain" data-t="plain"></button><button data-wall="photo" data-t="photo"></button></div>'+
  '<input id="photoFile" type="file" accept="image/*" hidden><p id="wallMsg" class="err" role="alert"></p>'+
  '<label class="wtitle"><span data-t="glass"></span><input id="milk" type="range" min="0" max="100"></label><div class="ends"><span data-t="clear"></span><span data-t="milky"></span></div>'
}),$('installBtn'));

function showWall(){
  if(wall==='photo'&&!photo)wall='see';
  wallEl.style.backgroundImage=wall==='plain'?'none':wall==='photo'?'url("'+photo+'")':wallUrl(wall);
  document.querySelectorAll('[data-wall]').forEach(b=>{
    const k=b.dataset.wall;b.setAttribute('aria-pressed',k===wall);
    if(WALLS[k])b.style.backgroundImage=wallUrl(k);
  });
}
function setMode(m){if($('bgSelect').value!==m){$('bgSelect').value=m;$('bgSelect').dispatchEvent(new Event('change'))}}
function chooseWall(k,mode){
  wall=k;try{localStorage.setItem('wmt-wall',k)}catch(e){}
  showWall();if(mode)setMode(mode);
}
document.querySelector('.walls').onclick=e=>{
  const b=e.target.closest('[data-wall]');if(!b)return;
  $('wallMsg').textContent='';
  if(b.dataset.wall==='photo')$('photoFile').click();
  else chooseWall(b.dataset.wall,b.dataset.wall==='plain'?null:DARK_WALLS.includes(b.dataset.wall)?'dark':'light');
};
$('photoFile').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  const url=URL.createObjectURL(f);
  try{
    const img=new Image();img.src=url;await img.decode();
    const draw=(max,q)=>{
      const s=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight)),c=document.createElement('canvas');
      c.width=Math.max(1,Math.round(img.naturalWidth*s));c.height=Math.max(1,Math.round(img.naturalHeight*s));
      c.getContext('2d').drawImage(img,0,0,c.width,c.height);return c.toDataURL('image/jpeg',q);
    };
    photo=draw(1920,.82);
    try{localStorage.setItem('wmt-photo',photo)}catch(x){
      photo=draw(1100,.7);
      try{localStorage.setItem('wmt-photo',photo)}catch(y){$('wallMsg').textContent=t('photoFull')}
    }
    /* Helligkeit messen, damit die Schrift zum Foto passt */
    const p=document.createElement('canvas');p.width=p.height=16;const g=p.getContext('2d');g.drawImage(img,0,0,16,16);
    const d=g.getImageData(0,0,16,16).data;let l=0;for(let i=0;i<d.length;i+=4)l+=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2];
    chooseWall('photo',l/256<115?'dark':'light');
  }catch(x){$('wallMsg').textContent=t('photoFail')}
  finally{URL.revokeObjectURL(url)}
};
const milk=v=>document.documentElement.style.setProperty('--milk',v/100);
$('milk').value=localStorage.getItem('wmt-milk')||40;milk($('milk').value);
$('milk').oninput=e=>{milk(e.target.value);try{localStorage.setItem('wmt-milk',e.target.value)}catch(x){}};

/* Lichtbrechung am Rand: kann nur Chromium (PC). Safari zeigt Glas mit Unschärfe und Glanzkanten. */
if(/Chrome\//.test(navigator.userAgent)&&!/iPhone|iPad/.test(navigator.userAgent)){
  const NS='http://www.w3.org/2000/svg',svg=document.createElementNS(NS,'svg');
  svg.setAttribute('width',0);svg.setAttribute('height',0);svg.style.position='absolute';svg.setAttribute('aria-hidden','true');document.body.append(svg);
  let n=0;
  const lens=el=>{
    const w=el.offsetWidth,h=el.offsetHeight;if(!w||!h||el._s===w+'x'+h)return;el._s=w+'x'+h;
    const r=Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius)||0,w/2,h/2),bez=Math.min(26,h/2.2),k=2;
    const c=document.createElement('canvas');c.width=Math.ceil(w/k);c.height=Math.ceil(h/k);
    const g=c.getContext('2d'),im=g.createImageData(c.width,c.height),d=im.data;
    for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
      const px=(x+.5)*k-w/2,py=(y+.5)*k-h/2,qx=Math.abs(px)-w/2+r,qy=Math.abs(py)-h/2+r;
      const mx=Math.max(qx,0),my=Math.max(qy,0),len=Math.hypot(mx,my);
      const dist=r-len-Math.min(Math.max(qx,qy),0);
      let nx=0,ny=0;if(len>0){nx=mx/len;ny=my/len}else if(qx>qy)nx=1;else ny=1;
      const m=dist<bez?Math.pow(1-Math.max(dist,0)/bez,2):0,i=(y*c.width+x)*4;
      d[i]=128-Math.sign(px)*nx*m*127;d[i+1]=128-Math.sign(py)*ny*m*127;d[i+2]=128;d[i+3]=255;
    }
    g.putImageData(im,0,0);
    if(!el._f){el._f=document.createElementNS(NS,'filter');el._f.id='lens'+(++n);svg.append(el._f)}
    el._f.setAttribute('color-interpolation-filters','sRGB');
    for(const [a,v] of [['x',0],['y',0],['width',w],['height',h],['filterUnits','userSpaceOnUse'],['primitiveUnits','userSpaceOnUse']])el._f.setAttribute(a,v);
    el._f.innerHTML='<feImage href="'+c.toDataURL()+'" x="0" y="0" width="'+w+'" height="'+h+'" preserveAspectRatio="none" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="70" xChannelSelector="R" yChannelSelector="G"/>';
    el.style.setProperty('--lens','url(#'+el._f.id+')');
  };
  const ro=new ResizeObserver(es=>es.forEach(e=>lens(e.target)));
  document.querySelectorAll('section,.tabs,.acc-btn,#settingsBtn').forEach(el=>ro.observe(el));
}
applyLang();showWall();
