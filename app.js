import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, collection, addDoc, getDocs, doc, updateDoc, deleteDoc, query, orderBy, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

// 1) Remplace les valeurs ci-dessous par la configuration de TON projet Firebase.
<script type="module">
  // Import the functions you need from the SDKs you need
  import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js";
  // TODO: Add SDKs for Firebase products that you want to use
  // https://firebase.google.com/docs/web/setup#available-libraries

  // Your web app's Firebase configuration
  const firebaseConfig = {
    apiKey: "AIzaSyBfLNLuEfeb3e9MOg1q0PSR-9_G7pbv5CM",
    authDomain: "edg-studio-6deaf.firebaseapp.com",
    projectId: "edg-studio-6deaf",
    storageBucket: "edg-studio-6deaf.firebasestorage.app",
    messagingSenderId: "943540013148",
    appId: "1:943540013148:web:4fdd35880f685f01123e99"
  };

  // Initialize Firebase
  const app = initializeApp(firebaseConfig);
</script>
const configured = true;
const $ = id => document.getElementById(id);
let auth, db, currentUser, posts=[], monthCursor=new Date(), selectedDate=null, reminderTimer=null;

if(configured){
  const app=initializeApp(firebaseConfig); auth=getAuth(app); db=getFirestore(app);
  onAuthStateChanged(auth, async user=>{currentUser=user; $("authView").classList.toggle("hidden",!!user); $("appView").classList.toggle("hidden",!user); if(user) await loadPosts();});
}else{
  $("authMessage").textContent="Configuration Firebase à compléter avant la première connexion.";
  $("loginBtn").disabled=true; $("signupBtn").disabled=true;
}
$("loginBtn").onclick=()=>authAction(()=>signInWithEmailAndPassword(auth,$("email").value,$("password").value));
$("signupBtn").onclick=()=>authAction(()=>createUserWithEmailAndPassword(auth,$("email").value,$("password").value));
async function authAction(fn){try{$("authMessage").textContent="";await fn()}catch(e){$("authMessage").textContent=authError(e.code)}}
function authError(code){return ({'auth/invalid-email':'Adresse e-mail invalide.','auth/weak-password':'Mot de passe trop court (6 caractères minimum).','auth/email-already-in-use':'Cette adresse possède déjà un compte.','auth/invalid-credential':'Identifiants incorrects.'})[code]||"Connexion impossible : "+code}
$("logoutBtn").onclick=()=>signOut(auth);
async function loadPosts(){const q=query(collection(db,"users",currentUser.uid,"posts"),orderBy("createdAt","desc"));const snap=await getDocs(q);posts=snap.docs.map(d=>({id:d.id,...d.data()}));renderAll();checkReminders();if(reminderTimer)clearInterval(reminderTimer);reminderTimer=setInterval(checkReminders,60000)}
function showPage(name){document.querySelectorAll(".page").forEach(p=>p.classList.add("hidden"));$(name+"Page").classList.remove("hidden");document.querySelectorAll(".nav").forEach(b=>b.classList.toggle("active",b.dataset.page===name));$("pageTitle").textContent=({dashboard:"Vue d’ensemble",planner:"Calendrier éditorial",editor:"Nouvelle publication",library:"Bibliothèque",brand:"Identité visuelle"})[name];if(name==="planner")renderCalendar();if(name==="library")renderLibrary()}
document.querySelectorAll(".nav").forEach(b=>b.onclick=()=>showPage(b.dataset.page));
document.querySelectorAll("[data-goto]").forEach(b=>b.onclick=()=>showPage(b.dataset.goto));
$("quickCreate").onclick=()=>newPost(); 
function newPost(){clearEditor();showPage("editor")}
function clearEditor(){["postTitle","postBrief","postCaption","postTags"].forEach(id=>$(id).value="");$("postDate").value="";$("postTime").value="18:00";$("editorMessage").textContent="";$("saveBtn").dataset.id=""}
$("postTitle").oninput=updatePreview;$("postPillar").onchange=updatePreview;$("postCaption").oninput=updatePreview;
function updatePreview(){$("previewTitle").textContent=$("postTitle").value||"Ton prochain engagement";$("previewPillar").textContent=$("postPillar").value.toUpperCase();$("previewCaption").textContent=$("postCaption").value||"La légende de ta publication s’affichera ici."}
$("generateBtn").onclick=()=>{
 const title=$("postTitle").value.trim(),brief=$("postBrief").value.trim(),pillar=$("postPillar").value;
 if(!title&&!brief){$("editorMessage").textContent="Ajoute un titre ou quelques informations pour préparer une proposition.";return}
 const opener= pillar==="Environnement"?"Agir concrètement pour préserver notre environnement.":pillar==="Engagement citoyen"?"L’engagement commence souvent par une initiative locale.":pillar==="CMJ"?"Donner une place à la parole et aux idées des jeunes.":pillar==="Projet / Trophée NSI"?"Un projet qui mobilise la réflexion, la recherche et l’innovation.":"Retour sur une initiative et celles et ceux qui la font avancer.";
 $("postCaption").value=`${opener}\n\n${brief}\n\nMerci à toutes les personnes mobilisées pour cette initiative.\n\n#engagement #initiative #territoire`;
 updatePreview();$("editorMessage").textContent="Proposition créée : relis-la et ajuste les informations avant publication.";
};
$("saveBtn").onclick=async()=>{
 if(!currentUser)return;const title=$("postTitle").value.trim();if(!title){$("editorMessage").textContent="Ajoute un titre interne.";return}
 const date=$("postDate").value,time=$("postTime").value;
 const data={title,format:$("postFormat").value,pillar:$("postPillar").value,brief:$("postBrief").value,caption:$("postCaption").value,tags:$("postTags").value,date,time,status:date?"scheduled":"draft",updatedAt:serverTimestamp()};
 try{const id=$("saveBtn").dataset.id;if(id){await updateDoc(doc(db,"users",currentUser.uid,"posts",id),data)}else{data.createdAt=serverTimestamp();await addDoc(collection(db,"users",currentUser.uid,"posts"),data)}$("editorMessage").textContent="Contenu enregistré.";await loadPosts();}catch(e){$("editorMessage").textContent="Enregistrement impossible : "+e.message}
};
function renderAll(){const count=s=>posts.filter(p=>p.status===s).length;$("draftCount").textContent=count("draft");$("scheduledCount").textContent=count("scheduled");$("publishedCount").textContent=count("published");const upcoming=posts.filter(p=>p.status==="scheduled"&&p.date).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).slice(0,5);$("upcomingList").innerHTML=upcoming.length?upcoming.map(postHTML).join(""):'<div class="empty">Aucune publication prévue pour le moment.</div>';renderLibrary();renderCalendar()}
function postHTML(p){return `<article class="post-row"><div><h3>${esc(p.title)}</h3><p>${esc(p.pillar||"")} · ${esc(p.format||"")} · ${p.date?fmtDate(p.date)+" à "+esc(p.time||""):"Sans date"}</p></div><div class="post-actions"><span class="pill ${p.status}">${statusName(p.status)}</span><button class="mini-btn" data-edit="${p.id}">Modifier</button><button class="mini-btn" data-publish="${p.id}">Marquer publié</button><button class="mini-btn" data-delete="${p.id}">Supprimer</button></div></article>`}
function bindPostActions(root){root.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>editPost(b.dataset.edit));root.querySelectorAll("[data-publish]").forEach(b=>b.onclick=()=>changeStatus(b.dataset.publish,"published"));root.querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>removePost(b.dataset.delete))}
function renderLibrary(){if(!$("libraryList"))return;const filter=$("filterStatus")?.value||"all",items=posts.filter(p=>filter==="all"||p.status===filter);$("libraryList").classList.toggle("empty",!items.length);$("libraryList").innerHTML=items.length?items.map(postHTML).join(""):"Aucun contenu pour ce filtre.";bindPostActions($("libraryList"))}
$("filterStatus").onchange=renderLibrary;
async function editPost(id){const p=posts.find(x=>x.id===id);if(!p)return;showPage("editor");$("saveBtn").dataset.id=id;for(const [k,v] of Object.entries({postTitle:p.title,postFormat:p.format,postPillar:p.pillar,postBrief:p.brief,postCaption:p.caption,postTags:p.tags,postDate:p.date,postTime:p.time}))if($(k))$(k).value=v||"";updatePreview()}
async function changeStatus(id,status){await updateDoc(doc(db,"users",currentUser.uid,"posts",id),{status,updatedAt:serverTimestamp()});await loadPosts()}
async function removePost(id){if(!confirm("Supprimer définitivement ce contenu ?"))return;await deleteDoc(doc(db,"users",currentUser.uid,"posts",id));await loadPosts()}
function renderCalendar(){const el=$("calendar");if(!el)return;const y=monthCursor.getFullYear(),m=monthCursor.getMonth(),first=new Date(y,m,1),start=(first.getDay()+6)%7,days=new Date(y,m+1,0).getDate();$("monthLabel").textContent=new Intl.DateTimeFormat("fr-FR",{month:"long",year:"numeric"}).format(first);let html=["Lun","Mar","Mer","Jeu","Ven","Sam","Dim"].map(x=>`<div class="cal-head">${x}</div>`).join("");for(let i=0;i<42;i++){let n=i-start+1,d=new Date(y,m,n),valid=n>0&&n<=days,key=valid?iso(d):"",items=posts.filter(p=>p.date===key);html+=`<div class="cal-day ${valid?"":"muted-day"} ${key===selectedDate?"selected":""} ${key===iso(new Date())?"today":""}" data-date="${key}"><span class="day-num">${valid?n:""}</span>${items.slice(0,2).map(p=>`<span class="cal-dot">• ${esc(p.title)}</span>`).join("")}</div>`}el.innerHTML=html;el.querySelectorAll("[data-date]").forEach(c=>c.onclick=()=>{selectedDate=c.dataset.date;renderCalendar();renderDayItems()});renderDayItems()}
function renderDayItems(){if(!selectedDate){$("dayItems").innerHTML='<p class="muted">Sélectionne une date pour afficher les contenus prévus.</p>';return}const items=posts.filter(p=>p.date===selectedDate);$("dayItems").innerHTML=items.length?items.map(postHTML).join(""):`<p class="muted">Aucun contenu le ${fmtDate(selectedDate)}.</p>`;bindPostActions($("dayItems"))}
$("prevMonth").onclick=()=>{monthCursor.setMonth(monthCursor.getMonth()-1);renderCalendar()};$("nextMonth").onclick=()=>{monthCursor.setMonth(monthCursor.getMonth()+1);renderCalendar()};$("todayBtn").onclick=()=>{monthCursor=new Date();selectedDate=iso(new Date());renderCalendar()};
function checkReminders(){if(!("Notification"in window)||Notification.permission!=="granted")return;const now=new Date();posts.filter(p=>p.status==="scheduled"&&p.date&&p.time).forEach(p=>{const when=new Date(p.date+"T"+p.time);const diff=when-now;if(diff>=0&&diff<60000&&!sessionStorage.getItem("reminded_"+p.id+"_"+p.date)){new Notification("EDG Studio — publication prévue",{body:p.title+" · Pense à publier depuis Instagram."});sessionStorage.setItem("reminded_"+p.id+"_"+p.date,"1")}})}
async function requestNotifications(){if("Notification"in window&&Notification.permission==="default"){const permission=await Notification.requestPermission();if(permission==="granted")checkReminders()}}
document.addEventListener("click",e=>{if(e.target.id==="quickCreate")requestNotifications()});
function iso(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function fmtDate(s){return new Intl.DateTimeFormat("fr-FR",{day:"numeric",month:"short",year:"numeric"}).format(new Date(s+"T12:00:00"))}
function statusName(s){return ({draft:"Brouillon",scheduled:"Programmée",published:"Publiée"})[s]||s}
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}

