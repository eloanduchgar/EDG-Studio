
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js";
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js";
import { getFirestore, collection, addDoc, getDocs, doc, updateDoc, deleteDoc, query, orderBy } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBfLNLuEfeb3e9MOg1q0PSR-9_G7pbv5CM",
  authDomain: "edg-studio-6deaf.firebaseapp.com",
  projectId: "edg-studio-6deaf",
  storageBucket: "edg-studio-6deaf.firebasestorage.app",
  messagingSenderId: "943540013148",
  appId: "1:943540013148:web:4fdd35880f685f01123e99"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const $ = (s) => document.querySelector(s);
let posts = [], editingId = null, selectedImage = null;

const form = $("#postForm");
const status = (message, error=false) => { $("#feedback").textContent = message; $("#feedback").className = error ? "feedback error" : "feedback"; };

onAuthStateChanged(auth, async user => {
  $("#authView").hidden = !!user;
  $("#appView").hidden = !user;
  if (user) { $("#userEmail").textContent = user.email || ""; await loadPosts(); }
});
$("#loginForm").addEventListener("submit", async e => {
  e.preventDefault();
  try { await signInWithEmailAndPassword(auth, $("#email").value.trim(), $("#password").value); status(""); }
  catch(err) { status(authMessage(err), true); }
});
$("#signupBtn").addEventListener("click", async () => {
  try { await createUserWithEmailAndPassword(auth, $("#email").value.trim(), $("#password").value); status(""); }
  catch(err) { status(authMessage(err), true); }
});
$("#logoutBtn").addEventListener("click", () => signOut(auth));
function authMessage(err) {
  const map = {"auth/api-key-not-valid-please-pass-a-valid-api-key":"La clé API Firebase est refusée. Vérifie que la configuration correspond bien à l'application Web sélectionnée dans Firebase.",
  "auth/invalid-credential":"Identifiants incorrects.", "auth/user-not-found":"Aucun compte ne correspond à cette adresse.",
  "auth/wrong-password":"Mot de passe incorrect.", "auth/email-already-in-use":"Cette adresse possède déjà un compte.",
  "auth/weak-password":"Le mot de passe doit contenir au moins 6 caractères.", "auth/invalid-email":"Adresse e-mail invalide."};
  return map[err.code] || `Une erreur est survenue (${err.code || "inconnue"}). Consulte la console du navigateur.`;
}
async function loadPosts() {
  const q = query(collection(db, "users", auth.currentUser.uid, "posts"), orderBy("date", "asc"));
  try { const snap = await getDocs(q); posts = snap.docs.map(d => ({id:d.id,...d.data()})); render(); }
  catch(err) { status("Impossible de charger les publications. Vérifie les règles Firestore. " + err.message, true); }
}
function render() {
  const list = $("#postsList"); list.innerHTML = "";
  posts.forEach(p => {
    const item = document.createElement("article"); item.className = "post-card";
    item.innerHTML = `<div><span class="tag">${escapeHtml(p.pillar || "Projet")}</span><span class="tag">${escapeHtml(p.format || "Publication")}</span></div><h3></h3><p></p><small></small><div class="actions"><button class="secondary edit">Modifier</button><button class="danger delete">Supprimer</button><button class="secondary published">Marquer publié</button></div>`;
    item.querySelector("h3").textContent = p.title || "Sans titre";
    item.querySelector("p").textContent = p.caption || p.brief || "";
    item.querySelector("small").textContent = `${p.date || ""} · ${p.time || ""} · ${p.status || "À préparer"}`;
    item.querySelector(".edit").onclick = () => editPost(p);
    item.querySelector(".delete").onclick = () => removePost(p.id);
    item.querySelector(".published").onclick = () => changeStatus(p.id, "Publié");
    list.append(item);
  });
  $("#emptyState").hidden = posts.length !== 0;
  $("#postCount").textContent = posts.length;
}
function escapeHtml(s="") { return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
form.addEventListener("submit", async e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form).entries());
  data.updatedAt = new Date().toISOString();
  try {
    if (editingId) await updateDoc(doc(db,"users",auth.currentUser.uid,"posts",editingId),data);
    else { data.createdAt = data.updatedAt; await addDoc(collection(db,"users",auth.currentUser.uid,"posts"),data); }
    resetForm(); await loadPosts(); status("Publication enregistrée.");
  } catch(err) { status("Enregistrement impossible : " + err.message, true); }
});
function editPost(p) { editingId=p.id; Object.entries(p).forEach(([k,v])=>{const el=form.elements[k]; if(el) el.value=v;}); $("#saveBtn").textContent="Enregistrer les modifications"; window.scrollTo({top:0,behavior:"smooth"}); }
function resetForm() { editingId=null; form.reset(); $("#saveBtn").textContent="Enregistrer la publication"; }
$("#cancelEdit").onclick=resetForm;
async function removePost(id) { if(!confirm("Supprimer cette publication ?")) return; await deleteDoc(doc(db,"users",auth.currentUser.uid,"posts",id)); await loadPosts(); }
async function changeStatus(id,value) { await updateDoc(doc(db,"users",auth.currentUser.uid,"posts",id),{status:value}); await loadPosts(); }
$("#imageInput").addEventListener("change",e=>{selectedImage=e.target.files[0]||null; $("#imageName").textContent=selectedImage?.name||"Aucune image";});
$("#exportBtn").onclick=async()=>{
  const canvas=document.createElement("canvas"); canvas.width=1080; canvas.height=1080;
  const ctx=canvas.getContext("2d"); ctx.fillStyle="#F5F2E9";ctx.fillRect(0,0,1080,1080);
  ctx.fillStyle="#173D35";ctx.fillRect(0,0,1080,18);
  if(selectedImage){try{const img=await createImageBitmap(selectedImage);const scale=Math.max(1080/img.width,1080/img.height);const w=img.width*scale,h=img.height*scale;ctx.drawImage(img,(1080-w)/2,(1080-h)/2, w,h);ctx.fillStyle="rgba(23,61,53,.55)";ctx.fillRect(0,0,1080,1080);}catch{}}
  ctx.fillStyle="#FFFFFF";ctx.font="bold 72px Arial";ctx.fillText($("#visualTitle").value||"AGIR AUJOURD'HUI",80,760,920);
  ctx.font="32px Arial";ctx.fillText($("#visualSubtitle").value||"Engagement • Projets • Environnement",80,835,920);
  ctx.font="bold 26px Arial";ctx.fillText("EDG STUDIO",80,1000);
  const a=document.createElement("a");a.download="edg-studio-visuel.png";a.href=canvas.toDataURL("image/png");a.click();
};
$("#captionHelper").onclick=()=>{const title=form.elements.title.value||"notre action";const pillar=form.elements.pillar.value||"Engagement";form.elements.caption.value=`Aujourd'hui, ${title.toLowerCase()} : une initiative concrète autour de ${pillar.toLowerCase()}. Merci à toutes les personnes mobilisées !`;};
