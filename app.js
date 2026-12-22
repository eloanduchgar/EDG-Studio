import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js";

// Configuration issue: all fields must come from the same Firebase Web app.
const firebaseConfig = {
  apiKey: "AIzaSyBfLNLuEfeb3e9MOg1q0PSR-9_G7pbv5CM",
  authDomain: "edg-studio-6deaf.firebaseapp.com",
  projectId: "edg-studio-6deaf",
  messagingSenderId: "943540013148",
  appId: "1:943540013148:web:4fdd35880f685f01123e99"
};

const firebaseApp = initializeApp(firebaseConfig);
const auth = getAuth(firebaseApp);
const db = getFirestore(firebaseApp);
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];

const themes = {
  republic: { cls: "theme-blue", accent: "#c83d49", bg: "#ffffff" },
  nature: { cls: "theme-nature", accent: "#24734f", bg: "#e8f0e9" },
  editorial: { cls: "theme-editorial", accent: "#c83d49", bg: "#ffffff" },
  impact: { cls: "theme-impact", accent: "#c83d49", bg: "#173b67" },
  minimal: { cls: "theme-minimal", accent: "#b28b62", bg: "#f2eee7" },
  mediterranean: { cls: "theme-mediterranean", accent: "#1686a3", bg: "#f8f4e9" },
  lavender: { cls: "theme-lavender", accent: "#8054a2", bg: "#f1eafa" },
  terracotta: { cls: "theme-terracotta", accent: "#bd6045", bg: "#f6e8df" },
  mono: { cls: "theme-mono", accent: "#222222", bg: "#f4f4f2" }
};
const defaultPage = () => ({
  kicker: "ENGAGEMENT CITOYEN", title: "Agir\nensemble.",
  subtitle: "Des initiatives concrètes pour demain.",
  footer: "EDG · ENGAGEMENT & INITIATIVES", theme: "republic",
  layout: "bands", bg: "solid", sticker: "", type: "Couverture", photo: "", photoFit: "cover", photoPosition: "center", photoZoom: 100, photoX:50, photoY:50, photoOpacity:24, photoRotation:0, font: "condensed", elements: []
});
let pages = [defaultPage()], current = 0, mode = "single", format = "social", selectedElement = -1;
let plans = [], uid = null, saveTimer = null;
let monthCursor = new Date(), selectedCalendarDate = "", reminderInterval = null;
const workspaceRef = () => doc(db, "users", uid, "workspace", "main");
const photoCacheKey = () => `edgStudioPhotos:${uid || "local"}`;
const projectCacheKey = () => `edgStudioProjects:${uid || "local"}`;
let undoStack = [], redoStack = [], restoringHistory = false;
function rememberHistory() { if (restoringHistory) return; undoStack.push(JSON.stringify({ pages, current, mode, format })); if (undoStack.length > 40) undoStack.shift(); redoStack = []; updateHistoryButtons(); }
function updateHistoryButtons() { const u=document.querySelector("#undoBtn"), r=document.querySelector("#redoBtn"); if(u)u.disabled=!undoStack.length; if(r)r.disabled=!redoStack.length; }
function restoreSnapshot(raw) { if(!raw)return; restoringHistory=true; const d=JSON.parse(raw); pages=d.pages||[defaultPage()]; current=Math.min(d.current||0,pages.length-1); mode=d.mode||"single"; format=d.format||"social"; syncFormatControls();syncModeControls();render();restoringHistory=false;updateHistoryButtons();scheduleSave(); }
const page = () => pages[current];
const safeText = value => String(value ?? "");

