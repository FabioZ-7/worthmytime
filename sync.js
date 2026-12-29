/* Worth my time: Konto, Synchronisierung, Tabs und Installation.
   Wird nach dem Script in index.html geladen und benutzt dessen S, T, t(), LANG, CUR usw. */

/* Firebase-Projekt "ziel-kalender" (wird mitbenutzt). Diese Daten sind nicht geheim,
   geschützt wird alles durch die Firestore-Regeln: users/{uid}/... nur für den Besitzer. */
const FIREBASE_CONFIG={
  apiKey:'AIzaSyD2EYWX8sLZAR-Dz4Ykr6IDfLxa75iqM1A',
  authDomain:'ziel-kalender-61712.firebaseapp.com',
  projectId:'ziel-kalender-61712',
  appId:'1:263352411189:web:d2492d0d42d757cc47fd7c'
};
const FIREBASE_SDK='https://www.gstatic.com/firebasejs/10.14.1/';

Object.assign(T.de,{
  account:'Konto',tabIncome:'Einkommen',tabFixed:'Fixkosten',tabItems:'Gegenstände',
  email:'E-Mail',password:'Passwort',login:'Anmelden',signup:'Konto erstellen',forgot:'Passwort vergessen?',logout:'Abmelden',
  accHint:'Melde dich auf PC und Handy mit demselben Konto an. Dann hast du überall dieselben Daten.',
  signedInAs:'Angemeldet als',
  stOk:'Alles synchronisiert',stBusy:'Wird synchronisiert …',stOffline:'Offline. Änderungen werden später übertragen.',
  stDenied:'Kein Zugriff auf die Datenbank. Bitte die Firestore-Regeln prüfen.',
  loading:'Einen Moment …',loadFail:'Anmeldung konnte nicht geladen werden. Bitte Internet prüfen.',
  needEmail:'Bitte E-Mail und Passwort eingeben.',needMail:'Bitte zuerst deine E-Mail eingeben.',
  resetSent:'Falls es ein Konto mit dieser E-Mail gibt, bekommst du gleich eine Nachricht.',
  logoutUnsynced:'Einige Änderungen sind noch nicht übertragen und gehen verloren. Trotzdem abmelden?',
  eCred:'E-Mail oder Passwort ist falsch.',eUsed:'Diese E-Mail hat schon ein Konto. Bitte anmelden.',eWeak:'Das Passwort braucht mindestens 6 Zeichen.',
  eMail:'Diese E-Mail ist ungültig.',eMany:'Zu viele Versuche. Bitte warte kurz.',eNet:'Keine Internetverbindung.',eOther:'Das hat nicht geklappt.',
  install:'Als App installieren',iosHint:'Als App auf dem iPhone: in Safari auf Teilen tippen, dann auf „Zum Home-Bildschirm“.'
});
Object.assign(T.en,{
  account:'Account',tabIncome:'Income',tabFixed:'Fixed costs',tabItems:'Items',
  email:'Email',password:'Password',login:'Sign in',signup:'Create account',forgot:'Forgot password?',logout:'Sign out',
  accHint:'Sign in with the same account on your PC and phone to have the same data everywhere.',
  signedInAs:'Signed in as',
  stOk:'Everything is synced',stBusy:'Syncing …',stOffline:'Offline. Changes will be sent later.',
  stDenied:'No access to the database. Please check the Firestore rules.',
  loading:'One moment …',loadFail:'Sign-in could not be loaded. Please check your connection.',
  needEmail:'Please enter your email and password.',needMail:'Please enter your email first.',
  resetSent:'If an account exists for this email, you will get a message shortly.',
  logoutUnsynced:'Some changes have not been sent yet and will be lost. Sign out anyway?',
  eCred:'Wrong email or password.',eUsed:'This email already has an account. Please sign in.',eWeak:'The password needs at least 6 characters.',
  eMail:'This email is not valid.',eMany:'Too many attempts. Please wait a moment.',eNet:'No internet connection.',eOther:'That did not work.',
  install:'Install as app',iosHint:'As an iPhone app: tap Share in Safari, then "Add to Home Screen".'
});

