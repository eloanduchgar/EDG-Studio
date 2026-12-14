const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const themes={republic:{cls:"theme-blue",accent:"#c83d49",bg:"#fff"},nature:{cls:"theme-nature",accent:"#24734f",bg:"#e8f0e9"},editorial:{cls:"theme-editorial",accent:"#c83d49",bg:"#fff"},impact:{cls:"theme-impact",accent:"#c83d49",bg:"#173b67"}};
let pages=[{kicker:"ENGAGEMENT CITOYEN",title:"Agir\nensemble.",subtitle:"Des initiatives concrètes pour demain.",footer:"EDG · ENGAGEMENT & INITIATIVES",theme:"republic",layout:"bands",bg:"solid",sticker:"✳",type:"Couverture",photo:""}],current=0,mode="single",format="social",caption="";
function page(){return pages[current]}
function render(){
 const p=page(),art=$("#artboard"),t=themes[p.theme]||themes.republic;
 art.className=`artboard ${t.cls} layout-${p.layout} bg-${p.bg}`;
 art.style.setProperty("--accent",t.accent);
 art.style.setProperty("--photo",p.photo?`url("${p.photo}")`:"none");
 art.style.setProperty("--photo-opacity",p.photo?".24":"0");
 $("#kicker").textContent="// "+p.kicker;$("#pageNo").textContent=`${current+1}/${pages.length}`;
 $("#artTitle").textContent=p.title;$("#artSubtitle").textContent=p.subtitle;$("#artFooter").textContent=p.footer;$("#artSticker").textContent=p.sticker||"";
 $("#artTitle").style.fontFamily=({"condensed":"'Barlow Condensed'","space":"'Space Grotesk'","serif":"'Playfair Display'","sans":"'DM Sans'"})[p.font||"condensed"];
 $("#pageCounter").textContent=`Page ${current+1} sur ${pages.length}`;
 $("#kickerInput").value=p.kicker;$("#titleInput").value=p.title;$("#subtitleInput").value=p.subtitle;$("#footerInput").value=p.footer;$("#fontSelect").value=p.font||"condensed";
 $$(".style-choice").forEach(b=>b.classList.toggle("chosen",b.dataset.style===p.theme));
 $$("#layouts button").forEach(b=>b.classList.toggle("active",b.dataset.layout===p.layout));
 $$("#backgrounds button").forEach(b=>b.classList.toggle("active",b.dataset.bg===p.bg));
 $$("#pageTypes button").forEach(b=>b.classList.toggle("active",b.dataset.type===p.type));
 $("#thumbs").innerHTML=pages.map((x,i)=>`<button class="thumb ${i===current?"active":""}" data-index="${i}" style="background:${themes[x.theme].bg};color:${themes[x.theme].accent}">${escapeHtml(x.title).replace(/\n/g,"<br>")}<span>${i+1} · ${escapeHtml(x.type)}</span></button>`).join("");
 $$("#thumbs .thumb").forEach(b=>b.onclick=()=>{current=+b.dataset.index;render()});
 $("#brandCheck").textContent="✓ Charte appliquée";$("#saveState").textContent="Modifications locales";
}
function escapeHtml(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function set(k,v){page()[k]=v;render()}
["kickerInput","titleInput","subtitleInput","footerInput"].forEach((id,i)=>$("#"+id).addEventListener("input",e=>{pages[current][["kicker","title","subtitle","footer"][i]]=e.target.value;renderArtOnly()}));
function renderArtOnly(){const p=page();$("#kicker").textContent="// "+p.kicker;$("#artTitle").textContent=p.title;$("#artSubtitle").textContent=p.subtitle;$("#artFooter").textContent=p.footer}
$("#fontSelect").onchange=e=>set("font",e.target.value);
$$(".tab").forEach(b=>b.onclick=()=>{$$(".tab").forEach(x=>x.classList.toggle("active",x===b));$$(".tabpane").forEach(x=>x.classList.toggle("active",x.id==="pane-"+b.dataset.tab))});
$$(".style-choice").forEach(b=>b.onclick=()=>set("theme",b.dataset.style));
$$("#layouts button").forEach(b=>b.onclick=()=>set("layout",b.dataset.layout));
$$("#backgrounds button").forEach(b=>b.onclick=()=>set("bg",b.dataset.bg));
$$("#pageTypes button").forEach(b=>b.onclick=()=>set("type",b.dataset.type));
$$("[data-sticker]").forEach(b=>b.onclick=()=>set("sticker",b.dataset.sticker));
$("#stickerText").onchange=e=>set("sticker",e.target.value);
$$(".format").forEach(b=>b.onclick=()=>{$$(".format").forEach(x=>x.classList.toggle("selected",x===b));format=b.dataset.format;});
$$(".mode").forEach(b=>b.onclick=()=>{$$(".mode").forEach(x=>x.classList.toggle("selected",x===b));mode=b.dataset.mode;});
$$("[data-template]").forEach(b=>b.onclick=()=>{const presets={explain:["ON T'EXPLIQUE","Le sujet en\nquelques pages","Fais glisser pour comprendre."],event:["RENDEZ-VOUS","Un événement\nà ne pas manquer","Date · heure · lieu"],action:["PASSER À L'ACTION","Agir ici,\nmaintenant.","Une initiative concrète près de chez vous."],quote:["À RETENIR","Une idée\nà partager.","Une citation ou un message fort."],free:["EDG STUDIO","Votre message\nici.","Personnalisez cette page librement."]};let a=presets[b.dataset.template];Object.assign(page(),{kicker:a[0],title:a[1],subtitle:a[2]});render()});
$("#addPage").onclick=()=>{pages.splice(current+1,0,{...page(),title:"Nouvelle\npage",subtitle:"Ajoutez votre contenu.",type:"Contenu",photo:""});current++;render()};
$("#duplicatePage").onclick=()=>{pages.splice(current+1,0,{...page()});current++;render()};
$("#deletePage").onclick=()=>{if(pages.length===1){alert("Un projet doit conserver au moins une page.");return}pages.splice(current,1);current=Math.max(0,current-1);render()};
$("#moveLeft").onclick=()=>move(-1);$("#moveRight").onclick=()=>move(1);
function move(d){let n=current+d;if(n<0||n>=pages.length)return;[pages[current],pages[n]]=[pages[n],pages[current]];current=n;render()}
$("#prevPage").onclick=()=>{current=(current-1+pages.length)%pages.length;render()};
$("#nextPage").onclick=()=>{current=(current+1)%pages.length;render()};
$("#photoInput").onchange=e=>{let f=e.target.files[0];if(!f)return;let r=new FileReader();r.onload=()=>set("photo",r.result);r.readAsDataURL(f)};
$("#removePhoto").onclick=()=>set("photo","");
$("#copyCaption").onclick=async()=>{try{await navigator.clipboard.writeText($("#captionInput").value);alert("Légende copiée.")}catch{alert("Copie non disponible dans ce navigateur.")}};
function drawPage(p,index){return new Promise(resolve=>{let c=document.createElement("canvas");c.width=1080;c.height=1350;let x=c.getContext("2d"),th=themes[p.theme]||themes.republic;x.fillStyle=th.bg;x.fillRect(0,0,1080,1350);if(p.photo){let im=new Image();im.onload=()=>{x.globalAlpha=.22;x.drawImage(im,0,0,1080,1350);x.globalAlpha=1;paint();};im.onerror=paint;im.src=p.photo}else paint();function paint(){x.fillStyle=th.accent;x.fillRect(80,85,250,54);x.fillStyle="#fff";x.font="bold 25px Arial";x.fillText("// "+p.kicker,100,121);x.fillStyle=th.accent;x.globalAlpha=.12;x.beginPath();x.arc(950,550,340,0,Math.PI*2);x.fill();x.globalAlpha=1;let family=({"condensed":"Impact,Arial Narrow,sans-serif","space":"Arial,sans-serif","serif":"Georgia,serif","sans":"Arial,sans-serif"})[p.font||"condensed"];x.fillStyle=(p.theme==="impact"?"#fff":"#142b40");x.font=`900 104px ${family}`;let lines=p.title.split("\n"),yy=510;lines.forEach(line=>{let words=line.split(" "),cur="",arr=[];words.forEach(w=>{let test=cur?cur+" "+w:w;if(x.measureText(test).width>900&&cur){arr.push(cur);cur=w}else cur=test});if(cur)arr.push(cur);arr.forEach(a=>{x.fillText(a,85,yy,910);yy+=112})});x.fillStyle=p.theme==="impact"?"#fff":"#263d4d";x.font="36px Arial";wrapText(x,p.subtitle,90,yy+40,850,48);x.fillStyle=th.accent;x.font="bold 27px Arial";x.fillText(p.footer,85,1280);x.fillText(`${index+1}/${pages.length}`,930,1280);resolve(c)}}})}
function wrapText(ctx,text,x,y,max,line){let words=String(text).split(/\s+/),s="";for(let w of words){let t=s?s+" "+w:w;if(ctx.measureText(t).width>max&&s){ctx.fillText(s,x,y);s=w;y+=line}else s=t}if(s)ctx.fillText(s,x,y)}
async function exportPages(all){let indices=all?pages.map((_,i)=>i):[current];for(let i of indices){let c=await drawPage(pages[i],i),a=document.createElement("a");a.href=c.toDataURL("image/png");a.download=`edg-studio-page-${i+1}.png`;a.click();await new Promise(r=>setTimeout(r,250))}}
$("#exportCurrent").onclick=()=>exportPages(false);$("#exportAll").onclick=()=>exportPages(true);$("#exportAll2").onclick=()=>exportPages(true);
render();