function escapeHtml(value = "") {
  return safeText(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}
function setCloudStatus(message) { if ($("#cloudState")) $("#cloudState").textContent = message; }
function showAuthError(message) { if ($("#authError")) $("#authError").textContent = message; }
function authMessage(error) {
  const map = {
    "auth/invalid-email": "Adresse e-mail invalide.",
    "auth/user-not-found": "Aucun compte ne correspond à cette adresse.",
    "auth/wrong-password": "Mot de passe incorrect.",
    "auth/invalid-credential": "Adresse e-mail ou mot de passe incorrect.",
    "auth/email-already-in-use": "Cette adresse e-mail est déjà utilisée.",
    "auth/weak-password": "Le mot de passe doit contenir au moins 6 caractères.",
    "auth/too-many-requests": "Trop de tentatives. Réessayez plus tard.",
    "auth/network-request-failed": "Connexion Internet indisponible.",
    "auth/operation-not-allowed": "Activez la connexion par e-mail et mot de passe dans Firebase Authentication.",
    "auth/unauthorized-domain": "Ajoutez le domaine du site dans Authentication > Paramètres > Domaines autorisés.",
    "permission-denied": "Accès refusé par Firestore : vérifiez les règles publiées.",
  };
  if (error?.code?.includes("api-key-not-valid")) return "Firebase refuse la clé API. Vérifiez la clé et l'application Web dans la même configuration Firebase.";
  return map[error?.code] || `Erreur : ${error?.message || error?.code || "inconnue"}`;
}

let loginInProgress = false;
async function performLogin(event) {
  if (event) event.preventDefault();
  if (loginInProgress) return;
  const button = $("#authSubmit");
  const emailField = $("#authEmail");
  const passwordField = $("#authPassword");
  if (!emailField || !passwordField) {
    showAuthError("Le formulaire de connexion est incomplet. Rechargez la page.");
    return;
  }
  const email = emailField.value.trim();
  const password = passwordField.value;
  if (!email || !password) {
    showAuthError("Saisissez votre adresse e-mail et votre mot de passe.");
    return;
  }
  loginInProgress = true;
  if (button) { button.disabled = true; button.textContent = "Connexion…"; }
  showAuthError("Connexion en cours…");
  try {
    await signInWithEmailAndPassword(auth, email, password);
    showAuthError("");
  } catch (error) {
    console.error("Échec de connexion EDG Studio", error);
    showAuthError(authMessage(error));
  } finally {
    loginInProgress = false;
    if (button) { button.disabled = false; button.textContent = "Se connecter"; }
  }
}

// Le formulaire et le bouton appellent le même gestionnaire pour éviter
// qu'un changement de comportement du navigateur bloque l'envoi.
$("#authForm")?.addEventListener("submit", performLogin);
$("#authSubmit")?.addEventListener("click", event => {
  if (event.detail === 0) return; // le clic clavier passe par submit
  if (event.target.form?.requestSubmit) return; // le submit du formulaire prendra le relais
  performLogin(event);
});
window.edgStudioLogin = performLogin;
$("#logoutBtn")?.addEventListener("click", () => signOut(auth));

async function loadCloud() {
  if (!uid) return;
  setCloudStatus("Chargement…");
  try {
    const snapshot = await getDoc(workspaceRef());
    if (snapshot.exists()) {
      const data = snapshot.data();
      if (Array.isArray(data.pages) && data.pages.length) {
        let cached=[]; try { cached=JSON.parse(localStorage.getItem(photoCacheKey())||"[]"); } catch {}
        pages = data.pages.map((item,index)=>({...item,photo:cached[index]||""}));
      }
      if (Array.isArray(data.plans)) plans = data.plans;
      if (data.mode) mode = data.mode;
      if (data.format) format = data.format;
      if ($("#captionInput")) $("#captionInput").value = data.caption || "";
      if ($("#hashtagsInput")) $("#hashtagsInput").value = data.hashtags || "";
      if ($("#instagramHandle")) $("#instagramHandle").value = data.instagramHandle || "";
      if ($("#facebookHandle")) $("#facebookHandle").value = data.facebookHandle || "";
      if (data.monthCursor) monthCursor = new Date(data.monthCursor);
    } else await saveCloud();
    syncFormatControls(); syncModeControls(); render(); renderPlans(); renderCalendar();
    setCloudStatus("Synchronisé avec Firebase");
  } catch (error) {
    console.error("Lecture Firestore", error);
    setCloudStatus("Erreur de synchronisation");
    showAuthError(authMessage(error));
  }
}
function scheduleSave() {
  if (!uid) return;
  setCloudStatus("Enregistrement…");
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveCloud, 650);
}
async function saveCloud() {
  if (!uid) return;
  try {
    try { localStorage.setItem(photoCacheKey(), JSON.stringify(pages.map(item=>item.photo||""))); } catch {}
    await setDoc(workspaceRef(), {
      pages: pages.map(({photo, ...item})=>item), plans, caption: $("#captionInput")?.value || "",
      hashtags: $("#hashtagsInput")?.value || "", instagramHandle: $("#instagramHandle")?.value || "", facebookHandle: $("#facebookHandle")?.value || "", mode, format,
      monthCursor: monthCursor.toISOString(), updatedAt: serverTimestamp()
    }, { merge: true });
    setCloudStatus("Enregistré dans Firebase");
  } catch (error) {
    console.error("Écriture Firestore", error);
    setCloudStatus("Échec de sauvegarde");
  }
}
function syncFormatControls() { $$(".format").forEach(button => button.classList.toggle("selected", button.dataset.format === format)); }
function syncModeControls() { $$(".mode").forEach(button => button.classList.toggle("selected", button.dataset.mode === mode)); }
function formatRatio() {
  return ({ social: "4 / 5", square: "1 / 1", igportrait: "4 / 5", iglandscape: "1.91 / 1", igprofile: "1 / 1", story: "9 / 16", fbstory: "9 / 16", flyer: "0.707 / 1", text: "0.707 / 1", slide: "16 / 9", fbfeed: "1200 / 630", fbsquare: "1 / 1", fbportrait: "4 / 5", fbprofile: "1 / 1", fbcover: "1640 / 624", fbgroup: "1640 / 856", fbevent: "1920 / 1005" })[format] || "4 / 5";
}
function render() {
  const data = page();
  const artboard = $("#artboard");
  if (!artboard) return;
  const theme = themes[data.theme] || themes.republic;
  artboard.className = `artboard ${theme.cls} layout-${data.layout || "bands"} bg-${data.bg || "solid"}`;
  artboard.style.aspectRatio = formatRatio();
  artboard.style.maxWidth = ["slide","fbfeed","iglandscape","fbevent","fbcover","fbgroup"].includes(format) ? "720px" : ["story","fbstory"].includes(format) ? "380px" : "520px";
  artboard.style.setProperty("--accent", data.customAccent || theme.accent);
  artboard.style.setProperty("--photo", data.photo ? `url("${data.photo}")` : "none");
  artboard.style.setProperty("--photo-opacity", data.photo ? ".24" : "0");
  artboard.style.setProperty("--photo-size", data.photoFit === "contain" ? "contain" : data.photoFit === "stretch" ? "100% 100%" : `${Math.max(100, Number(data.photoZoom)||100)}%`);
  artboard.style.setProperty("--photo-position", `${data.photoX ?? 50}% ${data.photoY ?? 50}%`);
  artboard.style.setProperty("--photo-opacity", data.photo ? String((data.photoOpacity ?? 24)/100) : "0");
  if ($("#photoFit")) $("#photoFit").value = data.photoFit || "cover";
  if ($("#photoPosition")) $("#photoPosition").value = data.photoPosition || "center";
  if ($("#photoZoom")) $("#photoZoom").value = data.photoZoom || 100;
  if ($("#photoX")) $("#photoX").value = data.photoX ?? 50;
  if ($("#photoY")) $("#photoY").value = data.photoY ?? 50;
  if ($("#photoOpacity")) $("#photoOpacity").value = data.photoOpacity ?? 24;
  if ($("#photoRotation")) $("#photoRotation").value = data.photoRotation ?? 0;
  $("#kicker").textContent = data.kicker || "";
  $("#pageNo").textContent = `${current + 1}/${pages.length}`;
  $("#artTitle").textContent = data.title || "";
  $("#artSubtitle").textContent = data.subtitle || "";
  const socialTag = [$("#instagramHandle")?.value ? "@" + $("#instagramHandle").value.replace(/^@/, "") : "", $("#facebookHandle")?.value ? "FB · " + $("#facebookHandle").value : ""].filter(Boolean).join("  ·  ");
  $("#artFooter").textContent = [data.footer || "", socialTag].filter(Boolean).join("   |   ");
  $("#artSticker").textContent = data.sticker || "";
  $("#artTitle").style.fontFamily = ({ condensed: "'Barlow Condensed'", space: "'Space Grotesk'", serif: "'Playfair Display'", sans: "'DM Sans'" })[data.font || "condensed"];
  $("#pageCounter").textContent = `Page ${current + 1} sur ${pages.length}`;
  $("#kickerInput").value = data.kicker || "";
  $("#titleInput").value = data.title || "";
  $("#subtitleInput").value = data.subtitle || "";
  $("#footerInput").value = data.footer || "";
  $("#fontSelect").value = data.font || "condensed";
  $$(".style-choice").forEach(button => button.classList.toggle("chosen", button.dataset.style === data.theme));
  renderElements();
  renderVisualElements(data, artboard);
  $$("#layouts button").forEach(button => button.classList.toggle("active", button.dataset.layout === data.layout));
  $$("#backgrounds button").forEach(button => button.classList.toggle("active", button.dataset.bg === data.bg));
  $$("#pageTypes button").forEach(button => button.classList.toggle("active", button.dataset.type === data.type));
  $("#thumbs").innerHTML = pages.map((item, index) => {
    const t = themes[item.theme] || themes.republic;
    return `<button class="thumb ${index === current ? "active" : ""}" data-index="${index}" style="background:${t.bg};color:${t.accent}">${escapeHtml(item.title).replace(/\n/g, "<br>")}<span>${index + 1} · ${escapeHtml(item.type || "Page")}</span></button>`;
  }).join("");
  $$("#thumbs .thumb").forEach(button => button.addEventListener("click", () => { current = Number(button.dataset.index); render(); }));
  $("#brandCheck").textContent = "✓ Charte appliquée";
  scheduleSave();
}
function renderVisualElements(data, artboard) {
  artboard.querySelector(".export-elements-layer")?.remove();
  const items = data.elements || [];
  if (!items.length) return;
  const layer = document.createElement("div");
  layer.className = "export-elements-layer";
  layer.setAttribute("aria-hidden", "true");
  items.forEach((el, index) => {
    const isFrame = el.kind === "frame";
    const isImage = el.kind === "image";
    const node = document.createElement(isImage ? "img" : "div");
    node.className = `export-element export-element-${el.kind || "text"}`;
    node.dataset.elementIndex = String(index);
    if (isImage) {
      node.src = el.src || "";
      node.alt = el.text || "Image ajoutée";
      node.draggable = false;
      node.style.width = `${Math.max(3, Number(el.size) || 24)}%`;
      node.style.height = "auto";
      node.style.objectFit = "contain";
      node.style.opacity = String(Math.max(0.05, Math.min(1, Number(el.opacity ?? 100) / 100)));
    } else if (isFrame) {
      node.style.setProperty("--frame-color", el.color || "#173b67");
      node.style.width = `${Math.max(8, Number(el.size) || 30)}%`;
      node.style.opacity = String(Math.max(0.05, Math.min(1, Number(el.opacity ?? 100) / 100)));
      if (el.src) {
        node.classList.add("has-image");
        const img = document.createElement("img");
        img.src = el.src;
        img.alt = el.text || "Photo dans le cadre";
        img.draggable = false;
        node.append(img);
      } else {
        const placeholder = document.createElement("span");
        placeholder.className = "frame-placeholder";
        placeholder.textContent = "＋ Ajouter une photo";
        node.append(placeholder);
      }
    } else {
      const graphicPaths = {
        star: '<polygon points="50,3 61,36 96,36 68,57 79,91 50,70 21,91 32,57 4,36 39,36"/>',
        sparkle: '<path d="M50 2 C56 30 70 44 98 50 C70 56 56 70 50 98 C44 70 30 56 2 50 C30 44 44 30 50 2Z"/>',
        diamond: '<polygon points="50,3 94,50 50,97 6,50"/>',
        flower: '<path d="M50 50 C24 50 20 24 38 20 C48 18 50 32 50 50 C50 24 76 20 80 38 C82 48 68 50 50 50 C76 50 80 76 62 80 C52 82 50 68 50 50 C50 76 24 80 20 62 C18 52 32 50 50 50Z"/><circle cx="50" cy="50" r="8"/>',
        leaf: '<path d="M12 82 C12 28 48 8 90 10 C90 52 70 88 20 88 C42 66 58 48 80 26"/>',
        arrow: '<path d="M15 85 L82 18 M42 18 H82 V58"/>'
      };
      node.style.color = el.color || data.customAccent || themes[data.theme]?.accent || "#173b67";
      node.style.setProperty("--element-size", `${Math.max(1, Number(el.size) || 8)}%`);
      // iOS may render Unicode asterisk/star characters as colored emoji.
      // Convert legacy text symbols to a real SVG so the design is identical on every device.
      // Normalize emoji presentation selectors before matching legacy decorative glyphs.
      // iOS commonly stores ✳️ as U+2733 + U+FE0F, which the older exact regex missed.
      const normalizedGlyph = String(el.text || "").normalize("NFC").replace(/[\uFE0E\uFE0F\u200D\uFE0B]/gu, "").trim();
      // Match the decorative asterisk even when it is stored with extra whitespace,
      // an emoji variation selector, or under a legacy/non-text element kind.
      const legacyAsterisk = /^[✳✱✴✢✣✥✦✧❇❈❉❊❋✺✻✼✽✾✿*]+$/u.test(normalizedGlyph);
      if (graphicPaths[el.kind] || legacyAsterisk) {
        node.classList.add("export-element-vector");
        node.textContent = "";
        node.style.background = "transparent";
        node.style.border = "0";
        const svg = document.createElementNS("http://www.w3.org/2000/svg","svg");
        svg.setAttribute("viewBox","0 0 100 100");
        svg.setAttribute("width","100%");
        svg.setAttribute("height","100%");
        svg.setAttribute("aria-hidden","true");
        const isStrokeShape = legacyAsterisk || el.kind==="arrow" || el.kind==="leaf";
        const shape = document.createElementNS("http://www.w3.org/2000/svg", isStrokeShape ? "path" : "g");
        if (legacyAsterisk) {
          shape.setAttribute("d", "M50 4 V96 M4 50 H96 M17.5 17.5 L82.5 82.5 M82.5 17.5 L17.5 82.5");
          shape.setAttribute("fill","none");
          shape.setAttribute("stroke","currentColor");
          shape.setAttribute("stroke-width","5");
          shape.setAttribute("stroke-linecap","square");
        } else if (el.kind==="arrow"||el.kind==="leaf") {
          shape.setAttribute("d", el.kind==="arrow" ? "M15 85 L82 18 M42 18 H82 V58" : "M12 82 C12 28 48 8 90 10 C90 52 70 88 20 88 C42 66 58 48 80 26");
          shape.setAttribute("fill","none"); shape.setAttribute("stroke","currentColor"); shape.setAttribute("stroke-width","7"); shape.setAttribute("stroke-linecap","round"); shape.setAttribute("stroke-linejoin","round");
        } else {
          shape.innerHTML = graphicPaths[el.kind];
          shape.setAttribute("fill",el.kind==="flower"?"currentColor":"currentColor");
          if(el.kind==="flower") shape.setAttribute("stroke","currentColor");
        }
        svg.append(shape); node.append(svg);
      } else {
        node.textContent = ["circle", "rect", "line"].includes(el.kind) ? "" : (el.text || "");
      }
      if (el.kind === "text" || el.kind === "badge") {
        node.style.fontFamily = el.fontFamily ? `"${String(el.fontFamily).replace(/["\\]/g,"")}",sans-serif` : "DM Sans,sans-serif";
        node.style.fontWeight = el.bold === false ? "500" : "800";
        node.style.fontStyle = el.italic ? "italic" : "normal";
        node.style.textAlign = el.textAlign || "center";
        node.style.color = el.color || data.customAccent || "#173b67";
        if (el.kind === "text" && el.backgroundMode && el.backgroundMode !== "none") {
          const hex=(el.backgroundColor||"#ffffff").replace("#","");
          const r=parseInt(hex.slice(0,2),16)||255,g=parseInt(hex.slice(2,4),16)||255,b=parseInt(hex.slice(4,6),16)||255;
          const alpha=Math.max(0,Math.min(100,Number(el.backgroundOpacity??82)))/100;
          node.style.backgroundColor=el.backgroundMode==="solid"?`rgb(${r},${g},${b})`:`rgba(${r},${g},${b},${alpha})`;
          node.style.padding=`${Math.max(0,Number(el.padding??8))}px`; node.style.borderRadius=`${Math.max(0,Number(el.radius??8))}px`; node.classList.add("has-text-background");
        }
        const bw=Math.max(0,Number(el.borderWidth)||0); node.style.border=bw?`${bw}px solid ${el.borderColor||"#173b67"}`:"none";
        node.style.boxShadow=el.shadow==="soft"?"0 2px 9px rgba(0,0,0,.28)":el.shadow==="strong"?"0 4px 14px rgba(0,0,0,.5)":"none";
        const ow=Math.max(0,Number(el.outlineWidth)||0); node.style.webkitTextStroke=ow?`${ow}px ${el.outlineColor||"#000000"}`:"0 transparent";
        if(el.kind==="text")node.style.whiteSpace="pre-wrap";
      }
      if (el.kind === "badge") { node.style.backgroundColor = el.color || data.customAccent || themes[data.theme]?.accent || "#173b67"; node.style.color = "#fff"; }
      if (el.kind === "text") node.style.whiteSpace = "pre-wrap";
    }
    node.style.left = `${Number(el.x ?? 50)}%`;
    node.style.top = `${Number(el.y ?? 50)}%`;
    node.style.zIndex = String(Number(el.zIndex ?? index + 10));
    node.style.rotate = `${Number(el.rotation || 0)}deg`;
    if (selectedElement === index && !el.locked) {
      node.classList.add("is-selected");
      const handle = document.createElement("span");
      handle.className = "editor-resize-handle";
      handle.dataset.resizeHandle = "se";
      node.append(handle);
      const rotate = document.createElement("span");
      rotate.className = "editor-rotate-handle";
      rotate.dataset.rotateHandle = "rotate";
      node.append(rotate);
    }
    if (el.locked) node.classList.add("is-locked");
    layer.append(node);
  });
  artboard.append(layer);
}
function renderElements(){
  const host=$("#elementList"), editor=$("#elementEditor"), list=page().elements||[]; if(!host)return;
  host.innerHTML=""; if(!list.length)host.innerHTML='<p class="hint">Aucun élément supplémentaire.</p>';
  list.forEach((el,i)=>{const b=document.createElement("button");b.type="button";b.className="element-row"+(i===selectedElement?" active":"");b.textContent=`${i+1}. ${el.kind==="image"?"Image":el.kind} ${el.locked?"· Verrouillé":""} · ${el.text||el.kind}`;b.onclick=()=>{selectedElement=i;renderElements();render();};host.append(b);});
  const el=list[selectedElement]; if(editor)editor.hidden=!el; if(!el)return;
  const values={elementText:el.text||"",elementColor:el.color||"#173b67",elementSize:el.size||(el.kind==="image"?24:8),elementX:el.x??50,elementY:el.y??50,elementRotation:el.rotation||0,elementOpacity:el.opacity??100,elementFont:el.fontFamily||"DM Sans",elementAlign:el.textAlign||"center",elementBgColor:el.backgroundColor||"#ffffff",elementBgMode:el.backgroundMode||"none",elementBgOpacity:el.backgroundOpacity??82,elementPadding:el.padding??8,elementRadius:el.radius??8,elementBorderColor:el.borderColor||"#173b67",elementBorderWidth:el.borderWidth??0,elementShadow:el.shadow||"none",elementOutlineColor:el.outlineColor||"#000000",elementOutlineWidth:el.outlineWidth??0};
  Object.entries(values).forEach(([id,v])=>{const n=$("#"+id);if(n)n.value=v;});
  $("#elementBold")?.classList.toggle("active",el.bold!==false); $("#elementItalic")?.classList.toggle("active",!!el.italic);
  const colorBox=$("#elementTextOptions"); if(colorBox)colorBox.hidden=el.kind==="image"||el.kind==="frame";
  const lock=$("#lockElement"); if(lock)lock.textContent=el.locked?"Déverrouiller":"Verrouiller";
}
function updateSelectedElement(id,value){
 const el=page().elements?.[selectedElement];if(!el)return;
 const keys={elementText:"text",elementColor:"color",elementSize:"size",elementX:"x",elementY:"y",elementRotation:"rotation",elementOpacity:"opacity",elementFont:"fontFamily",elementAlign:"textAlign",elementBgColor:"backgroundColor",elementBgMode:"backgroundMode",elementBgOpacity:"backgroundOpacity",elementPadding:"padding",elementRadius:"radius",elementBorderColor:"borderColor",elementBorderWidth:"borderWidth",elementShadow:"shadow",elementOutlineColor:"outlineColor",elementOutlineWidth:"outlineWidth"};
 if(!keys[id])return; rememberHistory();
 el[keys[id]]=["elementSize","elementX","elementY","elementRotation","elementOpacity","elementBgOpacity","elementPadding","elementRadius","elementBorderWidth","elementOutlineWidth"].includes(id)?Number(value):value;
 renderElements();render();scheduleSave();
}
function addElement(kind){rememberHistory();const defaults={text:{text:"Votre texte",size:8},badge:{text:"INFORMATION",size:6},circle:{text:"",size:12},rect:{text:"",size:12},line:{text:"",size:8},star:{text:"",size:8},sparkle:{text:"",size:8},flower:{text:"",size:10},leaf:{text:"",size:9},diamond:{text:"",size:8},arrow:{text:"",size:9},frame:{text:"Cadre photo",size:30,opacity:100}};page().elements=page().elements||[];page().elements.push({kind,...(defaults[kind]||defaults.text),color:themes[page().theme]?.accent||"#173b67",x:50,y:50,zIndex:Math.max(10,...page().elements.map(e=>Number(e.zIndex)||0))+1});selectedElement=page().elements.length-1;renderElements();render();scheduleSave();}
function updateSelectedElement(id,value){const el=page().elements?.[selectedElement];if(!el)return;rememberHistory();const keys={elementText:"text",elementColor:"color",elementSize:"size",elementX:"x",elementY:"y",elementRotation:"rotation",elementOpacity:"opacity"};el[keys[id]]=["elementSize","elementX","elementY","elementRotation","elementOpacity"].includes(id)?Number(value):value;renderElements();render();scheduleSave();}
$$('[data-add-element]').forEach(b=>b.addEventListener('click',()=>addElement(b.dataset.addElement)));
["elementText","elementColor","elementSize","elementX","elementY","elementRotation","elementOpacity","elementFont","elementAlign","elementBgColor","elementBgMode","elementBgOpacity","elementPadding","elementRadius","elementBorderColor","elementBorderWidth","elementShadow","elementOutlineColor","elementOutlineWidth"].forEach(id=>["input","change"].forEach(evt=>$("#"+id)?.addEventListener(evt,e=>updateSelectedElement(id,e.target.value))));
$("#elementBold")?.addEventListener("click",()=>toggleSelectedTextStyle("bold"));
$("#elementItalic")?.addEventListener("click",()=>toggleSelectedTextStyle("italic"));
function toggleSelectedTextStyle(key){const el=page().elements?.[selectedElement];if(!el||el.kind!=="text")return;rememberHistory();el[key]=key==="bold"?(el.bold===false):!el[key];renderElements();render();scheduleSave();}
$("#deleteElement")?.addEventListener("click",()=>{if(selectedElement<0)return;rememberHistory();page().elements.splice(selectedElement,1);selectedElement=-1;renderElements();render();scheduleSave();});
function changeSelectedLayer(action){
 const list=page().elements||[],el=list[selectedElement];if(!el||el.locked)return;rememberHistory();
 const sorted=[...list].sort((a,b)=>Number(a.zIndex||0)-Number(b.zIndex||0)),idx=sorted.indexOf(el);
 if(action==="front")el.zIndex=Math.max(0,...list.map(e=>Number(e.zIndex)||0))+1;
 if(action==="back")el.zIndex=Math.min(0,...list.map(e=>Number(e.zIndex)||0))-1;
 if(action==="forward"&&idx<sorted.length-1){const next=sorted[idx+1];const a=Number(el.zIndex||0),b=Number(next.zIndex||0);el.zIndex=(a+b)/2;}
 if(action==="backward"&&idx>0){const prev=sorted[idx-1];const a=Number(el.zIndex||0),b=Number(prev.zIndex||0);el.zIndex=(a+b)/2;}
 renderElements();render();scheduleSave();
}
$("#layerToFront")?.addEventListener("click",()=>changeSelectedLayer("front"));
$("#layerForward")?.addEventListener("click",()=>changeSelectedLayer("forward"));
$("#layerBackward")?.addEventListener("click",()=>changeSelectedLayer("backward"));
$("#layerToBack")?.addEventListener("click",()=>changeSelectedLayer("back"));
$("#duplicateElement")?.addEventListener("click",()=>{const el=page().elements?.[selectedElement];if(!el)return;rememberHistory();const copy={...el,x:Math.min(95,Number(el.x||50)+4),y:Math.min(95,Number(el.y||50)+4),zIndex:Math.max(0,...page().elements.map(e=>Number(e.zIndex)||0))+1,locked:false};page().elements.push(copy);selectedElement=page().elements.length-1;renderElements();render();scheduleSave();});
$("#lockElement")?.addEventListener("click",()=>{const el=page().elements?.[selectedElement];if(!el)return;rememberHistory();el.locked=!el.locked;renderElements();render();scheduleSave();});
$("#elementImageInput")?.addEventListener("change", async event => {
 const file=event.target.files?.[0];if(!file)return;
 if(!file.type.startsWith("image/")){alert("Choisissez un fichier image.");return;}
 if(file.size>8*1024*1024){alert("Image trop volumineuse : 8 Mo maximum.");event.target.value="";return;}
 const reader=new FileReader();reader.onload=()=>{
   rememberHistory();page().elements=page().elements||[];
   const selected=page().elements[selectedElement];
   if(selected?.kind==="frame"&&!selected.locked){
     selected.src=String(reader.result);selected.text=file.name;
   }else{
     page().elements.push({kind:"image",text:file.name,src:String(reader.result),size:30,x:50,y:50,zIndex:Math.max(10,...page().elements.map(e=>Number(e.zIndex)||0))+1,opacity:100,rotation:0,locked:false});
     selectedElement=page().elements.length-1;
   }
   renderElements();render();scheduleSave();event.target.value="";
 };reader.readAsDataURL(file);
});
let elementDrag=null;
$("#artboard")?.addEventListener("pointerdown",event=>{
 const node=event.target.closest(".export-element");if(!node)return;
 const index=Number(node.dataset.elementIndex),el=page().elements?.[index];if(!el||el.locked)return;
 event.preventDefault();selectedElement=index;renderElements();
 const rect=$("#artboard").getBoundingClientRect();
 const mode=event.target.dataset.resizeHandle?"resize":event.target.dataset.rotateHandle?"rotate":"move";
 elementDrag={index,pointerId:event.pointerId,rect,mode,startX:event.clientX,startY:event.clientY,startSize:Number(el.size||24),startRotation:Number(el.rotation||0)};
 try{node.setPointerCapture(event.pointerId)}catch{}
});
$("#artboard")?.addEventListener("pointermove",event=>{
 if(!elementDrag||event.pointerId!==elementDrag.pointerId)return;
 const el=page().elements?.[elementDrag.index];if(!el)return;
 const r=elementDrag.rect,dx=(event.clientX-elementDrag.startX)/r.width*100,dy=(event.clientY-elementDrag.startY)/r.height*100;
 if(elementDrag.mode==="resize")el.size=Math.max(3,Math.min(90,elementDrag.startSize+dx*1.5));
 else if(elementDrag.mode==="rotate")el.rotation=Math.max(-180,Math.min(180,elementDrag.startRotation+dx*3));
 else {el.x=Math.max(0,Math.min(100,(event.clientX-r.left)/r.width*100));el.y=Math.max(0,Math.min(100,(event.clientY-r.top)/r.height*100));}
 const node=$("#artboard").querySelector(`[data-element-index="${elementDrag.index}"]`);
 if(node){node.style.left=`${el.x}%`;node.style.top=`${el.y}%`;node.style.width=el.kind==="image"?`${el.size}%`:"";node.style.rotate=`${Number(el.rotation||0)}deg`;node.style.setProperty("--element-size",`${Number(el.size)||8}%`);}
});
function finishElementDrag(event){if(!elementDrag||(event&&event.pointerId!==elementDrag.pointerId))return;elementDrag=null;renderElements();render();scheduleSave();}
$("#artboard")?.addEventListener("pointerup",finishElementDrag);
$("#artboard")?.addEventListener("pointercancel",finishElementDrag);
function setPageProperty(key, value) { rememberHistory(); page()[key] = value; render(); }
["kickerInput", "titleInput", "subtitleInput", "footerInput"].forEach((id, index) => {
  $("#" + id)?.addEventListener("input", event => {
    rememberHistory();
    page()[["kicker", "title", "subtitle", "footer"][index]] = event.target.value;
    $("#" + ["kicker", "artTitle", "artSubtitle", "artFooter"][index]).textContent = event.target.value;
    scheduleSave();
  });
});
$("#fontSelect")?.addEventListener("change", event => setPageProperty("font", event.target.value));
$("#accentSelect")?.addEventListener("change", event => {
  const colors = { red: "#c83d49", green: "#24734f", blue: "#245b91", yellow: "#e4b83f" };
  setPageProperty("customAccent", colors[event.target.value] || "");
});
$$(".tab").forEach(button => button.addEventListener("click", () => {
  $$(".tab").forEach(item => item.classList.toggle("active", item === button));
  $$(".tabpane").forEach(pane => pane.classList.toggle("active", pane.id === "pane-" + button.dataset.tab));
}));
$$(".style-choice").forEach(button => button.addEventListener("click", () => setPageProperty("theme", button.dataset.style)));
$$("#layouts button").forEach(button => button.addEventListener("click", () => setPageProperty("layout", button.dataset.layout)));
$$("#backgrounds button").forEach(button => button.addEventListener("click", () => setPageProperty("bg", button.dataset.bg)));
$$("#pageTypes button").forEach(button => button.addEventListener("click", () => setPageProperty("type", button.dataset.type)));
$$("[data-sticker]").forEach(button => button.addEventListener("click", () => setPageProperty("sticker", button.dataset.sticker)));
$("#stickerText")?.addEventListener("change", event => setPageProperty("sticker", event.target.value));
$$(".format").forEach(button => button.addEventListener("click", () => { format = button.dataset.format; syncFormatControls(); render(); }));
$$(".mode").forEach(button => button.addEventListener("click", () => { mode = button.dataset.mode; syncModeControls(); render(); }));
$$("[data-template]").forEach(button => button.addEventListener("click", () => {
  const presets = {
    explain: ["ON T'EXPLIQUE", "Le sujet en\nquelques pages", "Fais glisser pour comprendre."],
    event: ["RENDEZ-VOUS", "Un événement\nà ne pas manquer", "Date · heure · lieu"],
    action: ["PASSER À L'ACTION", "Agir ici,\nmaintenant.", "Une initiative concrète près de chez vous."],
    quote: ["À RETENIR", "Une idée\nà partager.", "Une citation ou un message fort."],
    free: ["EDG STUDIO", "Votre message\nici.", "Personnalisez cette page librement."]
  };
  const preset = presets[button.dataset.template];
  if (preset) { rememberHistory(); Object.assign(page(), { kicker: preset[0], title: preset[1], subtitle: preset[2] }); render(); }
}));
$("#addPage")?.addEventListener("click", () => { pages.splice(current + 1, 0, { ...page(), title: "Nouvelle\npage", subtitle: "Ajoutez votre contenu.", type: "Contenu", photo: "" }); current++; render(); });
$("#duplicatePage")?.addEventListener("click", () => { pages.splice(current + 1, 0, { ...page() }); current++; render(); });
$("#deletePage")?.addEventListener("click", () => {
  if (pages.length === 1) return alert("Un projet doit conserver au moins une page.");
  rememberHistory(); pages.splice(current, 1); current = Math.max(0, current - 1); render();
});
function movePage(delta) {
  const next = current + delta;
  if (next < 0 || next >= pages.length) return;
  rememberHistory(); [pages[current], pages[next]] = [pages[next], pages[current]]; current = next; render();
}
$("#moveLeft")?.addEventListener("click", () => movePage(-1));
$("#moveRight")?.addEventListener("click", () => movePage(1));
$("#prevPage")?.addEventListener("click", () => { current = (current - 1 + pages.length) % pages.length; render(); });
$("#nextPage")?.addEventListener("click", () => { current = (current + 1) % pages.length; render(); });

