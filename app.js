import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,GoogleAuthProvider,signInWithPopup,signOut,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {getFirestore,collection,addDoc,onSnapshot,query,orderBy,serverTimestamp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
const app=initializeApp({apiKey:"AIzaSyDka4OS4CDTKswr5j7IjZ0TILebPyKV388",authDomain:"loxai-1e1a2.firebaseapp.com",projectId:"loxai-1e1a2",appId:"1:810325852149:web:494c5c1f16f2bb5063eabc"});
const auth=getAuth(app),db=getFirestore(app);
const $=id=>document.getElementById(id);
const M={chat:['Bugün ne üzerinde çalışalım?','Sorular, fikirler ve planlama.','Mesajınızı yazın'],image:['Aklınızdaki görseli anlatın.','Görsel üretimi henüz bağlı değil; yalnızca istek metni hazırlanır.','Görseli anlatın'],code:['Hangi kodu çözelim?','Kod çalıştırılmaz.','Kodunuzu veya sorununuzu yazın']};
let mode='chat',user=null,chat=null,msgs=[],prompts=[],stopList,stopLog,busy=false;
const el=(t,c,x)=>{const e=document.createElement(t);e.className=c;e.textContent=x;return e};
const fit=()=>{const t=$('text');t.style.height='auto';t.style.height=t.scrollHeight+'px'};
const fail=e=>{const c=e?.code||'';$('status').textContent=c==='permission-denied'?'Erişim reddedildi: Firestore kuralını kontrol edin.':c==='auth/unauthorized-domain'?'Site adresi yetkili alan adlarında değil.':'İşlem tamamlanamadı. '+c};
function draw(){
  const img=mode==='image',list=img?prompts:msgs;
  $('log').textContent='';list.forEach(t=>$('log').append(el('div','msg me',t)));
  $('hero').hidden=list.length>0;$('title').textContent=M[mode][0];$('desc').textContent=M[mode][1];
  $('text').placeholder=M[mode][2];$('img').hidden=!img;$('send').disabled=busy;
  $('send').textContent=img?'Hazırla':'↑';$('send').classList.toggle('word',img);
}
function open(id){
  stopLog?.();chat=id;msgs=[];draw();
  if(user&&id)stopLog=onSnapshot(query(collection(db,'users',user.uid,'chats',id,'messages'),orderBy('at')),q=>{msgs=q.docs.map(d=>d.data().text);draw()},fail);
}
onAuthStateChanged(auth,u=>{
  stopList?.();user=u;prompts=[];$('chats').textContent=$('text').value=$('status').textContent='';open(null);
  $('login').textContent=u?'Çıkış yap':'Google ile giriş';
  $('who').textContent=u?u.displayName+' olarak giriş yaptınız. Sohbetler hesabınıza kaydedilir.':'Misafir olarak kullanıyorsunuz. Sohbet kaydedilmez.';
  $('guest').hidden=!!u;
  if(u)stopList=onSnapshot(query(collection(db,'users',u.uid,'chats'),orderBy('at','desc')),q=>{
    $('chats').textContent='';
    q.forEach(d=>{const b=el('button','',d.data().title);b.onclick=()=>{open(d.id);$('acc').close()};$('chats').append(b,el('br','',''))});
  },fail);
});
async function send(){
  const t=$('text').value.trim();if(!t||busy)return;
  if(mode==='image'){prompts.push(t+'. Stil: '+$('style').value+'. Oran: '+$('ratio').value+'. Kompozisyon: '+$('comp').value+'.');$('text').value=''}
  else if(!user){msgs.push(t);$('text').value='';$('status').textContent='Yapay zekâ henüz bağlı değil.'}
  else{
    busy=true;draw();const uid=user.uid;
    try{
      if(!chat){const c=await addDoc(collection(db,'users',uid,'chats'),{title:t.slice(0,40),at:serverTimestamp()});open(c.id)}
      await addDoc(collection(db,'users',uid,'chats',chat,'messages'),{text:t,at:serverTimestamp()});
      $('text').value='';$('status').textContent='Kaydedildi. Yapay zekâ henüz bağlı değil.';
    }catch(e){fail(e)}
    busy=false;
  }
  draw();fit();
}
$('send').onclick=send;
$('text').oninput=fit;
$('text').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send()}};
$('mode').onchange=()=>{mode=$('mode').value;draw()};
$('login').onclick=()=>(user?signOut(auth):signInWithPopup(auth,new GoogleAuthProvider())).catch(fail);
$('new').onclick=()=>{open(null);$('status').textContent=''};
document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>$(b.dataset.open).showModal());
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
$('theme').onclick=()=>{const d=document.documentElement,dark=d.dataset.theme?d.dataset.theme==='dark':matchMedia('(prefers-color-scheme: dark)').matches;d.dataset.theme=dark?'light':'dark'};
draw();
const menu=on=>{$('menu').classList.toggle('open',on);document.body.classList.toggle('drawer',on);$('burger').setAttribute('aria-expanded',on)};
$('burger').onclick=()=>menu(true);
$('shade').onclick=()=>menu(false);
$('menu').addEventListener('click',e=>{if(e.target.closest('button'))menu(false)});
$('top').onclick=()=>$('new').click();