/* ---------- Zustand lesen, zusammenführen, anwenden ---------- */
const SCALARS=['mode','wage','hw','ded','saved','lang','currency','color','bg'];
const str=v=>v===undefined||v===null?'':String(v);
const isBlank=r=>!str(r.name).trim()&&!str(r.price).trim();
const cleanItem=r=>({id:str(r.id),name:str(r.name),price:str(r.price)});
const cleanFixed=r=>({id:str(r.id),name:str(r.name),price:str(r.price),period:r.period==='year'?'year':'month'});
const cleanList=(l,f)=>(Array.isArray(l)?l:[]).filter(r=>r&&r.id).map(f).filter(r=>!isBlank(r));
function cleanState(x){
  const o={};SCALARS.forEach(k=>o[k]=str(x[k]));
  o.items=cleanList(x.items,cleanItem);o.fixed=cleanList(x.fixed,cleanFixed);
  return o;
}
function getState(){
  return cleanState(Object.assign({},S,{lang:LANG,currency:CUR,color:$('colorSelect').value,bg:$('bgSelect').value}));
}
const canon=s=>{
  const by=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0;
  return JSON.stringify([SCALARS.map(k=>s[k]),[...s.items].sort(by),[...s.fixed].sort(by)]);
};
/* Dreiwege-Abgleich: base = letzter gemeinsamer Stand. Ohne base (erste Anmeldung) gilt das Konto,
   Einträge von beiden Seiten bleiben erhalten. */
function mergeList(base,local,remote){
  const map=l=>new Map(l.map(r=>[r.id,r]));
  const B=map(base||[]),L=map(local),R=map(remote),out=[];
  const same=(a,b)=>JSON.stringify({...a,id:0})===JSON.stringify({...b,id:0});
  for(const l of local){
    const r=R.get(l.id),b=B.get(l.id);
    if(r){
      const m={...r};
      if(b)for(const k in l)if(l[k]!==b[k])m[k]=l[k];
      out.push(m);
    }else if(b){if(!same(l,b))out.push(l)}
    else if(base||!remote.some(x=>same(x,l)))out.push(l);
  }
  for(const r of remote)if(!L.has(r.id)&&!B.has(r.id))out.push(r);
  return out;
}
function merge(base,local,remote){
  if(!remote)return local;
  const o={};
  SCALARS.forEach(k=>{o[k]=base?(local[k]!==base[k]?local[k]:remote[k]):(remote[k]||local[k])});
  o.items=mergeList(base&&base.items,local.items,remote.items);
  o.fixed=mergeList(base&&base.fixed,local.fixed,remote.fixed);
  return o;
}
function applyRows(rows,merged,blank){
  const M=new Map(merged.map(r=>[r.id,r])),have=new Set(rows.map(r=>r.id));
  const added=merged.filter(r=>!have.has(r.id));
  const f=document.activeElement&&document.activeElement.dataset;
  const focused=f&&f.i!==undefined&&document.activeElement.closest(blank.period?'#fixed':'#items')?rows[+f.i]:null;
  const out=rows.map(r=>M.get(r.id)||(isBlank(r)&&(!added.length||r===focused)?r:null)).filter(Boolean).concat(added).map(r=>({...r}));
  return out.length?out:[{...blank,id:newId()}];
}
function applyState(m){
  if(canon(m)===canon(getState()))return;
  const a=document.activeElement,box=a&&a.closest&&a.closest('#items,#fixed');
  const list=box&&(box.id==='items'?'items':'fixed'),row=box&&S[list][+a.dataset.i],key=box&&a.dataset.k;
  let sel=null;try{sel=box?[a.selectionStart,a.selectionEnd]:null}catch(e){}
  ['wage','hw','ded','saved'].forEach(k=>{S[k]=m[k];if($(k).value!==m[k])$(k).value=m[k]});
  S.mode=m.mode==='month'?'month':'hour';
  const items=applyRows(S.items,m.items,{name:'',price:''}),fixed=applyRows(S.fixed,m.fixed,{name:'',price:'',period:'month'});
  S.items=items;S.fixed=fixed;
  if(T[m.lang])LANG=m.lang;
  if([...$('currencySelect').options].some(o=>o.value===m.currency))CUR=m.currency;
  const c=colors[m.color]?m.color:'blue',b=backgrounds[m.bg]?m.bg:'light';
  $('currencySelect').value=CUR;$('colorSelect').value=c;$('bgSelect').value=b;
  applyLook(c,b);
  localStorage.setItem('wmt-lang',LANG);localStorage.setItem('wmt-currency',CUR);
  localStorage.setItem('wmt-color',c);localStorage.setItem('wmt-bg',b);
  store();applyLang();
  if(row){
    const i=S[list].findIndex(r=>r.id===row.id),el=i>=0&&document.querySelector('#'+list+' [data-i="'+i+'"][data-k="'+key+'"]');
    if(el){el.focus();try{if(sel&&sel[0]!==null)el.setSelectionRange(sel[0],sel[1])}catch(e){}}
  }
}
function clearData(){
  Object.assign(S,{mode:'hour',wage:'',hw:40,ded:0,saved:0,items:[{id:newId(),name:'',price:''}],fixed:[{id:newId(),name:'',price:'',period:'month'}]});
  ['wage','hw','ded','saved'].forEach(k=>$(k).value=S[k]);
  store();applyLang();
}

