import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js";
import {
 getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword,
 onAuthStateChanged, signOut
} from "https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js";
import {
 getFirestore, doc, getDoc, setDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js";
import {
 getStorage, ref as storageRef, uploadBytes, getDownloadURL
} from "https://www.gstatic.com/firebasejs/13.5.0/firebase-storage.js";

const firebaseConfig = {
 apiKey: "AIzaSyBfLNLuEfeb3e9MOg1q0PSR-9_G7pbv5CM",
 authDomain: "edg-studio-6deaf.firebaseapp.com",
 projectId: "edg-studio-6deaf",
 storageBucket: "edg-studio-6deaf.firebasestorage.app",
 messagingSenderId: "943540013148",
 appId: "1:943540013148:web:4fdd35880f685f01123e99"
};
const firebaseApp = initializeApp(firebaseConfig);
const auth = getAuth(firebaseApp), db = getFirestore(firebaseApp), storage = getStorage(firebaseApp);
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const themes={republic:{cls:"theme-blue",accent:"#c83d49",bg:"#fff"},nature:{cls:"theme-nature",accent:"#24734f",bg:"#e8f0e9"},editorial:{cls:"theme-editorial",accent:"#c83d49",bg:"#fff"},impact:{cls:"theme-impact",accent:"#c83d49",bg:"#173b67"}};
let pages=[{kicker:"ENGAGEMENT CITOYEN",title:"Agir\nensemble.",subtitle:"Des initiatives concrètes pour demain.",footer:"EDG · ENGAGEMENT & INITIATIVES",theme:"republic",layout:"bands",bg:"solid",sticker:"✳",type:"Couverture",photo:""}],current=0,mode="single",format="social",caption="",plans=[],uid=null,saveTimer=null,isSignup=false,loadingCloud=false;
const workspaceRef=()=>doc(db,"users",uid,"workspace","main");
function escapeHtml(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function page(){return pages[current]}
function setCloudStatus(s){$("#cloudState").textContent=s}
function showAuthError(message){$("#authError").textContent=message}
function authMessage(err){
 const map={"auth/invalid-email":"Adresse e-mail invalide.","auth/user-not-found":"Aucun compte ne correspond à cette adresse.","auth/wrong-password":"Mot de passe incorrect.","auth/invalid-credential":"Adresse e-mail ou mot de passe incorrect.","auth/email-already-in-use":"Cette adresse e-mail est déjà utilisée.","auth/weak-password":"Le mot de passe doit contenir au moins 6 caractères.","auth/too-many-requests":"Trop de tentatives. Réessayez plus tard.","auth/network-request-failed":"Connexion Internet indisponible.","auth/api-key-not-valid-please-pass-a-valid-api-key":"Clé API Firebase invalide : vérifiez la configuration de l'application Web dans Firebase.",
 "auth/operation-not-allowed":"Activez la connexion par e-mail et mot de passe dans Firebase Authentication.",
 "auth/unauthorized-domain":"Ajoutez le domaine de ce site dans Authentication > Paramètres > Domaines autorisés.",
 "permission-denied":"Accès refusé par Firestore : vérifiez que les règles Firestore ont été publiées.",
 "storage/unauthorized":"Envoi refusé par Firebase Storage : vérifiez les règles Storage et le compte connecté."};
 return map[err.code]||`Erreur : ${err.message||err.code||"inconnue"}`;
}
$("#authToggle").onclick=()=>{isSignup=!isSignup;$("#authTitle").textContent=isSignup?"Créer un compte EDG Studio":"Connexion à EDG Studio";$("#authSubmit").textContent=isSignup?"Créer mon compte":"Se connecter";$("#authToggle").textContent=isSignup?"J'ai déjà un compte":"Créer un compte";$("#authPassword").autocomplete=isSignup?"new-password":"current-password";showAuthError("")};
$("#authForm").onsubmit=async e=>{
 e.preventDefault();const btn=$("#authSubmit");btn.disabled=true;showAuthError("");
 try{
  const email=$("#authEmail").value.trim(),password=$("#authPassword").value;
  if(isSignup) await createUserWithEmailAndPassword(auth,email,password);
  else await signInWithEmailAndPassword(auth,email,password);
 }catch(err){showAuthError(authMessage(err))}
 finally{btn.disabled=false}
};
$("#logoutBtn").onclick=()=>signOut(auth);
async function loadCloud(){
 if(!uid)return;
 setCloudStatus("Chargement…");
 try{
  const snap=await getDoc(workspaceRef());
  if(snap.exists()){
   const d=snap.data();
   if(Array.isArray(d.pages)&&d.pages.length)pages=d.pages;
   if(Array.isArray(d.plans))plans=d.plans;
   if(typeof d.caption==="string")$("#captionInput").value=d.caption;
   if(d.mode)mode=d.mode;if(d.format)format=d.format;
   $$(".format").forEach(b=>b.classList.toggle("selected",b.dataset.format===format));
   $$(".mode").forEach(b=>b.classList.toggle("selected",b.dataset.mode===mode));
   render();renderPlans();
  }else await saveCloud();
  setCloudStatus("Synchronisé avec Firebase");
 }catch(err){console.error("Lecture Firestore",err);setCloudStatus("Erreur de synchronisation");}
}
function scheduleSave(){
 if(!uid)return;
 setCloudStatus("Enregistrement…");
 clearTimeout(saveTimer);
 saveTimer=setTimeout(()=>saveCloud(),700);
}
async function saveCloud(){
 if(!uid||loadingCloud)return;
 try{
  await setDoc(workspaceRef(),{
   pages,plans,caption:$("#captionInput")?.value||"",mode,format,
   updatedAt:serverTimestamp()
  },{merge:true});
  setCloudStatus("Enregistré dans Firebase");
 }catch(err){console.error("Écriture Firestore",err);setCloudStatus("Échec de sauvegarde");}
}
function render(){
 const p=page(),art=$("#artboard"),t=themes[p.theme]||themes.republic;
 art.className=`artboard ${t.cls} layout-${p.layout} bg-${p.bg}`;
 art.style.aspectRatio = format==="slide" ? "16 / 9" : (format==="flyer" || format==="text" ? "0.707 / 1" : "4 / 5");
 art.style.maxWidth = format==="slide" ? "720px" : "520px";
 art.style.setProperty("--accent",p.customAccent||t.accent);
 art.style.setProperty("--photo",p.photo?`url("${p.photo}")`:"none");
 art.style.setProperty("--photo-opacity",p.photo?".24":"0");
 $("#kicker").textContent=p.kicker;$("#pageNo").textContent=`${current+1}/${pages.length}`;
 $("#artTitle").textContent=p.title;$("#artSubtitle").textContent=p.subtitle;$("#artFooter").textContent=p.footer;$("#artSticker").textContent=p.sticker||"";
 $("#artTitle").style.fontFamily=({"condensed":"'Barlow Condensed'","space":"'Space Grotesk'","serif":"'Playfair Display'","sans":"'DM Sans'"})[p.font||"condensed"];
 $("#pageCounter").textContent=`Page ${current+1} sur ${pages.length}`;
 $("#kickerInput").value=p.kicker;$("#titleInput").value=p.title;$("#subtitleInput").value=p.subtitle;$("#footerInput").value=p.footer;$("#fontSelect").value=p.font||"condensed";
 $$(".style-choice").forEach(b=>b.classList.toggle("chosen",b.dataset.style===p.theme));
 $$("#layouts button").forEach(b=>b.classList.toggle("active",b.dataset.layout===p.layout));
 $$("#backgrounds button").forEach(b=>b.classList.toggle("active",b.dataset.bg===p.bg));
 $$("#pageTypes button").forEach(b=>b.classList.toggle("active",b.dataset.type===p.type));
 $("#thumbs").innerHTML=pages.map((x,i)=>`<button class="thumb ${i===current?"active":""}" data-index="${i}" style="background:${themes[x.theme||"republic"].bg};color:${themes[x.theme||"republic"].accent}">${escapeHtml(x.title).replace(/\n/g,"<br>")}<span>${i+1} · ${escapeHtml(x.type||"Page")}</span></button>`).join("");
 $$("#thumbs .thumb").forEach(b=>b.onclick=()=>{current=+b.dataset.index;render()});
 $("#brandCheck").textContent="✓ Charte appliquée";
}
function renderArtOnly(){const p=page();$("#kicker").textContent=p.kicker;$("#artTitle").textContent=p.title;$("#artSubtitle").textContent=p.subtitle;$("#artFooter").textContent=p.footer; scheduleSave()}
function set(k,v){page()[k]=v;render();scheduleSave()}
["kickerInput","titleInput","subtitleInput","footerInput"].forEach((id,i)=>$("#"+id).addEventListener("input",e=>{pages[current][["kicker","title","subtitle","footer"][i]]=e.target.value;renderArtOnly()}));
$("#fontSelect").onchange=e=>set("font",e.target.value);
$("#accentSelect").onchange=e=>{const colors={red:"#c83d49",green:"#24734f",blue:"#245b91",yellow:"#e4b83f"};set("customAccent",colors[e.target.value]||"")};
$$(".tab").forEach(b=>b.onclick=()=>{$$(".tab").forEach(x=>x.classList.toggle("active",x===b));$$(".tabpane").forEach(x=>x.classList.toggle("active",x.id==="pane-"+b.dataset.tab))});
$$(".style-choice").forEach(b=>b.onclick=()=>set("theme",b.dataset.style));
$$("#layouts button").forEach(b=>b.onclick=()=>set("layout",b.dataset.layout));
$$("#backgrounds button").forEach(b=>b.onclick=()=>set("bg",b.dataset.bg));
$$("#pageTypes button").forEach(b=>b.onclick=()=>set("type",b.dataset.type));
$$("[data-sticker]").forEach(b=>b.onclick=()=>set("sticker",b.dataset.sticker));
$("#stickerText").onchange=e=>set("sticker",e.target.value);
$$(".format").forEach(b=>b.onclick=()=>{$$(".format").forEach(x=>x.classList.toggle("selected",x===b));format=b.dataset.format;render();scheduleSave()});
$$(".mode").forEach(b=>b.onclick=()=>{$$(".mode").forEach(x=>x.classList.toggle("selected",x===b));mode=b.dataset.mode;$("#pageCounter").textContent=mode==="carousel"?`Page ${current+1} sur ${pages.length}`:"Page unique";scheduleSave()});
$$("[data-template]").forEach(b=>b.onclick=()=>{const presets={explain:["ON T'EXPLIQUE","Le sujet en\nquelques pages","Fais glisser pour comprendre."],event:["RENDEZ-VOUS","Un événement\nà ne pas manquer","Date · heure · lieu"],action:["PASSER À L'ACTION","Agir ici,\nmaintenant.","Une initiative concrète près de chez vous."],quote:["À RETENIR","Une idée\nà partager.","Une citation ou un message fort."],free:["EDG STUDIO","Votre message\nici.","Personnalisez cette page librement."]};let a=presets[b.dataset.template];Object.assign(page(),{kicker:a[0],title:a[1],subtitle:a[2]});render();scheduleSave()});
$("#addPage").onclick=()=>{pages.splice(current+1,0,{...page(),title:"Nouvelle\npage",subtitle:"Ajoutez votre contenu.",type:"Contenu",photo:""});current++;render();scheduleSave()};
$("#duplicatePage").onclick=()=>{pages.splice(current+1,0,{...page()});current++;render();scheduleSave()};
$("#deletePage").onclick=()=>{if(pages.length===1){alert("Un projet doit conserver au moins une page.");return}pages.splice(current,1);current=Math.max(0,current-1);render();scheduleSave()};
$("#moveLeft").onclick=()=>move(-1);$("#moveRight").onclick=()=>move(1);
function move(d){let n=current+d;if(n<0||n>=pages.length)return;[pages[current],pages[n]]=[pages[n],pages[current]];current=n;render();scheduleSave()}
$("#prevPage").onclick=()=>{current=(current-1+pages.length)%pages.length;render()};
$("#nextPage").onclick=()=>{current=(current+1)%pages.length;render()};
$("#photoInput").onchange=async e=>{
 let f=e.target.files[0];if(!f)return;if(!uid){alert("Connectez-vous d'abord.");return}
 try{
  setCloudStatus("Envoi de la photo…");
  const safe=f.name.replace(/[^a-zA-Z0-9._-]/g,"_"),path=`users/${uid}/images/${Date.now()}-${safe}`;
  const r=storageRef(storage,path);await uploadBytes(r,f,{contentType:f.type});
  page().photo=await getDownloadURL(r);render();await saveCloud();setCloudStatus("Photo et projet enregistrés");
 }catch(err){console.error("Envoi Storage",err);alert("Impossible d'envoyer la photo. Vérifiez l'activation de Firebase Storage et ses règles.");setCloudStatus("Erreur photo")}
};
$("#removePhoto").onclick=()=>set("photo","");
$("#captionInput").addEventListener("input",()=>scheduleSave());
$("#copyCaption").onclick=async()=>{try{await navigator.clipboard.writeText($("#captionInput").value);alert("Légende copiée.")}catch{alert("Copie non disponible dans ce navigateur.")}};
function renderPlans(){
 const list=$("#plannedList");list.innerHTML="";
 if(!plans.length){list.innerHTML='<p class="hint">Aucune publication planifiée pour le moment.</p>';return}
 plans.forEach((p,i)=>{const item=document.createElement("div");item.className="planned-item";const strong=document.createElement("strong");strong.textContent=p.title;const meta=document.createElement("span");meta.textContent=p.date+(p.time?" · "+p.time:"");const del=document.createElement("button");del.textContent="Supprimer";del.className="outline";del.onclick=()=>{plans.splice(i,1);renderPlans();scheduleSave()};item.append(strong,meta,del);list.append(item)});
}
$("#savePlan").onclick=()=>{
 const date=$("#planDate").value,time=$("#planTime").value,title=$("#planTitle").value.trim();
 if(!date||!title){alert("Indiquez au minimum une date et un nom de publication.");return}
 plans.push({date,time,title});plans.sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));renderPlans();$("#planTitle").value="";scheduleSave();
};
function exportSize(){if(format==="flyer")return[1240,1754];if(format==="slide")return[1920,1080];if(format==="text")return[1240,1754];return[1080,1350]}
function canvasForPage(p,index){
 return new Promise(resolve=>{
  let [w,h]=exportSize(),c=document.createElement("canvas");c.width=w;c.height=h;let x=c.getContext("2d"),th=themes[p.theme]||themes.republic;x.fillStyle=th.bg;x.fillRect(0,0,w,h);
  const paint=()=>{x.fillStyle=p.customAccent||th.accent;x.fillRect(w*.075,h*.065,w*.29,h*.04);x.fillStyle="#fff";x.font=`bold ${Math.round(w*.023)}px Arial`;x.fillText(p.kicker,w*.093,h*.093);x.fillStyle=p.customAccent||th.accent;x.globalAlpha=.12;x.beginPath();x.arc(w*.88,h*.42,w*.31,0,Math.PI*2);x.fill();x.globalAlpha=1;let family=({"condensed":"Impact,Arial Narrow,sans-serif","space":"Arial,sans-serif","serif":"Georgia,serif","sans":"Arial,sans-serif"})[p.font||"condensed"];x.fillStyle=p.theme==="impact"?"#fff":"#142b40";let fontSize=Math.round(w*.095);x.font=`900 ${fontSize}px ${family}`;let lines=p.title.split("\n"),yy=h*.39;lines.forEach(line=>{let words=line.split(" "),cur="",arr=[];words.forEach(word=>{let test=cur?cur+" "+word:word;if(x.measureText(test).width>w*.82&&cur){arr.push(cur);cur=word}else cur=test});if(cur)arr.push(cur);arr.forEach(a=>{x.fillText(a,w*.08,yy,w*.84);yy+=fontSize*1.08})});x.fillStyle=p.theme==="impact"?"#fff":"#263d4d";x.font=`${Math.round(w*.033)}px Arial`;wrapText(x,p.subtitle,w*.085,yy+h*.035,w*.82,h*.045);x.fillStyle=p.customAccent||th.accent;x.font=`bold ${Math.round(w*.024)}px Arial`;x.fillText(p.footer,w*.08,h*.95);x.fillText(`${index+1}/${pages.length}`,w*.86,h*.95);resolve(c)};
  if(p.photo){let im=new Image();im.onload=()=>{x.globalAlpha=.22;x.drawImage(im,0,0,w,h);x.globalAlpha=1;paint()};im.onerror=paint;im.src=p.photo}else paint();
 });
}
function wrapText(ctx,text,x,y,max,line){let words=String(text).split(/\s+/),s="";for(let w of words){let t=s?s+" "+w:w;if(ctx.measureText(t).width>max&&s){ctx.fillText(s,x,y);s=w;y+=line}else s=t}if(s)ctx.fillText(s,x,y)}
async function exportPages(all){
 let indices=all?pages.map((_,i)=>i):[current],ext=$("#exportFormat").value==="jpeg"?"jpeg":"png";
 if(all&&window.JSZip){let zip=new JSZip();for(let i of indices){let c=await canvasForPage(pages[i],i),data=c.toDataURL(ext==="jpeg"?"image/jpeg":"image/png",.95).split(",")[1];zip.file(`EDG-Studio-page-${i+1}.${ext}`,data,{base64:true})}let blob=await zip.generateAsync({type:"blob"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="EDG-Studio-carrousel.zip";a.click();URL.revokeObjectURL(a.href)}
 else{for(let i of indices){let c=await canvasForPage(pages[i],i),a=document.createElement("a");a.href=c.toDataURL(ext==="jpeg"?"image/jpeg":"image/png",.95);a.download=`edg-studio-page-${i+1}.${ext}`;a.click();await new Promise(r=>setTimeout(r,250))}}
}
$("#exportCurrent").onclick=()=>exportPages(false);$("#exportAll").onclick=()=>exportPages(true);$("#exportAll2").onclick=()=>exportPages(true);
onAuthStateChanged(auth,async user=>{
 uid=user?.uid||null;
 if(user){$("#authGate").classList.add("hidden");$("#logoutBtn").style.display="inline-block";await loadCloud()}
 else{$("#authGate").classList.remove("hidden");$("#logoutBtn").style.display="none";setCloudStatus("Non connecté")}
});
render();renderPlans();