let selectedImage=null, visualBlob=null;
$("mediaFile").addEventListener("change",e=>{
 const file=e.target.files?.[0]; if(!file)return;
 if(!file.type.startsWith("image/")){$("visualMessage").textContent="Choisis un fichier image.";return}
 if(file.size>12*1024*1024){$("visualMessage").textContent="Image trop volumineuse (12 Mo maximum).";return}
 const reader=new FileReader();reader.onload=()=>{selectedImage=new Image();selectedImage.onload=()=>{$("previewPhoto").src=reader.result;$("previewPhoto").classList.remove("hidden");$("visualMessage").textContent="Image ajoutée à l’aperçu."};selectedImage.src=reader.result};reader.readAsDataURL(file);
});
function drawPublicationCanvas(){
 const canvas=document.createElement("canvas");canvas.width=1080;canvas.height=1080;const ctx=canvas.getContext("2d");
 const title=$("postTitle").value.trim()||"Une initiative qui fait avancer les choses";const pillar=$("postPillar").value.toUpperCase();
 if(selectedImage){
   const iw=selectedImage.width,ih=selectedImage.height,scale=Math.max(1080/iw,1080/ih),w=iw*scale,h=ih*scale;
   ctx.drawImage(selectedImage,(1080-w)/2,(1080-h)/2,w,h);
   const grad=ctx.createLinearGradient(0,350,0,1080);grad.addColorStop(0,"rgba(15,42,36,0.12)");grad.addColorStop(1,"rgba(15,42,36,0.94)");ctx.fillStyle=grad;ctx.fillRect(0,0,1080,1080);
 }else{
   const grad=ctx.createLinearGradient(0,0,1080,1080);grad.addColorStop(0,"#173D35");grad.addColorStop(1,"#243746");ctx.fillStyle=grad;ctx.fillRect(0,0,1080,1080);
   ctx.fillStyle="#ffffff12";ctx.beginPath();ctx.arc(950,120,380,0,Math.PI*2);ctx.fill();
 }
 ctx.fillStyle="#E7B94F";ctx.font="700 28px Arial";ctx.fillText("EDG STUDIO  /  "+pillar,86,125);
 ctx.fillStyle="#fff";ctx.font="800 76px Arial";
 const words=title.split(/\s+/);let lines=[],line="";
 for(const word of words){const test=line?line+" "+word:word;if(ctx.measureText(test).width>900&&line){lines.push(line);line=word}else line=test}if(line)lines.push(line);
 const maxLines=4;lines.slice(0,maxLines).forEach((l,i)=>ctx.fillText(l,86,700+i*91));
 ctx.fillStyle="#E7EFE8";ctx.font="600 24px Arial";ctx.fillText("AGIR  ·  PARTICIPER  ·  TRANSMETTRE",86,1010);
 ctx.fillStyle="#E7B94F";ctx.fillRect(86,930,110,5);
 return new Promise(resolve=>canvas.toBlob(blob=>resolve(blob),"image/png"));
}
$("makeVisualBtn").onclick=async()=>{
 if(!$("postTitle").value.trim()){$("visualMessage").textContent="Ajoute d’abord un titre pour composer le visuel.";return}
 $("visualMessage").textContent="Composition du visuel…";visualBlob=await drawPublicationCanvas();
 const url=URL.createObjectURL(visualBlob);$("previewPhoto").classList.add("hidden");
 const old=$("previewArt").querySelector("img.generated-preview");if(old)old.remove();
 const img=document.createElement("img");img.className="generated-preview";img.src=url;img.alt="Visuel final généré";img.style.cssText="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:2";$("previewArt").appendChild(img);
 $("downloadVisualBtn").disabled=false;$("visualMessage").textContent="Visuel 1080 × 1080 prêt. Télécharge-le en PNG.";
};
$("downloadVisualBtn").onclick=()=>{if(!visualBlob)return;const url=URL.createObjectURL(visualBlob),a=document.createElement("a");a.href=url;a.download="ed-studio-publication.png";a.click();URL.revokeObjectURL(url)};


$("todayLabel").textContent=new Intl.DateTimeFormat("fr-FR",{weekday:"long",day:"numeric",month:"long"}).format(new Date()).toUpperCase();