/* ---------- Abgleich mit Firestore ---------- */
const BASE_KEY='wmt-sync',FLAG='wmt-account';
let fb=null,fbLoading=null,user=null,base=null,unsub=null,pushing=null,again=false,waiting=null,timer=0,status='';
try{base=JSON.parse(localStorage.getItem(BASE_KEY))}catch(e){}
const setBase=b=>{base=b;b?localStorage.setItem(BASE_KEY,JSON.stringify(b)):localStorage.removeItem(BASE_KEY)};
const isDirty=()=>!base||canon(getState())!==canon(base.state);

function loadFirebase(){
  if(fb)return Promise.resolve(fb);
  return fbLoading||(fbLoading=(async()=>{
    const [a,au,fs]=await Promise.all(['app','auth','firestore'].map(n=>import(FIREBASE_SDK+'firebase-'+n+'.js')));
    /* Eigener App-Name: so bleibt die Anmeldung unabhängig vom Ziel-Kalender auf derselben Adresse. */
    const app=a.initializeApp(FIREBASE_CONFIG,'worthmytime');
    fb={au,fs,auth:au.getAuth(app),db:fs.getFirestore(app)};
    au.onAuthStateChanged(fb.auth,onUser);
    return fb;
  })().catch(e=>{fbLoading=null;throw e}));
}
const docRef=()=>fb.fs.doc(fb.db,'users',user.uid,'apps','worthmytime');
function setStatus(s){status=s;renderAccount()}

function onUser(u){
  if(unsub){unsub();unsub=null}
  clearTimeout(timer);waiting=null;
  const had=user;user=u;
  if(!u){
    /* In einem anderen Tab abgemeldet: auch hier leeren. */
    if(had&&!localStorage.getItem(FLAG)){setBase(null);clearData()}
    setStatus('');return;
  }
  localStorage.setItem(FLAG,'1');
  if(base&&base.uid!==u.uid){setBase(null);clearData()}
  setStatus('busy');
  unsub=fb.fs.onSnapshot(docRef(),onRemote,onSyncError);
  push();
}
function onRemote(snap){
  if(!user||!snap.exists())return;
  if(pushing){waiting=snap;return}
  const d=snap.data();
  /* Ältere oder schon bekannte Stände ignorieren, sonst würden neue Eingaben zurückgesetzt. */
  if(!base||!d.state||!(d.rev>base.rev))return;
  const remote=cleanState(d.state),m=merge(base.state,getState(),remote);
  setBase({uid:user.uid,rev:d.rev,state:remote});
  applyState(m);
  if(isDirty())schedule();else setStatus('ok');
}
function onSyncError(e){
  const denied=e&&e.code==='permission-denied';
  setStatus(denied?'denied':'offline');
  clearTimeout(timer);
  if(!denied)timer=setTimeout(push,30000);
}
function schedule(){
  if(!user)return;
  setStatus('busy');clearTimeout(timer);timer=setTimeout(push,700);
}
function localChanged(){if(user)schedule()}
function push(){
  if(!user)return Promise.resolve();
  if(pushing){again=true;return pushing}
  clearTimeout(timer);
  const uid=user.uid;
  pushing=(async()=>{
    try{
      const r=await fb.fs.runTransaction(fb.db,async tx=>{
        const snap=await tx.get(docRef()),d=snap.exists()?snap.data():null;
        const remote=d&&d.state?cleanState(d.state):null,local=getState();
        const merged=merge(base&&base.state,local,remote);
        let rev=(d&&d.rev)||0;
        if(!remote||canon(merged)!==canon(remote)){
          rev++;
          tx.set(docRef(),{state:merged,rev,updatedAt:fb.fs.serverTimestamp()});
        }
        return {local,merged,rev};
      });
      if(!user||user.uid!==uid)return;
      /* Während der Übertragung Getipptes behalten. */
      const now=merge(r.local,getState(),r.merged);
      setBase({uid,rev:r.rev,state:r.merged});
      applyState(now);
      if(isDirty())again=true;else setStatus('ok');
    }catch(e){if(user&&user.uid===uid){again=false;onSyncError(e)}}
  })().finally(()=>{
    pushing=null;
    const w=waiting;waiting=null;if(w)onRemote(w);
    if(again){again=false;schedule()}
  });
  return pushing;
}
const retry=()=>{if(user&&(isDirty()||status==='offline'))push()};
addEventListener('online',retry);
document.addEventListener('visibilitychange',()=>{document.hidden?(user&&isDirty()&&push()):retry()});

