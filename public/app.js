const chat=document.querySelector("#chat");
const form=document.querySelector("#composer");
const input=document.querySelector("#message");
const sendBtn=document.querySelector("#sendBtn");
const welcome=document.querySelector("#welcome");
const historyKey="nexus-chat-v1",settingsKey="nexus-settings-v1";
let messages=[],busy=false,settings={memory:true,style:"adaptive"};

function setEngine(text){const el=document.querySelector("#engineState");if(el)el.textContent=text}
function save(){try{if(settings.memory)localStorage.setItem(historyKey,JSON.stringify(messages.slice(-40)));else localStorage.removeItem(historyKey);localStorage.setItem(settingsKey,JSON.stringify(settings))}catch(e){console.warn("NEXUS storage:",e)}}
function addMessage(role,content,persist=true){
  welcome?.remove();
  const wrap=document.createElement("div");wrap.className="message "+role;
  const avatar=document.createElement("div");avatar.className="avatar";avatar.textContent=role==="user"?"VOUS":"N";
  const bubble=document.createElement("div");bubble.className="bubble";bubble.textContent=content;
  wrap.append(avatar,bubble);chat.append(wrap);chat.scrollTop=chat.scrollHeight;
  if(persist){messages.push({role,content});save()}
  return bubble;
}
try{
 settings={...settings,...JSON.parse(localStorage.getItem(settingsKey)||"{}")};
 const memory=document.querySelector("#memoryToggle"),style=document.querySelector("#styleSelect");
 if(memory)memory.checked=settings.memory;if(style)style.value=settings.style;
 const saved=settings.memory?JSON.parse(localStorage.getItem(historyKey)||"[]"):[];
 if(Array.isArray(saved)){messages=saved.slice(-40);messages.forEach(m=>addMessage(m.role,m.content,false))}
}catch(e){console.warn("NEXUS restore:",e)}

async function checkStatus(){
 try{const r=await fetch("/api/status",{cache:"no-store"});const s=await r.json();setEngine(s.ready?"Moteur connecté · "+s.model:"Clé API à configurer")}
 catch(e){setEngine("Serveur non connecté")}
}
checkStatus();

async function send(text){
 const value=String(text||"").trim();
 if(!value||busy)return;
 busy=true;if(sendBtn)sendBtn.disabled=true;
 addMessage("user",value);input.value="";input.style.height="auto";
 const placeholder=addMessage("assistant","NEXUS réfléchit…",false);placeholder.classList.add("typing");
 try{
  const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),90000);
  let response;
  try{response=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:messages.slice(-30)}),signal:controller.signal,cache:"no-store"})}
  finally{clearTimeout(timer)}
  const data=await response.json().catch(()=>({error:"Le serveur a renvoyé une réponse illisible."}));
  if(!response.ok)throw new Error(data.error||("Erreur HTTP "+response.status));
  if(!data.reply)throw new Error("Le serveur n'a pas renvoyé de réponse.");
  placeholder.textContent=data.reply;placeholder.classList.remove("typing");
  messages.push({role:"assistant",content:data.reply});save();
 }catch(err){
  placeholder.textContent=err.name==="AbortError"?"La demande prend trop de temps. Réessaie dans un instant.":"Erreur : "+(err.message||"connexion impossible");
  placeholder.classList.remove("typing");
 }finally{busy=false;if(sendBtn)sendBtn.disabled=false;chat.scrollTop=chat.scrollHeight}
}
if(form)form.addEventListener("submit",e=>{e.preventDefault();e.stopPropagation();send(input.value)});
if(input)input.addEventListener("input",()=>{input.style.height="auto";input.style.height=Math.min(input.scrollHeight,160)+"px"});
if(input)input.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send(input.value)}});
document.querySelectorAll(".suggestion").forEach(b=>b.addEventListener("click",()=>send(b.dataset.prompt)));

function welcomeTemplate(){
 const el=document.createElement("div");el.className="welcome";
 el.innerHTML='<div class="hero-orb"><div class="hero-core">N</div></div><div class="eyebrow">VOTRE ESPACE INTELLIGENT</div><h1>Bonjour.<br><span>Je suis NEXUS.</span></h1><p>Un assistant adaptable pour explorer les idées, résoudre des problèmes et construire vos projets.</p><div class="suggestions"><button class="suggestion" data-prompt="Aide-moi à organiser un projet de A à Z."><span>✦</span><b>Organiser un projet</b><small>Transformer une idée en plan d'action</small></button><button class="suggestion" data-prompt="Apprends-moi quelque chose de fascinant aujourd'hui."><span>⌘</span><b>Apprendre</b><small>Explorer un nouveau sujet</small></button><button class="suggestion" data-prompt="Aide-moi à écrire un programme simple et explique-le."><span>⟨/⟩</span><b>Programmer</b><small>Créer et comprendre du code</small></button></div>';
 el.querySelectorAll(".suggestion").forEach(b=>b.addEventListener("click",()=>send(b.dataset.prompt)));return el;
}
function clear(){messages=[];save();chat.innerHTML="";chat.append(welcomeTemplate())}
document.querySelector("#newChat")?.addEventListener("click",()=>{clear();closeSidebar()});
document.querySelector("#clearChat")?.addEventListener("click",()=>{if(confirm("Effacer cette conversation ?"))clear()});
const backdrop=document.querySelector("#modalBackdrop");
function openModal(title,desc){document.querySelector("#modalTitle").textContent=title;document.querySelector("#modalDescription").textContent=desc;backdrop.classList.add("open")}
function closeModal(){backdrop.classList.remove("open")}
document.querySelector("#settingsNav")?.addEventListener("click",()=>{openModal("Paramètres","Personnalisez votre espace NEXUS.");closeSidebar()});
document.querySelector("#memoryNav")?.addEventListener("click",()=>{openModal("Mémoire","La mémoire est stockée localement dans ce navigateur.");closeSidebar()});
document.querySelector("#closeModal")?.addEventListener("click",closeModal);
backdrop?.addEventListener("click",e=>{if(e.target===backdrop)closeModal()});
document.querySelector("#saveSettings")?.addEventListener("click",()=>{settings.memory=document.querySelector("#memoryToggle").checked;settings.style=document.querySelector("#styleSelect").value;save();closeModal()});
const sidebar=document.querySelector("#sidebar");
function closeSidebar(){sidebar?.classList.remove("open")}
document.querySelector("#menuBtn")?.addEventListener("click",()=>sidebar?.classList.toggle("open"));
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("/sw.js?v=2").catch(()=>{}));