$("#photoInput")?.addEventListener("change", async event => {
  const file = event.target.files?.[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) return alert("Choisissez un fichier image.");
  if (file.size > 15 * 1024 * 1024) return alert("Image trop volumineuse : 15 Mo maximum.");
  try {
    rememberHistory();
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas"); canvas.width=Math.round(bitmap.width*scale); canvas.height=Math.round(bitmap.height*scale);
    canvas.getContext("2d").drawImage(bitmap,0,0,canvas.width,canvas.height); bitmap.close?.();
    page().photo = canvas.toDataURL("image/jpeg", .82);
    const cached=pages.map(item=>item.photo||"");
    try { localStorage.setItem(photoCacheKey(),JSON.stringify(cached)); } catch { alert("Le stockage local est plein. Supprimez quelques photos ou utilisez une image plus légère."); page().photo=""; return; }
    render(); setCloudStatus("Photo enregistrée sur cet appareil");
  } catch (error) { console.error("Photo locale",error); alert("Impossible de traiter cette image sur cet appareil."); }
});
["photoFit", "photoPosition", "photoZoom"].forEach(id => ["input", "change"].forEach(type => $("#" + id)?.addEventListener(type, event => {
  rememberHistory();
  const key = id === "photoFit" ? "photoFit" : id === "photoPosition" ? "photoPosition" : "photoZoom";
  page()[key] = id === "photoZoom" ? Number(event.target.value) : event.target.value;
  render(); scheduleSave();
})));
$("#removePhoto")?.addEventListener("click", () => { rememberHistory(); page().photo = ""; render(); scheduleSave(); });
$("#captionInput")?.addEventListener("input", scheduleSave);
$("#hashtagsInput")?.addEventListener("input", scheduleSave);
["instagramHandle", "facebookHandle"].forEach(id => $("#" + id)?.addEventListener("input", () => { render(); scheduleSave(); }));
$("#copyCaption")?.addEventListener("click", async () => {
  const text = [$("#captionInput").value.trim(), $("#hashtagsInput").value.trim()].filter(Boolean).join("\n\n");
  try { await navigator.clipboard.writeText(text); alert("Légende et hashtags copiés."); }
  catch { alert("Copie indisponible. Sélectionnez le texte manuellement."); }
});