/* ---------- Konto-Fenster ---------- */
function message(text,ok){$('accMsg').textContent=text||'';$('accMsg').className=ok?'note':'err'}
function renderAccount(){
  $('accIn').hidden=!user;$('accOut').hidden=!!user;
  $('accDot').className='dot '+(user?status:'');
  $('accLabel').textContent=t(user?'account':'login');
  if(user){
    $('accMail').textContent=user.email||'';
    $('accStatus').textContent=t({ok:'stOk',busy:'stBusy',offline:'stOffline',denied:'stDenied'}[status]||'stBusy');
  }
}
const ERR={'auth/invalid-credential':'eCred','auth/wrong-password':'eCred','auth/user-not-found':'eCred','auth/invalid-login-credentials':'eCred',
  'auth/email-already-in-use':'eUsed','auth/weak-password':'eWeak','auth/invalid-email':'eMail','auth/too-many-requests':'eMany','auth/network-request-failed':'eNet'};
async function withAuth(fn){
  const btns=document.querySelectorAll('#accOut button');
  btns.forEach(b=>b.disabled=true);message(t('loading'),true);
  try{
    try{await loadFirebase()}catch(e){message(t('loadFail'));return}
    await fn();
  }catch(e){message(ERR[e.code]?t(ERR[e.code]):t('eOther')+(e.code?' ('+e.code+')':''))}
  finally{btns.forEach(b=>b.disabled=false)}
}
function signIn(create){
  const mail=$('accEmail').value.trim(),pw=$('accPw').value;
  if(!mail||!pw){message(t('needEmail'));return}
  withAuth(async()=>{
    await fb.au[create?'createUserWithEmailAndPassword':'signInWithEmailAndPassword'](fb.auth,mail,pw);
    $('accPw').value='';message('');
  });
}
$('accForm').onsubmit=e=>{e.preventDefault();signIn(false)};
$('accSignup').onclick=()=>signIn(true);
$('accForgot').onclick=()=>{
  const mail=$('accEmail').value.trim();
  if(!mail){message(t('needMail'));return}
  withAuth(async()=>{
    try{await fb.au.sendPasswordResetEmail(fb.auth,mail)}catch(e){if(e.code!=='auth/user-not-found')throw e}
    message(t('resetSent'),true);
  });
};
$('accLogout').onclick=async()=>{
  const b=$('accLogout');b.disabled=true;
  try{
    if(isDirty())await Promise.race([push(),new Promise(r=>setTimeout(r,5000))]);
    if(isDirty()&&!confirm(t('logoutUnsynced')))return;
    localStorage.removeItem(FLAG);
    await fb.au.signOut(fb.auth);
    message('');
  }finally{b.disabled=false}
};
const showAccount=on=>{$('accModal').style.display=on?'block':'none';if(on)message('')};
$('accBtn').onclick=()=>{showAccount(true);if(!user)loadFirebase().catch(()=>{})};
$('accClose').onclick=()=>showAccount(false);
$('accModal').onclick=e=>{if(e.target.id==='accModal')showAccount(false)};
addEventListener('keydown',e=>{if(e.key==='Escape'){showAccount(false);$('settingsModal').style.display='none'}});

/* ---------- Tab-Leiste (iPhone) ---------- */
function showTab(name){
  document.body.dataset.view=name;
  document.querySelectorAll('.tabs button').forEach(b=>b.setAttribute('aria-current',b.dataset.go===name?'page':'false'));
  scrollTo(0,0);
}
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>showTab(b.dataset.go));
showTab(num(S.wage)?'items':'income');

/* ---------- Installation ---------- */
let installEvent=null;
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
$('iosHint').hidden=!(/iPhone|iPad/.test(navigator.userAgent)&&!standalone);
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;$('installBtn').hidden=false});
addEventListener('appinstalled',()=>{$('installBtn').hidden=true});
$('installBtn').onclick=()=>{if(installEvent){installEvent.prompt();installEvent=null;$('installBtn').hidden=true}};
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});

/* ---------- Start ---------- */
applyLang();
renderAccount();
$('langSelect').addEventListener('change',renderAccount);
if(localStorage.getItem(FLAG)){
  const start=()=>loadFirebase().catch(()=>addEventListener('online',start,{once:true}));
  start();
}