function renderPlans() {
  const list = $("#plannedList");
  if (!list) return;
  list.replaceChildren();
  if (!plans.length) { list.innerHTML = '<p class="hint">Aucune publication planifiée pour le moment.</p>'; renderCalendar(); return; }
  plans.sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")));
  plans.forEach((plan, index) => {
    const item = document.createElement("div"); item.className = "planned-item";
    const info = document.createElement("div");
    const title = document.createElement("strong"); title.textContent = plan.title;
    const meta = document.createElement("span"); meta.className = "plan-meta"; meta.textContent = `${formatDate(plan.date)}${plan.time ? " · " + plan.time : ""}`;
    info.append(title, meta);
    const actions = document.createElement("div"); actions.className = "plan-actions";
    const edit = document.createElement("button"); edit.className = "outline"; edit.textContent = "Modifier";
    edit.addEventListener("click", () => {
      $("#planDate").value = plan.date; $("#planTime").value = plan.time || ""; $("#planTitle").value = plan.title;
      plans.splice(index, 1); renderPlans(); scheduleSave(); $("#planTitle").focus();
    });
    const remove = document.createElement("button"); remove.className = "outline"; remove.textContent = "Supprimer";
    remove.addEventListener("click", () => { plans.splice(index, 1); renderPlans(); scheduleSave(); });
    actions.append(edit, remove); item.append(info, actions); list.append(item);
  });
  renderCalendar();
}
$("#savePlan")?.addEventListener("click", () => {
  const date = $("#planDate").value, time = $("#planTime").value, title = $("#planTitle").value.trim();
  if (!date || !title) return alert("Indiquez au minimum une date et un nom de publication.");
  plans.push({ id: crypto.randomUUID?.() || String(Date.now()), date, time, title, reminded: false });
  $("#planTitle").value = ""; plans.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  renderPlans(); scheduleSave();
});
function formatDate(value) {
  if (!value) return "Date non définie";
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" }).format(new Date(value + "T12:00:00"));
}
function dateKey(date) { return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`; }
function renderCalendar() {
  const calendar = $("#editorialCalendar");
  if (!calendar) return;
  const year = monthCursor.getFullYear(), month = monthCursor.getMonth();
  const first = new Date(year, month, 1), offset = (first.getDay() + 6) % 7;
  const count = new Date(year, month + 1, 0).getDate();
  $("#calendarMonth").textContent = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" }).format(first);
  const headings = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
  calendar.innerHTML = headings.map(day => `<div class="calendar-weekday">${day}</div>`).join("");
  const cells = Math.ceil((offset + count) / 7) * 7;
  for (let i = 0; i < cells; i++) {
    const day = i - offset + 1;
    const date = new Date(year, month, day);
    const key = dateKey(date), inMonth = day > 0 && day <= count;
    const events = plans.filter(plan => plan.date === key);
    const cell = document.createElement("button");
    cell.type = "button"; cell.className = `calendar-day ${inMonth ? "" : "outside"} ${key === dateKey(new Date()) ? "today" : ""} ${key === selectedCalendarDate ? "selected" : ""}`;
    const number = document.createElement("span"); number.className = "date-number"; number.textContent = date.getDate(); cell.append(number);
    events.slice(0, 2).forEach((event, index) => { const badge = document.createElement("span"); badge.className = `calendar-event ${index % 2 ? "green" : ""}`; badge.textContent = event.title; cell.append(badge); });
    cell.addEventListener("click", () => { selectedCalendarDate = key; $("#planDate").value = key; renderCalendar(); });
    calendar.append(cell);
  }
}
$("#calendarPrev")?.addEventListener("click", () => { monthCursor.setMonth(monthCursor.getMonth() - 1); renderCalendar(); scheduleSave(); });
$("#calendarNext")?.addEventListener("click", () => { monthCursor.setMonth(monthCursor.getMonth() + 1); renderCalendar(); scheduleSave(); });
$("#calendarToday")?.addEventListener("click", () => { monthCursor = new Date(); selectedCalendarDate = dateKey(monthCursor); renderCalendar(); scheduleSave(); });
$("#enableReminders")?.addEventListener("click", async () => {
  if (!("Notification" in window)) { $("#reminderStatus").textContent = "Les notifications ne sont pas prises en charge par ce navigateur."; return; }
  const permission = await Notification.requestPermission();
  $("#reminderStatus").textContent = permission === "granted" ? "Rappels activés : gardez EDG Studio ouvert pour recevoir les alertes." : "Autorisation refusée. Vous pouvez l'activer dans les réglages du navigateur.";
  if (permission === "granted") checkReminders();
});
function checkReminders() {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  const now = Date.now(); let changed = false;
  plans.forEach(plan => {
    if (!plan.date || !plan.time || plan.reminded) return;
    const when = new Date(`${plan.date}T${plan.time}`).getTime();
    const diff = when - now;
    if (diff <= 15 * 60 * 1000 && diff > -60 * 1000) {
      new Notification("EDG Studio — rappel de publication", { body: `${plan.title} · Pensez à publier manuellement sur Instagram.` });
      plan.reminded = true; changed = true;
    }
  });
  if (changed) scheduleSave();
}

function exportDimensions() {
  if (format === "slide") return [1920, 1080];
  if (format === "iglandscape") return [1080, 566];
  if (format === "igportrait" || format === "fbportrait") return [1080, 1350];
  if (format === "igprofile" || format === "fbprofile") return [1080, 1080];
  if (format === "fbstory") return [1080, 1920];
  if (format === "fbgroup") return [1640, 856];
  if (format === "flyer" || format === "text") return [1240, 1754];
  if (format === "story") return [1080, 1920];
  if (format === "square") return [1080, 1080];
  if (format === "fbsquare") return [1200, 1200];
  if (format === "fbfeed") return [1200, 630];
  if (format === "fbcover") return [1640, 624];
  if (format === "fbevent") return [1920, 1005];
  return [1080, 1350];
}
function wrapText(context, text, x, y, maxWidth, lineHeight) {
  const words = safeText(text).split(/\s+/); let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (context.measureText(test).width > maxWidth && line) { context.fillText(line, x, y); line = word; y += lineHeight; }
    else line = test;
  }
  if (line) context.fillText(line, x, y);
}
async function canvasForPage(data, index) {
  // Capturer l'artboard dans ses dimensions réelles d'aperçu, puis le
  // mettre à l'échelle vers le format final. Ne pas redimensionner le DOM
  // cloné : les règles CSS (max-width, clamp, vw) changeraient la mise en page.
  if (!window.htmlToImage?.toCanvas) {
    throw new Error("Le moteur de capture graphique n'est pas chargé.");
  }
  const [width, height] = exportDimensions();
  const artboard = $("#artboard");
  if (!artboard) throw new Error("Aperçu introuvable.");
  if (document.fonts?.ready) await document.fonts.ready;

  const previewRect = artboard.getBoundingClientRect();
  if (!previewRect.width || !previewRect.height) {
    throw new Error("L'aperçu n'a pas de dimensions exploitables.");
  }

  // Capturer directement à la résolution finale : capturer à 1x puis
  // agrandir une miniature rend les textes et les détails flous.
  const exportScale = Math.max(width / previewRect.width, height / previewRect.height);
  // Masquer uniquement les repères de sélection pendant la capture.
  // Les éléments graphiques restent présents dans l'export.
  artboard.classList.add("is-exporting");
  let previewCanvas;
  try {
    previewCanvas = await window.htmlToImage.toCanvas(artboard, {
      pixelRatio: exportScale,
      backgroundColor: (themes[data.theme] || themes.republic).bg,
      cacheBust: true
    });
  } finally {
    artboard.classList.remove("is-exporting");
  }

  // Conserver les dimensions exactes du format demandé. Le rendu est déjà
  // capturé en haute définition ; ce redimensionnement ne sert qu'à corriger
  // un éventuel écart d'arrondi d'un pixel.
  const output = document.createElement("canvas");
  output.width = width;
  output.height = height;
  const context = output.getContext("2d");
  if (!context) throw new Error("Impossible de préparer l'image exportée.");
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(previewCanvas, 0, 0, width, height);
  return output;
}
async function exportPages(all) {
  const buttons = [$("#exportCurrent"), $("#exportAll2"), $("#exportAll")].filter(Boolean);
  buttons.forEach(button => button.disabled = true);
  const originalCurrent = current;
  try {
    const indices = all && mode === "carousel" ? pages.map((_, index) => index) : [current];
    const extension = $("#exportFormat").value === "jpeg" ? "jpeg" : "png";
    if (all && window.JSZip) {
      const zip = new JSZip();
      for (const index of indices) {
        current = index;
        render();
        await new Promise(resolve => requestAnimationFrame(() => resolve()));
        const canvas = await canvasForPage(pages[index], index);
        const data = canvas.toDataURL(extension === "jpeg" ? "image/jpeg" : "image/png", .95).split(",")[1];
        zip.file(`EDG-Studio-page-${index + 1}.${extension}`, data, { base64: true });
      }
      const blob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(blob); const anchor = document.createElement("a");
      anchor.href = url; anchor.download = "EDG-Studio-carrousel.zip"; anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    } else {
      for (const index of indices) {
        current = index;
        render();
        await new Promise(resolve => requestAnimationFrame(() => resolve()));
        const canvas = await canvasForPage(pages[index], index);
        const anchor = document.createElement("a");
        anchor.href = canvas.toDataURL(extension === "jpeg" ? "image/jpeg" : "image/png", .95);
        anchor.download = `EDG-Studio-page-${index + 1}.${extension}`; anchor.click();
        await new Promise(resolve => setTimeout(resolve, 250));
      }
    }
  } catch (error) { console.error("Export", error); alert("L'export a échoué. Vérifiez les photos importées et réessayez."); }
  finally {
    current = originalCurrent;
    render();
    buttons.forEach(button => button.disabled = false);
  }
}
$("#exportCurrent")?.addEventListener("click", () => exportPages(false));
$("#exportAll2")?.addEventListener("click", () => exportPages(true));
$("#exportAll")?.addEventListener("click", () => exportPages(true));


// Historique, projets locaux et sauvegarde portable (sans Firebase Storage).
$("#undoBtn")?.addEventListener("click",()=>{ if(!undoStack.length)return; redoStack.push(JSON.stringify({pages,current,mode,format})); restoreSnapshot(undoStack.pop()); });
$("#redoBtn")?.addEventListener("click",()=>{ if(!redoStack.length)return; undoStack.push(JSON.stringify({pages,current,mode,format})); restoreSnapshot(redoStack.pop()); });
function readProjects(){ try{return JSON.parse(localStorage.getItem(projectCacheKey())||"[]");}catch{return [];} }
function writeProjects(items){ localStorage.setItem(projectCacheKey(),JSON.stringify(items)); renderProjects(); }
function renderProjects(){ const host=$("#projectList"); if(!host)return; const items=readProjects(); host.innerHTML=items.length?"":"<p class=\"hint\">Aucun projet enregistré sur cet appareil.</p>"; items.forEach((item,index)=>{const row=document.createElement("div");row.className="project-row";const name=document.createElement("b");name.textContent=item.name;const info=document.createElement("small");info.textContent=`${item.data.pages?.length||1} page(s) · ${new Date(item.savedAt).toLocaleString("fr-FR")}`;const load=document.createElement("button");load.textContent="Ouvrir";load.className="outline";load.onclick=()=>{rememberHistory();restoreSnapshot(JSON.stringify(item.data));alert("Projet chargé.");};const del=document.createElement("button");del.textContent="Supprimer";del.className="outline";del.onclick=()=>{if(confirm("Supprimer ce projet enregistré sur cet appareil ?")){items.splice(index,1);writeProjects(items);}};row.append(name,info,load,del);host.append(row);});}
$("#saveProjectLocal")?.addEventListener("click",()=>{const name=prompt("Nom du projet à enregistrer :",`Projet ${new Date().toLocaleDateString("fr-FR")}`);if(!name?.trim())return;const items=readProjects();items.unshift({name:name.trim(),savedAt:new Date().toISOString(),data:{pages, current, mode, format, caption:$("#captionInput")?.value||"",hashtags:$("#hashtagsInput")?.value||"",instagramHandle:$("#instagramHandle")?.value||"",facebookHandle:$("#facebookHandle")?.value||""}});try{writeProjects(items);alert("Projet enregistré sur cet appareil.");}catch{alert("Espace local insuffisant. Exportez vos projets puis libérez de la place.");}});
$("#exportProjectJson")?.addEventListener("click",()=>{const data={app:"EDG Studio",version:3,exportedAt:new Date().toISOString(),pages,current,mode,format,caption:$("#captionInput")?.value||"",hashtags:$("#hashtagsInput")?.value||"",instagramHandle:$("#instagramHandle")?.value||"",facebookHandle:$("#facebookHandle")?.value||""};const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="EDG-Studio-projet.json";a.click();URL.revokeObjectURL(url);});
$("#importProjectJson")?.addEventListener("change",async event=>{const file=event.target.files?.[0];if(!file)return;try{const data=JSON.parse(await file.text());if(!Array.isArray(data.pages)||!data.pages.length)throw new Error("Fichier projet invalide");rememberHistory();pages=data.pages.map(item=>({...defaultPage(),...item}));current=Math.min(data.current||0,pages.length-1);mode=data.mode||"single";format=data.format||"social";$("#captionInput").value=data.caption||"";$("#hashtagsInput").value=data.hashtags||"";$("#instagramHandle").value=data.instagramHandle||"";$("#facebookHandle").value=data.facebookHandle||"";render();syncFormatControls();syncModeControls();scheduleSave();alert("Projet importé.");}catch(error){alert("Import impossible : "+error.message);}finally{event.target.value="";}});
$("#clearProject")?.addEventListener("click",()=>{if(!confirm("Effacer toutes les pages du projet en cours ?"))return;rememberHistory();pages=[defaultPage()];current=0;render();});
renderProjects(); updateHistoryButtons();

onAuthStateChanged(auth, async user => {
  uid = user?.uid || null;
  if (user) {
    renderProjects();
    $("#authGate")?.classList.add("hidden");
    if ($("#logoutBtn")) $("#logoutBtn").style.display = "inline-block";
    await loadCloud();
    checkReminders();
    if (reminderInterval) clearInterval(reminderInterval);
    reminderInterval = setInterval(checkReminders, 60000);
  } else {
    $("#authGate")?.classList.remove("hidden");
    if ($("#logoutBtn")) $("#logoutBtn").style.display = "none";
    if (reminderInterval) clearInterval(reminderInterval);
    setCloudStatus("Non connecté");
  }
});
render(); renderPlans(); renderCalendar();


// Module Doléances : rapport structuré par gabarit, sans génération IA.
const dolFields = ["dolDate","dolSubject","dolCategory","dolSource","dolPlace","dolNeed","dolContext","dolImpact","dolProposal","dolPriority","dolFollowup","dolNotes"];
const dolStoreKey = "edgStudioDoleances:v1";
const dolVal = id => document.getElementById(id)?.value?.trim() || "Non renseigné";
function reportText(d){return ["RAPPORT DE DOLÉANCE", "", `Date de réception : ${d.dolDate||"Non renseignée"}`, `Objet : ${d.dolSubject||"Non renseigné"}`, `Thématique : ${d.dolCategory||"Non renseignée"}`, `Origine : ${d.dolSource||"Non renseignée"}`, `Lieu concerné : ${d.dolPlace||"Non renseigné"}`, `Priorité déclarée : ${d.dolPriority||"À étudier"}`, "", "1. DEMANDE EXPRIMÉE", d.dolNeed||"Non renseigné", "", "2. CONTEXTE ET CONSTATS", d.dolContext||"Non renseigné", "", "3. PERSONNES CONCERNÉES ET CONSÉQUENCES", d.dolImpact||"Non renseigné", "", "4. PISTES ET PROPOSITIONS", d.dolProposal||"Non renseigné", "", "5. SUITE ENVISAGÉE", d.dolFollowup||"Non renseigné", "", "6. NOTES COMPLÉMENTAIRES", d.dolNotes||"Non renseigné", "", "Document de synthèse établi à partir des informations saisies. Les éléments doivent être vérifiés avant toute transmission."].join("\n");}
function readDol(){return Object.fromEntries(dolFields.map(id=>[id,$("#"+id)?.value||""]));}
function generateDol(){const d=readDol();const body=reportText(d);const esc=v=>String(v||"Non renseigné").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])).replace(/\n/g,"<br>");const sections=[["Demande exprimée",d.dolNeed],["Contexte et constats",d.dolContext],["Personnes concernées / conséquences",d.dolImpact],["Pistes et propositions",d.dolProposal],["Suite envisagée",d.dolFollowup],["Notes complémentaires",d.dolNotes]];$("#reportPreview").innerHTML=`<h3>Rapport de doléance</h3><p><b>${esc(d.dolSubject)}</b></p><p><b>Date :</b> ${esc(d.dolDate)} · <b>Thématique :</b> ${esc(d.dolCategory)} · <b>Priorité :</b> ${esc(d.dolPriority)}</p><p><b>Origine :</b> ${esc(d.dolSource)}<br><b>Lieu :</b> ${esc(d.dolPlace)}</p>${sections.map(([t,v],i)=>`<h4>${i+1}. ${t}</h4><p>${esc(v)}</p>`).join("")}<p class="report-disclaimer">Synthèse générée automatiquement à partir des informations saisies. Vérifier les faits et les formulations avant diffusion.</p>`;window.currentDolReport=body;$("#reportState").textContent="Rapport généré";$("#downloadReport").disabled=false;$("#printReport").disabled=false;return {d,body};}
function listDol(){const host=$("#doleanceList");if(!host)return;let items=[];try{items=JSON.parse(localStorage.getItem(dolStoreKey)||"[]")}catch{}host.innerHTML=items.length?"":"<p class=\"hint\">Aucune fiche enregistrée.</p>";items.forEach((it,i)=>{const row=document.createElement("div");row.className="doleance-row";const label=document.createElement("b");label.textContent=it.data.dolSubject||"Sans objet";const date=document.createElement("small");date.textContent=`${it.data.dolDate||"Date inconnue"} · ${it.data.dolCategory||"Autre"}`;const open=document.createElement("button");open.className="outline";open.textContent="Ouvrir";open.onclick=()=>{dolFields.forEach(id=>{if($("#"+id))$("#"+id).value=it.data[id]||""});generateDol()};const del=document.createElement("button");del.className="outline";del.textContent="Supprimer";del.onclick=()=>{items.splice(i,1);localStorage.setItem(dolStoreKey,JSON.stringify(items));listDol()};row.append(label,date,open,del);host.append(row)});}
$("#generateReport")?.addEventListener("click",generateDol);
$("#saveDoleance")?.addEventListener("click",()=>{const {d}=generateDol();if(d.dolSubject===""&&d.dolNeed==="")return alert("Renseigne au moins l'objet ou la demande.");let items=[];try{items=JSON.parse(localStorage.getItem(dolStoreKey)||"[]")}catch{}items.unshift({savedAt:new Date().toISOString(),data:d});try{localStorage.setItem(dolStoreKey,JSON.stringify(items));listDol();alert("Fiche enregistrée sur cet appareil.")}catch{alert("Stockage local saturé. Exporte ou supprime des fiches.")}});
$("#resetDoleance")?.addEventListener("click",()=>{dolFields.forEach(id=>{const el=$("#"+id);if(el)el.value=""});$("#dolDate").value=new Date().toISOString().slice(0,10);$("#reportPreview").innerHTML="<h3>Rapport de doléance</h3><p>Complète les champs puis génère le rapport.</p>";$("#reportState").textContent="En attente de génération";$("#downloadReport").disabled=true;$("#printReport").disabled=true});
$("#downloadReport")?.addEventListener("click",()=>{if(!window.currentDolReport)return;const blob=new Blob([window.currentDolReport],{type:"text/plain;charset=utf-8"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="rapport-doleance.txt";a.click();URL.revokeObjectURL(a.href)});
$("#printReport")?.addEventListener("click",()=>{if(!window.currentDolReport)return;const w=window.open("","_blank");if(!w)return alert("Autorise les fenêtres contextuelles pour imprimer le rapport.");w.document.write(`<html lang="fr"><meta charset="utf-8"><title>Rapport de doléance</title><style>body{font:14px Arial;max-width:850px;margin:40px auto;line-height:1.55}h1{font-size:24px}pre{white-space:pre-wrap;font:14px Arial}</style><h1>EDG Studio · Rapport de doléance</h1><pre>${window.currentDolReport.replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]))}</pre></html>`);w.document.close();w.print()});
if($("#dolDate"))$("#dolDate").value=new Date().toISOString().slice(0,10);listDol();
