(function(){"use strict";var SB_URL="https://gspbnnyqvlhqynklymiq.supabase.co",SB_KEY="sb_publishable_5P1SJu0H1JECRO-AQr9XrA__TIKjFbN";var LISTS=["transactions",
"piggybanks","piggyLogs","accounts","transfers","templates"];let sb,user,ready=false,writing=false,reading=false,paused=false,lastOk=0,timer,version=0,base="",meta={
dirty:false},retry,epoch=0;function $(id){return document.getElementById(id)}function esc2(s){return String(s).replace(/[&<>"']/g,function(c){return{"&":"&amp;",
"<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}function toast(m,t){try{showToast(m,t||"success")}catch(e){}}function counts(s){var n=function(k){return s&&
Array.isArray(s[k])?s[k].length:0};return n("transactions")+" lançamentos, "+n("piggybanks")+" cofrinhos, "+n("accounts")+" contas"}function fmtTime(ts){try{return new Date(
ts).toLocaleString("pt-BR",{dateStyle:"short",timeStyle:"short"})}catch(e){return""}}function status(kind,txt){const badge=document.getElementById("nxSync");if(badge)
badge.hidden=false;var l=$("nvLabel"),b=$("nvBtn"),i=$("nvIcon");if(l)l.textContent=txt;if(b)b.setAttribute("data-nv",kind);if(i)i.className="fa-solid "+({ok:"f\
a-cloud-arrow-up",busy:"fa-cloud-arrow-up",err:"fa-triangle-exclamation"}[kind]||"fa-cloud")}function closeOv(){var o=$("nvOv");if(o)o.remove()}function openOv(html,closable,gate){
closeOv();var o=document.createElement("div");o.id="nvOv";o.setAttribute("role","dialog");o.setAttribute("aria-modal","true");o.innerHTML='<div class="nv-card">'+
html+"</div>";if(gate)o.className="nv-gate";if(closable)o.addEventListener("mousedown",function(e){if(e.target===o)closeOv()});document.body.appendChild(o);return o}
function msg(t,bad){var m=$("nvMsg");if(m){m.textContent=t;m.style.color=bad?"#FF453A":""}}function trad(e){var m=e&&e.message||String(e),c=e&&(e.code||e.error_code)||
"";if(/invalid login/i.test(m))return"E-mail ou senha incorretos.";if(/not confirmed/i.test(m))return"Confirme seu e-mail (veja a caixa de entrada) e tente de n\
ovo.";if(/already registered/i.test(m))return"Este e-mail já tem conta. Clique em Entrar.";if(/at least 6|weak/i.test(m))return"A senha precisa ter pelo menos \
6 caracteres.";if(/rate limit|too many/i.test(m)||/rate_limit/.test(c))return"Muitas tentativas. Aguarde alguns minutos.";if(/signups? (not allowed|disabled)/i.
test(m))return"Novos cadastros estão desativados neste projeto.";if(/fetch|network/i.test(m))return"Sem conexão com a internet.";return m}function showLogin(){
openOv('<h3><img src="./assets/nexus-mark.svg" alt="">Nexus</h3><p>Entre para acessar suas finanças.</p><form id="nxLogin" autocomplete="on" method="dialog"><in\
put required name="username" enterkeyhint="next" id="nvEmail" class="nv-in" type="email" aria-label="E-mail" placeholder="E-mail" autocapitalize="none" autocomp\
lete="username"><input required name="password" enterkeyhint="go" aria-label="Senha" id="nvPass" class="nv-in" type="password" placeholder="Senha" autocomplete=\
"current-password"><label class="nx-remember"><input type="checkbox" id="nxKeep" checked>Manter conectado neste aparelho</label><div class="nv-row"><button clas\
s="nv-b p" id="nvIn">Entrar</button><button class="nv-b" type="button" id="nvForgot">Esqueci a senha</button></div></form><div class="nv-msg" role="status" id="\
nvMsg"></div><small>Em aparelhos compartilhados, desmarque esta opção.</small>',false,true);var v=function(){return{e:$("nvEmail").value.trim(),p:$("nvPass").
value}};const form=$("nxLogin"),submit=$("nvIn");form.onsubmit=async function(ev){ev.preventDefault();if(submit.disabled)return;var x=v();if(!x.e||!x.p)return msg(
"Preencha e-mail e senha.",true);keepSession=$("nxKeep").checked;submit.disabled=true;submit.textContent="Entrando…";form.setAttribute("aria-busy","true");try{
var r=await sb.auth.signInWithPassword({email:x.e,password:x.p});if(r.error)return msg(trad(r.error),true);closeOv()}catch{msg("Não foi possível entrar. Confira\
 a conexão e tente novamente.",true)}finally{submit.disabled=false;submit.textContent="Entrar";form.removeAttribute("aria-busy")}};$("nvForgot").onclick=async function(){
var x=v();if(!x.e)return msg("Digite seu e-mail primeiro.",true);var r=await sb.auth.resetPasswordForEmail(x.e,{redirectTo:(function(){try{var l=window.parent&&
window.parent!==window?window.parent.location:location;return l.origin+l.pathname}catch(e){return location.origin+location.pathname}})()});msg(r.error?trad(r.error):
"Enviei um e-mail para redefinir a senha.",!!r.error)};if(!navigator.onLine)msg("Sem internet. Reconecte para entrar.",true);if(!matchMedia("(pointer:coarse)").
matches)$("nvEmail").focus()}function showNewPassword(){openOv('<h3>Nova senha</h3><p>Digite a nova senha da sua conta.</p><input id="nvNew" class="nv-in" type=\
"password" placeholder="Nova senha (mínimo 6 caracteres)" autocomplete="new-password"><div class="nv-row"><button class="nv-b p" id="nvSave">Salvar senha</butto\
n></div><div class="nv-msg" id="nvMsg"></div>',false);$("nvSave").onclick=async function(){var p=$("nvNew").value;if(p.length<6)return msg("Mínimo de 6 caracter\
es.",true);var r=await sb.auth.updateUser({password:p});if(r.error)return msg(trad(r.error),true);closeOv();location.replace(location.pathname)}}function showAccount(){
var when=lastOk?fmtTime(lastOk):meta.at?fmtTime(meta.at):"—";openOv('<h3><i class="fa-solid fa-cloud"></i> Nuvem</h3><div class="nv-kv">Conta: <b>'+esc2(user.
email||"")+"</b><br>Nesta sessão: "+esc2(counts(appState))+"<br>Última sincronização: "+esc2(when)+"<br>"+(meta.dirty?'<span style="color:#FFD60A">Há altera\
ções ainda não enviadas.</span>':"Tudo enviado.")+'<br><span style="opacity:.7">Envio automático após alterações e ao sair do app.</span></div><div class="nv\
-row"><button class="nv-b p" id="nvSync">Sincronizar agora</button><button class="nv-b" id="nvOut">Sair da conta</button><button class="nv-b" id="nvX">Fechar</b\
utton></div><div class="nv-msg" id="nvMsg"></div>',true);$("nvX").onclick=closeOv;$("nvSync").onclick=async function(){msg("Sincronizando…");await reconcile(true);
msg(meta.dirty||$("nxSync").dataset.kind!=="ok"?"Sincronização pendente.":"Pronto.")};$("nvOut").onclick=signOut}window.__nvInfo=function(){return{logged:!!user,
email:user?user.email:"",at:lastOk||meta&&meta.at||0,dirty:!!(meta&&meta.dirty)}};window.__nvSync=async function(){await reconcile(true)};window.__nvOut=signOut;
window.nuvemMenu=function(){if(!sb)return toast("Não consegui carregar o serviço de nuvem (sem internet?).","error");if(user)showAccount();else showLogin()};function indicator(kind,txt){
status(kind,txt);const badge=$("nxSync");if(badge){badge.dataset.kind=kind;badge.textContent=txt;badge.hidden=kind==="ok"&&(!ready||txt==="Sincronizado")}}function install(row){
const next=row?row.conteudo:{transactions:[],accounts:[],piggybanks:[],piggyLogs:[]};if(!next||typeof next!=="object"||Array.isArray(next)||LISTS.some(k=>next[k]!=
null&&!Array.isArray(next[k]))||row&&!row.atualizado_em)throw Error("Dados inválidos");window.nexusReady=ready=false;volatileUI.reset();loadData(next);for(const k of LISTS)
appState[k]??=[];meta={at:row?.atualizado_em||null,dirty:false};document.documentElement.classList.remove("locked");closeOv();if(!appState.settings)appState.settings=
{theme:"light"};applySettings(true);window.__applyTheme(appState.settings);fillAccSelects();initYearFilter();initPiggyMonthFilter();updateDashboard();const current=document.
querySelector("main > .tab-content:not(.hidden)")?.id;const refresh={"tab-accounts":renderAccounts,"tab-history":renderHistoryTable,"tab-piggybanks":renderPiggybanks,
"tab-incomes":renderIncomesTable,"tab-expenses":renderExpensesTable,"tab-settings":renderSettings};refresh[current]?.();window.dispatchEvent(new CustomEvent("ne\
xus:refresh-view",{detail:current}));window.dispatchEvent(new Event("resize"));base=JSON.stringify(appState);lastOk=Date.now();window.nexusReady=ready=true;indicator(
"ok","Sincronizado");window.dispatchEvent(new Event("nexus:loaded"))}function schedule(ms){clearTimeout(timer);timer=setTimeout(push,ms)}window.queueNexusSave=function(){
if(!ready||!user)return;if(!writing&&!meta.dirty&&JSON.stringify(appState)===base)return;meta.dirty=true;version++;if(!paused){indicator("busy","Salvando…");schedule(
350)}};async function push(){if(!user||!ready||writing||reading||paused||!meta.dirty)return;if(!navigator.onLine){indicator("err","Sem rede · salvamento pendent\
e");return}clearTimeout(timer);clearTimeout(retry);writing=true;const id=epoch,rev=version;try{indicator("busy","Salvando…");const serialized=JSON.stringify(appState);
if(serialized===base){meta.dirty=false;indicator("ok","Sincronizado");return}const state=JSON.parse(serialized),table=sb.from("dados");const query=meta.at?table.
update({conteudo:state,atualizado_em:new Date().toISOString()}).eq("user_id",user.id).eq("atualizado_em",meta.at):table.insert({user_id:user.id,conteudo:state});
const r=await query.select("atualizado_em");if(id!==epoch)return;if(r.error?.code==="23505"||!r.error&&!r.data?.length){paused=true;indicator("err","Conflito · \
resolver");return conflict()}if(r.error||!r.data[0].atualizado_em)throw Error();meta.at=r.data[0].atualizado_em;base=serialized;lastOk=Date.now();meta.dirty=rev!==
version;if(meta.dirty)schedule(100);else indicator("ok","Salvo no banco")}catch{if(id===epoch){indicator("err","Não salvo · tentar novamente");clearTimeout(retry);
retry=setTimeout(push,12e3)}}finally{writing=false;if(id!==epoch&&ready&&meta.dirty&&!paused)schedule(100)}}function conflict(){openOv('<h3>Outra versão foi sal\
va</h3><p>Suas alterações ainda não foram enviadas. Exporte uma cópia antes de carregar os dados do banco se quiser preservá-las.</p><button class="nv-b" id="nx\
Copy">Exportar JSON</button><button class="nv-b p" id="nxFetch">Descartar alterações e carregar do banco</button><button class="nv-b" id="nxStay">Voltar</button\
>',false);$("nxStay").onclick=closeOv;$("nxCopy").onclick=()=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(appState)],
{type:"application/json"}));a.download="Nexus-pendente.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5e3)};$("nxFetch").onclick=()=>reconcile(true,
true)}function editing(){const drafts=document.querySelectorAll("main > .tab-content:not(.hidden) :is(#obsTxt,#rbVal,#incDesc,#expDesc,#incAmount,#expAmount)");
if([...drafts].some(field=>field.value.trim()&&field.value!==field.defaultValue))return true;return[...document.querySelectorAll("#nvOv,#txEditModal,dialog[open\
],[role=dialog],.fixed.inset-0:not(.hidden)")].some(modal=>modal.getClientRects().length&&getComputedStyle(modal).visibility!=="hidden"&&!modal.matches("#sideba\
rOverlay, #sidebar, [aria-hidden=true]"))||document.activeElement?.matches("input,textarea,select,[contenteditable=true]")}async function reconcile(manual=false,discard=false){
if(!user||reading||writing)return;if(paused&&!discard)return conflict();if(meta.dirty&&!discard)return push();if(!manual&&ready&&editing())return;const id=epoch,
rev=version;reading=true;try{const r=await sb.from("dados").select("conteudo,atualizado_em").eq("user_id",user.id).maybeSingle();if(id!==epoch||rev!==version)return;
if(r.error)throw Error();if(ready&&meta.at&&!r.data)throw Error();if(!ready||discard||meta.at!==r.data?.atualizado_em&&r.data){if(!manual&&ready&&editing())return;
install(r.data);paused=false}else{lastOk=Date.now();indicator("ok","Sincronizado")}}catch{if(id!==epoch)return;if(!ready){document.documentElement.classList.add(
"locked");openOv('<h3>Não foi possível carregar a conta</h3><p>Confira a conexão. Nenhum dado foi substituído.</p><button class="nv-b p" id="nxRetry">Tentar nov\
amente</button><button class="nv-b" id="nxExit">Sair</button>',false,true);$("nxRetry").onclick=()=>reconcile(true);$("nxExit").onclick=signOut}else indicator("\
err","Falha ao consultar · repetir")}finally{reading=false;if(id!==epoch&&user&&!ready)reconcile(true);else if(meta.dirty&&!paused&&rev!==version)schedule(100)}}
let keepSession=true,authDb,ephemeral=null;const authKey="nexus-auth-v1";function connectAuth(){if(!authDb)authDb=new Promise((resolve,reject)=>{const request=indexedDB.
open("nexus-login",1);request.onupgradeneeded=()=>request.result.createObjectStore("auth");request.onsuccess=()=>{const db=request.result;db.onversionchange=()=>{
db.close();authDb=null};db.onclose=()=>{authDb=null};resolve(db)};request.onerror=()=>{authDb=null;reject(request.error)}});return authDb}async function sessionOp(action,value){
const db=await connectAuth();return new Promise((resolve,reject)=>{const tx=db.transaction("auth",action==="get"?"readonly":"readwrite");const table=tx.objectStore(
"auth");const op=action==="put"?table.put(value,authKey):table[action](authKey);tx.oncomplete=()=>resolve(op.result??null);tx.onabort=()=>reject(tx.error)})}const sessionStore={
async getItem(key){if(key!==authKey)return null;if(!keepSession)return ephemeral;try{return await sessionOp("get")}catch{return ephemeral}},async setItem(key,value){
if(key!==authKey)return;ephemeral=value;if(!keepSession)return;try{await sessionOp("put",value)}catch{keepSession=false;toast("Não foi possível manter a sessão \
neste aparelho.","error")}},async removeItem(key){if(key!==authKey)return;ephemeral=null;try{await sessionOp("delete")}catch{}}};async function signOut(){if(meta.
dirty)await push();if(meta.dirty||writing||reading){toast("Aguarde a confirmação do banco antes de sair.","error");return}document.documentElement.classList.add(
"locked");window.nexusReady=ready=false;try{await sb.auth.signOut({scope:"local"})}finally{await sessionStore.removeItem(authKey);location.replace(location.pathname)}}
function init(){if(!window.supabase){$("waiting").prepend("Não foi possível conectar. ");return}sb=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,
storageKey:authKey,storage:sessionStore,autoRefreshToken:true,detectSessionInUrl:true},global:{fetch:(url,opts)=>fetch(url,{...opts,cache:"no-store"})}});$("nxS\
ync").onclick=()=>paused?conflict():meta.dirty?push():nuvemMenu();let recovery=false,owner;sb.auth.onAuthStateChange((ev,session)=>setTimeout(()=>{if(ev==="PASS\
WORD_RECOVERY"){recovery=true;keepSession=false;sessionOp("delete").catch(()=>{});showNewPassword();return}if(recovery)return;if(!session){if(user){epoch++;user=
null;window.nexusReady=ready=false;document.documentElement.classList.add("locked");if(meta.dirty){openOv('<h3>Sessão expirada</h3><p>Entre de novo com a mesma \
conta para salvar as alterações pendentes.</p><button class="nv-b p" id="nxAgain">Entrar</button>',false,true);$("nxAgain").onclick=showLogin;return}location.
replace(location.pathname);return}if(!$("nvEmail"))showLogin();return}if(user&&user.id===session.user.id)return;if(user){location.replace(location.pathname);return}
if(owner&&owner!==session.user.id){showLogin();msg("Use a mesma conta para continuar.",true);return}owner=session.user.id;user=session.user;epoch++;if(meta.dirty){
closeOv();document.documentElement.classList.remove("locked");ready=window.nexusReady=true;push();return}reconcile(true)},0));let resumeTimer;function resume(){
clearTimeout(resumeTimer);if(!ready||!user||paused||document.hidden||!navigator.onLine)return;resumeTimer=setTimeout(()=>{if(document.hidden||paused||!ready)return;
if(meta.dirty)push();else reconcile()},250)}addEventListener("online",()=>{if(meta.dirty)push();else if(!paused)reconcile()});addEventListener("pageshow",event=>{
if(event.persisted)resume()});addEventListener("pagehide",()=>{clearTimeout(resumeTimer);if(meta.dirty)push()});addEventListener("beforeunload",e=>{if(meta.dirty||
writing){e.preventDefault();e.returnValue=""}});document.addEventListener("visibilitychange",()=>{if(document.hidden){clearTimeout(resumeTimer);push()}else resume()});
setInterval(()=>{if(ready&&navigator.onLine&&!document.hidden&&!paused&&!meta.dirty&&Date.now()-lastOk>=3e4)reconcile()},15e3)}if(document.readyState==="loading")
document.addEventListener("DOMContentLoaded",init);else init()})();;(function(){"use strict";const IN2="bg-dark-bg border border-dark-border rounded-xl px-3 py-\
2 text-xs text-white focus:outline-none focus:border-gold-500";const B1="px-3 py-2 text-xs rounded-xl bg-dark-border hover:bg-dark-hover text-gray-200 transitio\
n";const BP="px-3 py-2 text-xs rounded-xl bg-gold-500 hover:bg-gold-600 text-black font-bold transition";const nz=v=>String(v||"").toLowerCase().normalize("NFD").
replace(/[\u0300-\u036f]/g,"");const clean=v=>String(v||"").replace(/[<>"'&\\]/g,"");function E(){const st=appState.settings=appState.settings||{};const e=st.ext=
st.ext||{};e.rules=e.rules||[];e.trash=e.trash||[];e.logo=e.logo||"";e.sub=e.sub||"";e.icons=e.icons||"color";return e}function prune(){const e=E(),lim=Date.now()-
30*864e5;e.trash=e.trash.filter(x=>x.at>lim).slice(0,200)}const _sc=window.suggestCat;window.suggestCat=function(d,t){const n=nz(d);for(const r of E().rules)if((!r.
t||r.t===t)&&n.includes(nz(r.k)))return r.c;return _sc?_sc.apply(this,arguments):""};window.ffAddRule=function(){const k=clean(document.getElementById("ruK").value).
trim(),c=clean(document.getElementById("ruC").value).trim();if(!k||!c)return showToast("Preencha o texto e a categoria.","error");E().rules.push({k,c,t:document.
getElementById("ruT").value});saveData();renderSettings();showToast("Regra criada!")};window.ffDelRule=i=>{E().rules.splice(i,1);saveData();renderSettings()};const _del=window.
deleteTransaction;window.deleteTransaction=function(id){const t=appState.transactions.find(x=>x.id===id);if(t){E().trash.unshift({tx:t,at:Date.now()});prune()}_del(
id)};const _und=window.undoDelete;window.undoDelete=function(){const u=window._undo;if(u)E().trash=E().trash.filter(x=>x.tx.id!==u.id);_und()};window.ffRestore=
function(id){const e=E(),i=e.trash.findIndex(x=>x.tx.id===id);if(i<0)return;const t=e.trash.splice(i,1)[0].tx;if(!appState.transactions.some(x=>x.id===t.id))appState.
transactions.push(t);saveData();refreshAll();renderSettings();showToast("Lançamento restaurado!")};window.ffPurge=function(id){const e=E();e.trash=id?e.trash.filter(
x=>x.tx.id!==id):[];saveData();renderSettings()};window.tagsHTML=function(x){const t=x.tags?x:appState.transactions.find(y=>y.id===x.id);if(!t||!t.tags||!t.tags.
length)return"";return'<div class="mt-1 flex flex-wrap gap-1">'+t.tags.map(g=>`<span class="tag-chip" onclick="filterTag('${esc(g)}')">#${esc(g)}</span>`).join(
"")+"</div>"};window.filterTag=function(g){window._tagF=g;switchTab("history");renderHistoryTable()};const _rh=window.renderHistoryTable;window.renderHistoryTable=
function(){const sel=document.getElementById("histTagFilter");if(sel){const all=[...new Set(appState.transactions.flatMap(t=>t.tags||[]))].sort(),cur=window._tagF||
sel.value;sel.innerHTML='<option value="all">Etiquetas</option>'+all.map(g=>`<option value="${esc(g)}">#${esc(g)}</option>`).join("");sel.value=all.includes(cur)?
cur:"all";window._tagF=null}_rh();const v=sel&&sel.value;if(v&&v!=="all")document.querySelectorAll("#historyTableBody tr").forEach(tr=>{const m=tr.innerHTML.match(
/editTransaction\('([^']+)'\)/),t=m&&appState.transactions.find(x=>x.id===m[1]);if(!t||!(t.tags||[]).includes(v))tr.remove()})};window.ffDelTag=function(g){appState.
transactions.forEach(t=>{if(t.tags)t.tags=t.tags.filter(x=>x!==g)});saveData();refreshAll();renderSettings()};function initTags(){[["incDesc","incTags"],["expDe\
sc","expTags"]].forEach(([a,b])=>{const d=document.getElementById(a);if(!d||document.getElementById(b))return;d.parentElement.insertAdjacentHTML("afterend",`<di\
v><label for="${b}" class="block text-xs text-gray-400 mb-1">Etiquetas <span class="text-gray-600">(opcional, separe por vírgula)</span></label><input id="${b}\
" maxlength="60" placeholder="Ex: viagem, canal" class="${d.className}"></div>`)});const cf=document.getElementById("histCatFilter");if(cf&&!document.getElementById(
"histTagFilter"))cf.insertAdjacentHTML("afterend",`<select id="histTagFilter" onchange="renderHistoryTable()" aria-label="Etiqueta" class="${cf.className}"><opt\
ion value="all">Etiquetas</option></select>`)}let busy=false;const BRAND_SVG='<span class="app-logo-img"></span>';function applyIdentity(){const e=E();document.
documentElement.setAttribute("data-icons",e.icons);const image=/^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(e.logo);const logos=[...document.querySelectorAll(
".bg-gradient-to-tr")].filter(el=>el.classList.contains("shadow-lg")&&el.classList.contains("items-center"));let reset=false;logos.forEach(el=>{if(el.id==="bran\
dLogo"||el.id==="brandLogoM"){el.innerHTML=image?`<img src="${e.logo}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:inherit">`:BRAND_SVG.
replace(/__ID__/g,el.id);return}if(e.logo)el.innerHTML=image?`<img src="${e.logo}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:inherit">`:
esc(e.logo);else if(el.querySelector("img")){el.textContent="";reset=true}});if(reset&&!busy){busy=true;try{_as(false)}catch(_){}busy=false}document.querySelectorAll(
"p.text-gold-500").forEach(q=>{if(!q.dataset.orig&&/Finanças Pessoais|Personal Finance|Finanzas/.test(q.textContent))q.dataset.orig=q.textContent;if(q.dataset.
orig)q.textContent=e.sub||q.dataset.orig})}const _as=window.applySettings;window.applySettings=function(i){_as(i);applyIdentity()};window.ffSet=function(k,v){E()[k]=
k==="logo"?String(v).slice(0,3e4):clean(v).slice(0,30);saveData();applyIdentity()};window.ffLogoFile=function(inp){const f=inp.files[0];if(!f)return;const r=new FileReader;
r.onload=()=>{const im=new Image;im.onload=()=>{const c=document.createElement("canvas");c.width=c.height=96;const sz=Math.min(im.width,im.height);c.getContext(
"2d").drawImage(im,(im.width-sz)/2,(im.height-sz)/2,sz,sz,0,0,96,96);ffSet("logo",c.toDataURL("image/jpeg",.82));renderSettings()};im.src=r.result};r.readAsDataURL(
f)};const VK=()=>STORAGE_KEY+"_vers";function vers(){try{return JSON.parse(volatileUI.getItem(VK()))||[]}catch(_){return[]}}function putVers(v){for(let i=0;i<5;i++){
try{volatileUI.setItem(VK(),JSON.stringify(v));return true}catch(_){v=v.slice(0,-1)}}return false}window.snapVersion=function(label,force){const v=vers(),d=JSON.
stringify(appState);if(!force&&v[0]&&v[0].d===d)return false;v.unshift({t:Date.now(),l:label||"Automática",n:appState.transactions.length,d});return putVers(v.
slice(0,10))};window.ffSnap=function(){snapVersion("Manual",true);renderSettings();showToast("Versão salva!")};window.ffDelVer=function(i){const v=vers();v.splice(
i,1);putVers(v);renderSettings()};window.ffRestoreVer=async function(i){const v=vers();if(!v[i]||!await ffAsk("Restaurar esta versão? Seu estado atual será guar\
dado antes como uma nova versão."))return;const o=JSON.parse(v[i].d);snapVersion("Antes de restaurar",true);["transactions","piggybanks","piggyLogs","accounts",
"transfers","templates"].forEach(k=>{o[k]=o[k]||[]});o.settings=o.settings||{};appState=o;saveData();refreshAll();try{applySettings(false);__applyTheme(appState.
settings)}catch(_){}renderSettings();showToast("Versão restaurada!")};const fmt=ts=>new Date(ts).toLocaleString("pt-BR",{dateStyle:"short",timeStyle:"short"});
const sub=(t,b)=>`<h4 class="text-[11px] uppercase tracking-wider font-bold text-gray-400 mt-4 mb-2">${t}</h4>${b}`;function cards(){const e=E();prune();const catOpts=[
...new Set([...CATS,"Salário","YouTube","Serviços Extras","Presentes","Reembolsos","Investimentos"])].map(c=>`<option value="${esc(c)}">`).join("");const rules=sub(
"Regras do extrato",`<p class="text-[11px] text-gray-500 mb-2">Ao importar o extrato, se a descrição contiver o texto, usa a categoria escolhida.</p>`+(e.rules.
length?e.rules.map((r,i)=>`<div class="ff-row"><span>“${esc(r.k)}” → <b>${esc(r.c)}</b> <span class="text-gray-500">(${r.t==="income"?"entrada":"gasto"})<\
/span></span><button class="text-gray-500 hover:text-rose-400" onclick="ffDelRule(${i})" aria-label="Apagar"><i class="fa-solid fa-xmark"></i></button></div>`).
join(""):'<p class="text-xs text-gray-500">Nenhuma regra ainda.</p>')+`<datalist id="ruList">${catOpts}</datalist><div class="flex flex-wrap gap-2 pt-3"><input \
id="ruK" placeholder="Contém (ex: ifood)" class="${IN2} flex-1 min-w-[7rem]"><input id="ruC" list="ruList" placeholder="Categoria" class="${IN2} flex-1 min-w-[\
7rem]"><select id="ruT" class="${IN2}"><option value="expense">Gasto</option><option value="income">Entrada</option></select><button class="${BP}" onclick="ffAd\
dRule()">Adicionar</button></div>`);const tg={};appState.transactions.forEach(t=>(t.tags||[]).forEach(g=>tg[g]=(tg[g]||0)+1));const tags=sub("Etiquetas",Object.
keys(tg).length?Object.keys(tg).sort().map(g=>`<div class="ff-row"><span class="tag-chip" onclick="filterTag('${esc(g)}')">#${esc(g)}</span><span class="text-gr\
ay-400">${tg[g]} lançamento(s) <button class="ml-2 text-gray-500 hover:text-rose-400" onclick="ffDelTag('${esc(g)}')" aria-label="Remover"><i class="fa-solid f\
a-xmark"></i></button></span></div>`).join(""):'<p class="text-xs text-gray-500">Adicione etiquetas ao criar ou editar um lançamento. Clique numa etiqueta para \
filtrar o histórico.</p>');const trash=sub("Lixeira",`<p class="text-[11px] text-gray-500 mb-2">Lançamentos apagados ficam aqui por 30 dias.</p>`+(e.trash.length?
e.trash.map(x=>`<div class="ff-row"><span class="truncate">${esc(x.tx.desc)} <span class="text-gray-500">· ${formatCurr(x.tx.amount)} · apagado ${fmt(x.at)}</\
span></span><span class="flex gap-1 shrink-0"><button class="${B1}" onclick="ffRestore('${esc(x.tx.id)}')">Restaurar</button><button class="${B1}" onclick="ffPu\
rge('${esc(x.tx.id)}')" aria-label="Excluir"><i class="fa-solid fa-xmark"></i></button></span></div>`).join("")+`<div class="pt-3"><button class="${B1}" onclick\
="ffAsk('Esvaziar a lixeira?').then(function(o){if(o)ffPurge()})">Esvaziar lixeira</button></div>`:'<p class="text-xs text-gray-500">Vazia.</p>'));return{rules,
tags,trash}}(window.ffCards=window.ffCards||{}).extra=cards;window.addEventListener("load",()=>{initTags();applyIdentity();const v=vers();if(!v[0]||Date.now()-v[0].
t>12*36e5)snapVersion("Automática")})})();;(function(){"use strict";const IN2="w-full bg-dark-bg border border-dark-border rounded-xl px-3 py-2 text-xs text-wh\
ite focus:outline-none focus:border-gold-500";const B1="px-3 py-2 text-xs rounded-xl bg-dark-border hover:bg-dark-hover text-gray-200 transition";const K=()=>STORAGE_KEY+
"_cofre";let V=null,taps=[];const load=()=>{try{return JSON.parse(volatileUI.getItem(K()))||null}catch(_){return null}};const save=()=>{try{volatileUI.setItem(K(),
JSON.stringify(V))}catch(_){showToast("Não foi possível salvar o cofre.","error")}};async function hash(p){const s="ff-cofre:"+p;if(window.crypto&&crypto.subtle){
const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("")}let h=5381;
for(const c of s)h=(h<<5)+h+c.charCodeAt(0)>>>0;return"f"+h}function ov(html){let o=document.getElementById("vaultOv");if(!o){o=document.createElement("div");o.
id="vaultOv";o.style.cssText="position:fixed;inset:0;z-index:10001;background:rgba(0,0,0,.88);display:flex;align-items:center;justify-content:center;padding:1re\
m;overflow:auto";o.addEventListener("mousedown",e=>{if(e.target===o)close()});document.body.appendChild(o)}o.innerHTML='<div class="bg-dark-card border border-d\
ark-border rounded-2xl p-6 w-full max-w-md" style="max-height:92vh;overflow:auto">'+html+"</div>"}function close(){const o=document.getElementById("vaultOv");if(o)
o.remove();V=null}const msg=t=>{const m=document.getElementById("vMsg");if(m)m.textContent=t};function gate(){V=load();const first=!V||!V.h;ov(`<h3 class="font-\
bold text-white mb-1"><i class="fa-solid fa-lock text-gold-500 mr-1"></i>${first?"Criar PIN do cofre":"Cofre"}</h3>
<p class="text-xs text-gray-400 mb-3">${first?"Escolha um PIN só seu (mínimo 4 dígitos). Não há como recuperá-lo.":"Digite o PIN para entrar."}</p>
<input id="vPin" type="password" inputmode="numeric" maxlength="12" autocomplete="off" placeholder="PIN" class="${IN2} mb-2">
${first?`<input id="vPin2" type="password" inputmode="numeric" maxlength="12" autocomplete="off" placeholder="Repita o PIN" class="${IN2}">`:""}
<div id="vMsg" class="text-xs text-rose-400 mt-2" style="min-height:1rem"></div>
<div class="flex justify-end gap-2 mt-3"><button class="${B1}" onclick="vaultClose()">Cancelar</button><button id="vOk" class="px-4 py-2 text-xs rounded-xl bg-g\
old-500 hover:bg-gold-600 text-black font-bold">${first?"Criar":"Entrar"}</button></div>`);const pin=document.getElementById("vPin");pin.focus();document.getElementById(
"vaultOv").addEventListener("keydown",e=>{if(e.key==="Enter")document.getElementById("vOk").click();if(e.key==="Escape")close()});document.getElementById("vOk").
onclick=async()=>{const p=pin.value;if(first){if(!/^\d{4,12}$/.test(p))return msg("Use de 4 a 12 dígitos.");if(p!==document.getElementById("vPin2").value)return msg(
"Os PINs não conferem.");V={h:await hash(p),goal:1e4,name:"Cofre",es:[],fail:0,until:0};save();return render()}if(Date.now()<V.until)return msg("Muitas tentati\
vas. Aguarde "+Math.ceil((V.until-Date.now())/1e3)+"s.");if(await hash(p)===V.h){V.fail=0;save();return render()}V.fail=(V.fail||0)+1;if(V.fail>=5){V.until=Date.
now()+3e4;V.fail=0}save();msg("PIN incorreto.");pin.value=""}}const num=v=>parseFloat(String(v).replace(",","."));const total=()=>V.es.reduce((a,e)=>a+(e.t==="d"?
e.a:-e.a),0);function render(){const sum=total(),pct=Math.min(100,Math.max(0,sum/V.goal*100)),left=Math.max(0,V.goal-sum);const list=[...V.es].sort((a,b)=>b.d.localeCompare(
a.d)||b.id.localeCompare(a.id)).slice(0,30).map(e=>`<div class="flex items-center justify-between py-2 border-b border-dark-border/50 text-xs"><span class="trun\
cate"><span class="${e.t==="d"?"text-emerald-400":"text-rose-400"} font-bold">${e.t==="d"?"+":"−"} ${formatCurr(e.a)}</span> <span class="text-gray-400">· ${formatDate(
e.d)}${e.n?" · "+esc(e.n):""}</span></span><button class="text-gray-500 hover:text-rose-400 shrink-0 ml-2" onclick="vaultDel('${e.id}')" aria-label="Apagar"><i\
 class="fa-solid fa-xmark"></i></button></div>`).join("")||'<p class="text-xs text-gray-500 py-2">Nenhum depósito ainda.</p>';ov(`<div class="flex items-center\
 justify-between mb-4"><h3 class="font-bold text-white"><i class="fa-solid fa-vault text-gold-500 mr-1"></i>${esc(V.name)}</h3><div class="flex gap-2"><button c\
lass="${B1}" onclick="vaultClose()"><i class="fa-solid fa-lock mr-1"></i>Bloquear</button></div></div>
<div class="text-center mb-3"><div class="text-4xl font-extrabold text-white">${formatCurr(sum)}</div><div class="text-xs text-gray-400 mt-1">meta ${formatCurr(
V.goal)} · ${sum>=V.goal?"meta alcançada!":"faltam "+formatCurr(left)}</div></div>
<div class="h-3 rounded-full bg-dark-border overflow-hidden mb-1"><div style="width:${pct}%;height:100%;background:linear-gradient(90deg,rgb(var(--g6)),rgb(var(\
--g4)));transition:width .4s"></div></div>
<div class="text-[11px] text-gray-500 text-right mb-4">${pct.toFixed(1)}%</div>
<div class="flex gap-2 mb-2"><input id="vAmt" type="number" step="0.01" min="0.01" placeholder="Valor" class="${IN2}"><input id="vNote" maxlength="30" placehold\
er="Anotação (opcional)" class="${IN2}"></div>
<div class="flex gap-2 mb-4"><button class="flex-1 px-3 py-2 text-xs rounded-xl bg-emerald-500 hover:bg-emerald-600 text-black font-bold" onclick="vaultAdd('d')\
"><i class="fa-solid fa-plus mr-1"></i>Guardar</button><button class="flex-1 px-3 py-2 text-xs rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-bold" on\
click="vaultAdd('w')"><i class="fa-solid fa-minus mr-1"></i>Retirar</button></div>
<div>${list}</div>
<div class="flex flex-wrap gap-2 pt-4"><button class="${B1}" onclick="vaultGoal()">Meta/nome</button><button class="${B1}" onclick="vaultPin()">Trocar PIN</butt\
on><button class="${B1}" onclick="vaultExport()">Exportar</button><label class="${B1} cursor-pointer">Importar<input type="file" accept=".json" class="hidden" o\
nchange="vaultImport(this)"></label></div>`)}window.vaultClose=close;window.vaultAdd=t=>{const a=num(document.getElementById("vAmt").value);if(!(a>0))return showToast(
"Informe um valor maior que zero.","error");if(t==="w"&&a>total()+.001)return showToast("Valor maior que o saldo do cofre.","error");V.es.push({id:Date.now().toString(
36)+Math.random().toString(36).slice(2,5),t,a,d:localToday(),n:document.getElementById("vNote").value.replace(/[<>"'&\\]/g,"")});save();render()};window.vaultDel=
async id=>{if(!await ffAsk("Apagar este registro do cofre?"))return;V.es=V.es.filter(e=>e.id!==id);save();render()};window.vaultGoal=async()=>{const g=num(await ffInput(
"Meta do cofre (R$):",V.goal));if(g>0)V.goal=g;const n=await ffInput("Nome do cofre:",V.name);if(n&&n.trim())V.name=n.trim().slice(0,24).replace(/[<>"'&\\]/g,"");
save();render()};window.vaultPin=async()=>{const o=await ffInput("PIN atual:");if(o===null||await hash(o)!==V.h)return showToast("PIN atual incorreto.","error");
const n=await ffInput("Novo PIN (4 a 12 dígitos):");if(!n||!/^\d{4,12}$/.test(n))return showToast("PIN inválido.","error");V.h=await hash(n);save();showToast(
"PIN alterado!")};window.vaultExport=()=>{const a=document.createElement("a");a.href="data:application/json;charset=utf-8,"+encodeURIComponent(JSON.stringify(V));
a.download="ff-extra-"+localToday()+".json";document.body.appendChild(a);a.click();a.remove()};window.vaultImport=inp=>{const f=inp.files[0];if(!f)return;const r=new FileReader;
r.onload=async()=>{try{const o=JSON.parse(r.result);if(!o.h||!Array.isArray(o.es))throw 0;if(!await ffAsk("Substituir o cofre atual por este arquivo?"))return;V=
o;save();render();showToast("Cofre importado!")}catch(_){showToast("Arquivo inválido.","error")}};r.readAsText(f)};document.addEventListener("click",e=>{const el=e.
target.closest&&e.target.closest(".bg-gradient-to-tr.shadow-lg");if(!el)return;const n=Date.now();taps=taps.filter(t=>n-t<900);taps.push(n);if(taps.length>=3){taps=
[];gate()}});document.addEventListener("keydown",e=>{if(e.ctrlKey&&e.shiftKey&&e.key.toLowerCase()==="k"){e.preventDefault();gate()}})})();;(function(){"use str\
ict";const $=id=>document.getElementById(id);const pad=n=>String(n).padStart(2,"0");const MN=["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Ago\
sto","Setembro","Outubro","Novembro","Dezembro"];const SH=["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];const rgbv=k=>getComputedStyle(
document.documentElement).getPropertyValue("--c-"+k).trim().split(/\s+/).join(",");const tc=(k,a)=>a==null?`rgb(${rgbv(k)})`:`rgba(${rgbv(k)},${a})`;const goldv=()=>getComputedStyle(
document.documentElement).getPropertyValue("--g5").trim().split(/\s+/).join(",");const gold=a=>a==null?`rgb(${goldv()})`:`rgba(${goldv()},${a})`;const loc=()=>window.
__locale?__locale():"pt-BR";const compact=v=>{try{return new Intl.NumberFormat(loc(),{notation:"compact",maximumFractionDigits:1}).format(v)}catch(_){return String(
Math.round(v))}};const money=v=>formatCurr(v);const niceMax=v=>{if(!(v>0))return 400;const s=v/4,p=Math.pow(10,Math.floor(Math.log10(s))),n=s/p,q=[1,1.5,2,2.5,3,
4,5,6,8,10].find(x=>x>=n-1e-9);return q*p*4};function setup(cv){const p=cv.parentElement;if(!p)return null;const w=p.clientWidth,h=p.clientHeight;if(w<40||h<40)
return null;const d=Math.min(window.devicePixelRatio||1,2);cv.width=Math.round(w*d);cv.height=Math.round(h*d);const ctx=cv.getContext("2d");ctx.setTransform(d,0,
0,d,0,0);ctx.clearRect(0,0,w,h);return{ctx,w,h}}function topRound(ctx,x,y,w,h,r){if(h<.5)return;r=Math.min(r,w/2,h);ctx.beginPath();ctx.moveTo(x,y+h);ctx.lineTo(
x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h);ctx.closePath();ctx.fill()}function tipEl(cv){
let t=cv.parentElement.querySelector(".ch-tip");if(!t){t=document.createElement("div");t.className="ch-tip";cv.parentElement.appendChild(t)}return t}function showTip(cv,html,x,y){
const t=tipEl(cv);t.innerHTML=html;t.style.display="block";const pw=cv.parentElement.clientWidth,ph=cv.parentElement.clientHeight,tw=t.offsetWidth,th=t.offsetHeight;
let l=x+14;if(l+tw>pw-4)l=x-tw-14;if(l<4)l=4;t.style.left=l+"px";t.style.top=Math.max(4,Math.min(y-th/2,ph-th-4))+"px"}function hideTip(cv){const t=cv.parentElement&&
cv.parentElement.querySelector(".ch-tip");if(t)t.style.display="none"}const pos=(cv,e)=>{const r=cv.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-
r.top}};function gridY(ctx,L,w,R,base,ph,ticks,fmt){ctx.textAlign="right";ctx.textBaseline="middle";ctx.font='10px "Plus Jakarta Sans",system-ui,sans-serif';ticks.
forEach((v,k)=>{const y=base-ph*k/(ticks.length-1);ctx.strokeStyle=k===0?tc("border"):tc("border",.55);ctx.lineWidth=1;ctx.setLineDash(k===0?[]:[3,4]);ctx.beginPath();
ctx.moveTo(L,Math.round(y)+.5);ctx.lineTo(w-R,Math.round(y)+.5);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle=tc("text",.45);ctx.fillText(fmt(v),L-8,y)})}function donut(cv,segs,o){
o=o||{};const g=setup(cv);if(!g)return;const{ctx,w,h}=g;const total=segs.reduce((s,x)=>s+x.value,0);const R=Math.min(w,h)/2-8,lw=Math.max(12,R*.26),r=R-lw/2-3,cx=w/
2,cy=h/2;cv._geo={cx,cy,R,ri:R-lw,ranges:[]};if(total<=0){ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.strokeStyle=tc("border");ctx.lineWidth=lw;ctx.stroke();
ctx.fillStyle=tc("text",.5);ctx.font='12px "Plus Jakarta Sans",system-ui,sans-serif';ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(o.empty||"Sem\
 dados",cx,cy);return}const hov=cv._hover==null?-1:cv._hover,gap=segs.length>1?.04:0;let cum=0;segs.forEach((s,i)=>{const sw=s.value/total*Math.PI*2,a0=-Math.PI/
2+cum+gap/2,a1=-Math.PI/2+cum+sw-gap/2;cv._geo.ranges.push([cum,cum+sw]);cum+=sw;if(a1<=a0)return;ctx.beginPath();ctx.arc(cx,cy,r+(i===hov?2:0),a0,a1);ctx.strokeStyle=
s.color;ctx.globalAlpha=hov<0||i===hov?1:.3;ctx.lineWidth=lw+(i===hov?6:0);ctx.stroke();ctx.globalAlpha=1});const sel=hov>=0?segs[hov]:null,inner=(R-lw)*2-14;const fit=(txt,size,weight)=>{
let s=size;ctx.font=`${weight} ${s}px "Plus Jakarta Sans",system-ui,sans-serif`;while(s>9&&ctx.measureText(txt).width>inner){s--;ctx.font=`${weight} ${s}px "Plu\
s Jakarta Sans",system-ui,sans-serif`}};ctx.textAlign="center";ctx.textBaseline="middle";const top=sel?sel.label:o.title||"Total";fit(top,11,500);ctx.fillStyle=
tc("text",.55);ctx.fillText(top,cx,cy-14);const val=money(sel?sel.value:total);fit(val,17,700);ctx.fillStyle=tc("text");ctx.fillText(val,cx,cy+3);const sub=sel?
Math.round(sel.value/total*100)+"% do total":o.sub||"";fit(sub,10,400);ctx.fillStyle=tc("text",.5);ctx.fillText(sub,cx,cy+20)}function wireDonut(cv){if(cv._wired)
return;cv._wired=1;const mv=e=>{const gm=cv._geo;if(!gm||!gm.ranges.length)return;const p=pos(cv,e),dx=p.x-gm.cx,dy=p.y-gm.cy,dist=Math.hypot(dx,dy);let idx=null;
if(dist>=gm.ri-6&&dist<=gm.R+6){const a=(Math.atan2(dy,dx)+Math.PI/2+Math.PI*2)%(Math.PI*2);const k=gm.ranges.findIndex(rg=>a>=rg[0]&&a<rg[1]);idx=k<0?null:k}if(idx!==
cv._hover){cv._hover=idx;cv._redraw&&cv._redraw()}};cv.addEventListener("pointermove",mv);cv.addEventListener("pointerdown",mv);cv.addEventListener("pointerleav\
e",()=>{if(cv._hover!=null){cv._hover=null;cv._redraw&&cv._redraw()}})}window.ffDonutHover=function(id,i){const cv=$(id);if(cv){cv._hover=i;cv._redraw&&cv._redraw()}};
window.renderBarChart=function(){const cv=$("barChartCanvas");if(!cv)return;const g=setup(cv);if(!g)return;const{ctx,w,h}=g;const year=Number($("filterYear").value),
selM=$("filterMonth").value;const data=Array.from({length:12},()=>({i:0,e:0}));appState.transactions.forEach(t=>{if(!t.date||t.type!=="income"&&t.type!=="expens\
e"||+t.date.slice(0,4)!==year)return;const m=+t.date.slice(5,7)-1;if(m<0||m>11)return;data[m][t.type==="income"?"i":"e"]+=Number(t.amount)||0});const months=window.
i18nMonthsShort?i18nMonthsShort():SH;const any=data.some(d=>d.i||d.e),mx=niceMax(Math.max(...data.map(d=>Math.max(d.i,d.e)),0));const ticks=[0,1,2,3,4].map(k=>mx*
k/4);ctx.font='10px "Plus Jakarta Sans",system-ui,sans-serif';const L=Math.ceil(Math.max(...ticks.map(v=>ctx.measureText(compact(v)).width)))+14,R=6,T=8,B=24;const pw=w-
L-R,ph=h-T-B,gw=pw/12,bw=Math.max(4,Math.min(20,gw*.3)),base=T+ph;const hov=cv._hover==null?-1:cv._hover;gridY(ctx,L,w,R,base,ph,ticks,compact);data.forEach((d,i)=>{
const cx=L+gw*i+gw/2,sel=selM!=="all"&&+selM===i;if(i===hov){ctx.fillStyle=tc("text",.07);ctx.fillRect(cx-gw/2+2,T,gw-4,ph)}else if(sel){ctx.fillStyle=gold(.09);
ctx.fillRect(cx-gw/2+2,T,gw-4,ph)}const hi=d.i/mx*ph,he=d.e/mx*ph;let gr=ctx.createLinearGradient(0,base-hi,0,base);gr.addColorStop(0,tc("in"));gr.addColorStop(
1,tc("in",.74));ctx.fillStyle=gr;topRound(ctx,cx-bw-1,base-hi,bw,hi,4);gr=ctx.createLinearGradient(0,base-he,0,base);gr.addColorStop(0,tc("out"));gr.addColorStop(
1,tc("out",.74));ctx.fillStyle=gr;topRound(ctx,cx+1,base-he,bw,he,4);ctx.textAlign="center";ctx.textBaseline="alphabetic";ctx.fillStyle=sel?gold():tc("text",i===
hov?.9:.5);ctx.font=(sel?"700 ":"500 ")+'10px "Plus Jakarta Sans",system-ui,sans-serif';ctx.fillText(months[i],cx,h-8)});if(!any){ctx.fillStyle=tc("text",.45);ctx.
font='12px "Plus Jakarta Sans",system-ui,sans-serif';ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText("Sem movimentações em "+year,L+pw/2,T+ph/2)}
const act=data.filter(d=>d.e>0);if(act.length>1){const avg=act.reduce((s,d)=>s+d.e,0)/act.length,ya=base-avg/mx*ph;ctx.strokeStyle=tc("out",.55);ctx.lineWidth=1;
ctx.setLineDash([5,4]);ctx.beginPath();ctx.moveTo(L,ya);ctx.lineTo(w-R,ya);ctx.stroke();ctx.setLineDash([]);{const tx="média "+compact(avg);ctx.font='600 9px "\
Plus Jakarta Sans",system-ui,sans-serif';const tw=ctx.measureText(tx).width+10,ry=Math.max(T,ya-18);ctx.fillStyle=tc("card");ctx.beginPath();ctx.roundRect?ctx.roundRect(
L+4,ry,tw,15,7):ctx.rect(L+4,ry,tw,15);ctx.fill();ctx.strokeStyle=tc("out",.5);ctx.setLineDash([]);ctx.stroke();ctx.fillStyle=tc("out");ctx.textAlign="left";ctx.
textBaseline="middle";ctx.fillText(tx,L+9,ry+8)}}cv.setAttribute("role","img");cv.setAttribute("aria-label","Fluxo de caixa de "+year+": entradas "+money(data.reduce(
(s,d)=>s+d.i,0))+", gastos "+money(data.reduce((s,d)=>s+d.e,0)));cv._geo={L,gw,data,months,year};if(!cv._wired){cv._wired=1;cv.style.cursor="pointer";const idx=e=>{
const gm=cv._geo;if(!gm)return-1;const i=Math.floor((pos(cv,e).x-gm.L)/gm.gw);return i>=0&&i<12?i:-1};const mv=e=>{const i=idx(e);if(i!==(cv._hover==null?-1:cv.
_hover)){cv._hover=i<0?null:i;window.renderBarChart()}if(i<0)return hideTip(cv);const gm=cv._geo,d=gm.data[i],net=d.i-d.e,p=pos(cv,e);showTip(cv,`<div class="t"\
>${MN[i]} ${gm.year}</div><div class="r"><span><i style="background:var(--chart-in)"></i>Entradas</span><b>${esc(money(d.i))}</b></div><div class="r"><span><i s\
tyle="background:var(--chart-out)"></i>Gastos</span><b>${esc(money(d.e))}</b></div><div class="r"><span><i style="background:${gold()}"></i>Resultado</span><b s\
tyle="color:${net>=0?"var(--chart-in)":"var(--chart-out)"}">${net<0?"- ":""}${esc(money(Math.abs(net)))}</b></div>`,p.x,p.y)};cv.addEventListener("pointermove",
mv);cv.addEventListener("pointerdown",mv);cv.addEventListener("pointerleave",()=>{cv._hover=null;hideTip(cv);window.renderBarChart()});cv.addEventListener("clic\
k",e=>{const i=idx(e);if(i<0)return;const f=$("filterMonth");f.value=f.value===String(i)?"all":String(i);try{updateDashboard()}catch(_){}})}};window.renderDonutChart=
function(filtered){const cv=$("donutChartCanvas");if(!cv)return;const tot={};(filtered||[]).forEach(t=>{if(t.type!=="expense")return;const k=t.category||"Outros";
tot[k]=(tot[k]||0)+(Number(t.amount)||0)});let rows=Object.entries(tot).sort((a,b)=>b[1]-a[1]);if(rows.length>7){const rest=rows.slice(6).reduce((s,r)=>s+r[1],0);
rows=rows.slice(0,6).concat([["Demais",rest]])}const segs=rows.map(([k,v])=>({label:k,value:v,key:k,color:k==="Demais"?"#828ea6":catColor(k,"expense")}));const total=segs.
reduce((s,x)=>s+x.value,0),lg=$("donutLegend");if(lg)lg.innerHTML=segs.map((s,i)=>{const m=s.key==="Demais"?["solid","ellipsis"]:catMeta(s.key,"expense");return`\
<div class="ff-leg" onmouseenter="ffDonutHover('donutChartCanvas',${i})" onmouseleave="ffDonutHover('donutChartCanvas',null)" onclick="ffDonutHover('donutChartC\
anvas',${i})" title="${esc(s.label)}: ${esc(money(s.value))}"><span class="ff-sw" style="color:${s.color};background:${_hexA(s.color,.18)}"><i class="fa-${m[0]}\
 fa-${m[1]}"></i></span><span class="ff-ln">${esc(s.label)}</span><b>${Math.round(s.value/total*100)}%</b></div>`}).join("");cv._hover=null;cv._redraw=()=>donut(
cv,segs,{title:"Total gasto",sub:segs.length+(segs.length===1?" categoria":" categorias"),empty:window.__t?__t("Sem gastos"):"Sem gastos"});cv._redraw();wireDonut(
cv);cv.setAttribute("role","img");cv.setAttribute("aria-label",total>0?"Gastos por categoria, total "+money(total)+". Maior: "+segs[0].label:"Sem gastos no perí\
odo")};function line(cv,pts){const g=setup(cv);if(!g)return;const{ctx,w,h}=g;const vals=pts.map(p=>p.value);let lo=Math.min(0,...vals),hi=Math.max(0,...vals);if(hi===
lo)hi=lo+100;const pv=(hi-lo)*.12;hi+=pv;if(lo<0)lo-=pv;const ticks=[0,1,2,3].map(k=>lo+(hi-lo)*k/3);ctx.font='10px "Plus Jakarta Sans",system-ui,sans-serif';const L=Math.
ceil(Math.max(...ticks.map(v=>ctx.measureText(compact(v)).width)))+14,R=16,T=10,B=24,pw=w-L-R,ph=h-T-B,base=T+ph;const X=i=>L+(pts.length===1?pw/2:pw*i/(pts.length-
1)),Y=v=>T+ph-(v-lo)/(hi-lo)*ph;gridY(ctx,L,w,R,base,ph,ticks,compact);if(lo<0){ctx.strokeStyle=tc("text",.3);ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(L,Math.
round(Y(0))+.5);ctx.lineTo(w-R,Math.round(Y(0))+.5);ctx.stroke()}const hov=cv._hover==null?-1:cv._hover;const gr=ctx.createLinearGradient(0,T,0,base);gr.addColorStop(
0,gold(.35));gr.addColorStop(1,gold(0));ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(X(i),Y(p.value)):ctx.moveTo(X(i),Y(p.value)));ctx.lineTo(X(pts.length-1),
Y(Math.max(lo,0)));ctx.lineTo(X(0),Y(Math.max(lo,0)));ctx.closePath();ctx.fillStyle=gr;ctx.fill();ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(X(i),Y(p.value)):
ctx.moveTo(X(i),Y(p.value)));ctx.strokeStyle=gold();ctx.lineWidth=2.5;ctx.lineJoin="round";ctx.stroke();if(hov>=0){ctx.strokeStyle=tc("text",.2);ctx.lineWidth=1;
ctx.beginPath();ctx.moveTo(X(hov),T);ctx.lineTo(X(hov),base);ctx.stroke()}ctx.font='500 10px "Plus Jakarta Sans",system-ui,sans-serif';const maxLabel=pts.reduce(
(size,p)=>Math.max(size,ctx.measureText(p.label).width),0);const step=Math.max(1,Math.ceil((maxLabel+10)/Math.max(1,X(1)-X(0))));pts.forEach((p,i)=>{const big=i===
pts.length-1||i===hov;ctx.beginPath();ctx.arc(X(i),Y(p.value),big?5:3.5,0,Math.PI*2);ctx.fillStyle=tc("card");ctx.fill();ctx.lineWidth=2.5;ctx.strokeStyle=gold();
ctx.stroke();ctx.textAlign="center";ctx.textBaseline="alphabetic";ctx.fillStyle=tc("text",i===hov?.9:.5);if(i%step===(pts.length-1)%step)ctx.fillText(p.label,X(
i),h-8)});cv._geo={X,pts,n:pts.length};if(!cv._wired){cv._wired=1;const mv=e=>{const gm=cv._geo;if(!gm)return;const p=pos(cv,e);let best=0,bd=1e9;gm.pts.forEach(
(_,i)=>{const d=Math.abs(gm.X(i)-p.x);if(d<bd){bd=d;best=i}});if(best!==cv._hover){cv._hover=best;cv._redraw&&cv._redraw()}const cur=gm.pts[best],prev=gm.pts[best-
1],dl=prev?cur.value-prev.value:null;showTip(cv,`<div class="t">${esc(cur.full||cur.label)}</div><div class="r"><span>Saldo nas contas</span><b>${esc(money(cur.
value))}</b></div>${dl==null?"":`<div class="r"><span>Variação</span><b style="color:${dl>=0?"var(--chart-in)":"var(--chart-out)"}">${dl<0?"- ":"+ "}${esc(money(
Math.abs(dl)))}</b></div>`}`,gm.X(best),p.y)};cv.addEventListener("pointermove",mv);cv.addEventListener("pointerdown",mv);cv.addEventListener("pointerleave",()=>{
cv._hover=null;hideTip(cv);cv._redraw&&cv._redraw()})}}function per(){const m=$("filterMonth").value,y=Number($("filterYear").value);return{m,y,label:m==="all"?
"Ano "+y:MN[+m]+" de "+y,test:d=>!!d&&+String(d).slice(0,4)===y&&(m==="all"||+String(d).slice(5,7)-1===+m)}}function balAt(a,endISO){let b=accBalance(a);appState.
transactions.forEach(t=>{if(t.account===a.id&&t.date>endISO)b-=t.type==="income"?t.amount:-t.amount});(appState.transfers||[]).forEach(f=>{if(f.date>endISO){if(f.
to===a.id)b-=f.amount;if(f.from===a.id)b+=f.amount}});return b}function evoPts(){const A=appState.accounts||[],now=new Date,pts=[];for(let k=5;k>=0;k--){const d=new Date(
now.getFullYear(),now.getMonth()-k,1),end=`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(new Date(d.getFullYear(),d.getMonth()+1,0).getDate())}`;pts.push({label:SH[d.
getMonth()]+(d.getFullYear()!==now.getFullYear()?"/"+String(d.getFullYear()).slice(2):""),full:MN[d.getMonth()]+" de "+d.getFullYear(),value:A.reduce((s,a)=>s+(k===
0?accBalance(a):balAt(a,end)),0)})}return pts}const tile=(ic,label,val,sub,cls)=>`<div class="ac-tile ${cls||""}"><div class="ac-lbl"><span>${label}</span><span\
 class="ac-ico"><i class="fa-solid ${ic}"></i></span></div><div class="ac-big acc-val">${val}</div><div class="ac-sub">${sub}</div></div>`;const signed=v=>(v<0?
"- ":"")+money(Math.abs(v));window.accSelect=function(id){window._accSel=id;renderAccounts()};window.acPick=function(n){$("acName").value=n;const c=BANKS[n];if(c)
$("acColor").value=c;$("acInit").focus()};window.editAccountMeta=function(i){const a=appState.accounts[i];if(!a)return;closeTxEdit();const m=document.createElement(
"div");m.id="txEditModal";m.setAttribute("role","dialog");m.setAttribute("aria-modal","true");m.className="fixed inset-0 bg-black/80 z-50 flex items-center just\
ify-center p-4 backdrop-blur-sm";m.innerHTML=`<form class="bg-dark-card border border-dark-border rounded-2xl p-6 w-full max-w-sm space-y-3"><div class="flex it\
ems-center gap-3">${logoHTML(a)}<h3 class="font-bold text-white">Editar conta</h3></div><input id="eaName" required maxlength="30" class="${IN}" value="${esc(a.
name)}" placeholder="Nome da conta"><div class="flex items-center gap-3 text-xs text-gray-400"><span>Cor</span><input id="eaColor" type="color" value="${esc(a.color)}\
" aria-label="Cor" class="w-12 h-9 p-0.5 bg-dark-bg border border-dark-border rounded-lg cursor-pointer"></div><div class="flex justify-end gap-2"><button type=\
"button" onclick="closeTxEdit()" class="px-4 py-2 text-xs rounded-xl bg-dark-border text-gray-300">Cancelar</button><button class="${BTN}">Salvar</button></div>\
</form>`;m.querySelector("form").onsubmit=ev=>{ev.preventDefault();const n=$("eaName").value.trim();if(!n)return;a.name=n;a.color=$("eaColor").value;saveData();
closeTxEdit();fillAccSelects();renderAccounts();refreshAll();showToast("Conta atualizada!")};document.body.appendChild(m);$("eaName").focus()};window.renderAccounts=
function(){const el=$("accBody");if(!el)return;const A=appState.accounts||[],T=appState.transactions||[],F=appState.transfers||[],P=per();const bal=A.map(a=>accBalance(
a)),total=bal.reduce((s,v)=>s+v,0);const piggy=(appState.piggybanks||[]).reduce((s,p)=>s+(Number(p.amount)||0),0);const st=A.map(a=>{let i=0,e=0,n=0,last="";T.forEach(
t=>{if(t.account!==a.id)return;if(!last||t.date>last)last=t.date;if(P.test(t.date)){n++;if(t.type==="income")i+=t.amount;else e+=t.amount}});return{i,e,n,last}});
const pi=st.reduce((s,x)=>s+x.i,0),pe=st.reduce((s,x)=>s+x.e,0);const posSum=bal.reduce((s,v)=>s+Math.max(0,v),0),neg=bal.filter(v=>v<0).length;const nm=id=>String(
id).startsWith("pg:")?"Cofrinho: "+((appState.piggybanks.find(p=>"pg:"+p.id===id)||{}).name||"removido"):(A.find(a=>a.id===id)||{name:"Conta removida"}).name;let sel=A.
findIndex(a=>a.id===window._accSel);if(sel<0&&A.length){sel=0;window._accSel=A[0].id}const orphan=T.filter(t=>!t.account).length;const opts=A.map(a=>`<option va\
lue="${esc(a.id)}">${esc(a.name)}</option>`).join("");const rs=pi-pe;const hero=`<div class="ac-hero"><div class="ac-hero-top"><div><div class="ac-hero-l">Patri\
mônio total</div><div class="ac-hero-v acc-val">${money(total+piggy)}</div><div class="ac-hero-s">${A.length} ${A.length===1?"conta":"contas"}${neg?" · "+neg+
(neg>1?" negativas":" negativa"):""} · ${esc(P.label)}</div></div><div class="ac-hero-act"><button type="button" onclick="acGo()"><i class="fa-solid fa-plus"><\
/i>Nova conta</button><button type="button" onclick="acGo(true)"><i class="fa-solid fa-right-left"></i>Transferir</button></div></div><div class="ac-hero-chips"\
><span class="${rs>=0?"up":"dn"}"><i class="fa-solid fa-arrow-trend-${rs>=0?"up":"down"}"></i>Resultado do período <b class="acc-val">${signed(rs)}</b></span><\
/div></div>`;const tiles=`<div class="ac-tiles">
${tile("fa-building-columns","Total nas contas",money(total),A.length+(A.length===1?" conta":" contas")+(neg?` · <span class="ac-neg">${neg} negativa${neg>1?"s":
""}</span>`:""))}
${tile("fa-piggy-bank","Em cofrinhos",money(piggy),"Guardado / reservado")}
${tile("fa-arrow-down","Entradas",`<span class="ac-pos">+${money(pi)}</span>`,esc(P.label))}
${tile("fa-arrow-up","Gastos",`<span class="ac-neg">−${money(pe)}</span>`,esc(P.label))}
</div>`;const dsegs=A.map((a,i)=>({label:a.name,value:Math.max(0,bal[i]),color:a.color})).filter(s=>s.value>0);if(piggy>0)dsegs.push({label:"Cofrinhos",value:piggy,
color:"#14B8A6"});const dtotal=dsegs.reduce((s,x)=>s+x.value,0);const legend=dsegs.length?dsegs.map((s,i)=>`<div class="ac-lg" style="--w:${Math.round(s.value/dtotal*
100)}%;--c:${esc(s.color)}" onmouseenter="ffDonutHover('acDonut',${i})" onmouseleave="ffDonutHover('acDonut',null)"><span class="ac-dot" style="background:${esc(
s.color)}"></span><span class="ac-ln">${esc(s.label)}</span><span class="v acc-val">${money(s.value)}</span><b>${Math.round(s.value/dtotal*100)}%</b></div>`).join(
""):'<div class="ac-empty">Sem saldo positivo para distribuir.</div>';const charts=`<div class="ac-row2">
<div class="ac-panel"><div class="ac-head"><div><div class="ac-h">Evolução do saldo nas contas</div><div class="ac-hs">Saldo ao fim de cada mês · últimos 6 mese\
s</div></div></div><div class="ac-chart"><canvas id="acLine"></canvas></div></div>
<div class="ac-panel"><div class="ac-head"><div><div class="ac-h">Distribuição do patrimônio</div><div class="ac-hs">Onde está o seu dinheiro</div></div></div><\
div class="ac-donutwrap"><div class="ac-donut"><canvas id="acDonut"></canvas></div><div>${legend}</div></div></div>
</div>`;const cards=A.length?`<div class="ac-cards">${A.map((a,i)=>{const b=bal[i],s=st[i],share=posSum>0?Math.max(0,b)/posSum*100:0;return`<div class="ac-card ${i===
sel?"sel":""}" style="--ac:${esc(a.color)}" onclick="accSelect('${esc(a.id)}')">
<div class="ac-top"><div class="ac-who">${logoHTML(a,44)}<div style="min-width:0"><div class="ac-name"><button type="button" aria-pressed="${i===sel}" aria-labe\
l="Ver extrato de ${esc(a.name)}">${esc(a.name)}</button></div><div class="ac-meta">${s.last?"Último lançamento "+formatDate(s.last):"Sem lançamentos"}</div>\
</div></div>
<div class="ac-acts" onclick="event.stopPropagation()"><button class="ac-ib" aria-label="Editar conta" title="Editar nome e cor" onclick="editAccountMeta(${i})"\
><i class="fa-solid fa-pen"></i></button><button class="ac-ib" aria-label="Trocar logo" title="Trocar logo" onclick="pickLogo(${i})"><i class="fa-solid fa-image\
"></i></button>${a.logo?`<button class="ac-ib" aria-label="Remover logo" title="Remover logo" onclick="rmLogo(${i})"><i class="fa-solid fa-eraser"></i></button>`:
""}<button class="ac-ib" aria-label="Ajustar saldo" title="Ajustar saldo" onclick="adjustAccount(${i})"><i class="fa-solid fa-sliders"></i></button><button clas\
s="ac-ib d" aria-label="Excluir conta" title="Excluir conta" onclick="delAccount(${i})"><i class="fa-solid fa-trash"></i></button></div></div>
<div class="ac-bl">Saldo atual</div><div class="ac-bal acc-val ${b<0?"ac-neg":""}">${signed(b)}</div>
<div class="ac-share"><i style="width:${share.toFixed(1)}%"></i></div>
<div class="ac-sharel"><span>${share.toFixed(0)}% do saldo positivo</span>${b<0?'<span class="ac-warn"><i class="fa-solid fa-triangle-exclamation"></i>Saldo neg\
ativo</span>':`<span>${s.n} lanç. no período</span>`}</div>
<div class="ac-io"><div><small>Entradas</small><b class="ac-pos acc-val">+ ${money(s.i)}</b></div><div><small>Gastos</small><b class="ac-neg acc-val">− ${money(
s.e)}</b></div></div>
</div>`}).join("")}</div>`:`<div class="ac-panel"><div class="ac-empty">Adicione suas contas em Configurações › Contas e transferências para ver o saldo, o extr\
ato e os gráficos de cada uma.</div></div>`;let detail="";if(A.length&&sel>=0){const a=A[sel],rows=[];T.forEach(t=>{if(t.account===a.id&&P.test(t.date))rows.push(
{d:t.date,desc:t.desc,chip:categoryChipHTML(t.category,t.type),v:(t.type==="income"?1:-1)*t.amount})});F.forEach(f=>{if((f.from===a.id||f.to===a.id)&&P.test(f.date)){
const out=f.from===a.id;rows.push({d:f.date,desc:(out?"Transferência para "+nm(f.to):"Transferência de "+nm(f.from))+(f.desc?" · "+f.desc:""),chip:'<span cla\
ss="cat-chip" style="color:#0A84FF;background:rgba(10,132,255,.12);border-color:rgba(10,132,255,.3)"><i class="fa-solid fa-right-left"></i><span>Transferência</\
span></span>',v:out?-f.amount:f.amount})}});rows.sort((x,y)=>String(y.d).localeCompare(String(x.d)));const shown=rows.slice(0,40);detail=`<div class="ac-panel">\
<div class="ac-head"><div class="ac-who">${logoHTML(a,36)}<div><div class="ac-h">Extrato · ${esc(a.name)}</div><div class="ac-hs">${esc(P.label)} · ${rows.length}\
 movimentaç${rows.length===1?"ão":"ões"} (muda no filtro de período do topo)</div></div></div></div>
<div class="ac-switch">${A.map((x,k)=>`<button type="button" class="${k===sel?"on":""}" onclick="accSelect('${esc(x.id)}')"><i style="background:${esc(x.color)}\
"></i>${esc(x.name)}</button>`).join("")}</div>
<div class="ac-xsum"><div><small>Entradas</small><b class="ac-pos acc-val">+ ${money(st[sel].i)}</b></div><div><small>Gastos</small><b class="ac-neg acc-val">− ${money(
st[sel].e)}</b></div><div><small>Saldo atual</small><b class="acc-val ${bal[sel]<0?"ac-neg":""}">${signed(bal[sel])}</b></div></div>
${rows.length?`<div class="ac-tblwrap"><table class="ac-tbl"><thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th class="r">Valor</th></tr></thead><t\
body>${shown.map(r=>`<tr><td style="white-space:nowrap;color:rgb(var(--c-text)/.5)">${formatDate(r.d)}</td><td style="color:rgb(var(--c-text))">${esc(r.desc)}</\
td><td>${r.chip}</td><td class="r acc-val ${r.v>=0?"ac-pos":"ac-neg"}">${r.v>=0?"+":"−"} ${money(Math.abs(r.v))}</td></tr>`).join("")}</tbody></table></div>${rows.
length>shown.length?`<div class="ac-hs" style="margin-top:.5rem">Mostrando os ${shown.length} mais recentes. Veja o restante no Histórico Central.</div>`:""}`:
'<div class="ac-empty">Nenhuma movimentação desta conta no período selecionado.</div>'}</div>`}const orphanCard=orphan&&A.length?`<div class="ac-panel"><div \
class="ac-head" style="margin-bottom:.5rem"><div><div class="ac-h">${orphan} lançamentos sem conta</div><div class="ac-hs">Atribuir não muda o saldo que você de\
finiu em cada conta.</div></div></div><div class="ac-form"><select id="asgAcc" class="ac-in">${opts}</select><button onclick="assignAll()" class="ac-btn">Atribu\
ir todos</button></div></div>`:"";const chips=Object.keys(BANKS).map(b=>`<button type="button" class="ac-chip" onclick="acPick('${b.replace(/'/g,"\\'")}')"><i s\
tyle="background:${BANKS[b]}"></i>${esc(b)}</button>`).join("");const tfs=[...F].sort((a,b)=>String(b.date).localeCompare(String(a.date))).slice(0,8).map(f=>`<d\
iv class="ac-trf"><span class="d">${formatDate(f.date)}</span><span class="x">${esc(nm(f.from))} → ${esc(nm(f.to))}${f.desc?" · "+esc(f.desc):""}</span><b cl\
ass="acc-val">${money(f.amount)}</b><button class="ac-ib d" aria-label="Excluir transferência" onclick="delTransfer('${esc(f.id)}')"><i class="fa-solid fa-tras\
h"></i></button></div>`).join("");const PG=appState.piggybanks||[];const trOpts=sel2=>`<optgroup label="Contas">${A.map(a=>`<option value="${esc(a.id)}" ${a.id===
sel2?"selected":""}>${esc(a.name)}</option>`).join("")}</optgroup>`+(PG.length?`<optgroup label="Cofrinhos">${PG.map(p=>`<option value="pg:${esc(p.id)}" ${"pg:"+
p.id===sel2?"selected":""}>${esc(p.name)} (${esc(money(p.amount))})</option>`).join("")}</optgroup>`:"");const forms=`<div class="ac-forms" id="acForms">
<div class="ac-panel"><div class="ac-head" style="margin-bottom:.6rem"><div><div class="ac-h">Adicionar banco ou carteira</div><div class="ac-hs">Escolha um ata\
lho ou digite o nome</div></div></div>
<div class="ac-form"><input id="acName" list="bankList" placeholder="Nome (ex: Nubank)" class="ac-in" oninput="const c=BANKS[this.value]; if(c) document.getElem\
entById('acColor').value=c"><input id="acColor" type="color" value="#0A84FF" aria-label="Cor" class="ac-color"><input id="acInit" type="text" inputmode="decimal\
" placeholder="Saldo atual (R$)" class="ac-in"><button onclick="addAccount()" class="ac-btn">Adicionar</button><datalist id="bankList">${Object.keys(BANKS).map(
b=>`<option value="${esc(b)}">`).join("")}</datalist></div>
<div class="ac-chips">${chips}</div></div>
<div class="ac-panel"><div class="ac-head" style="margin-bottom:.6rem"><div><div class="ac-h">Transferir entre contas e cofrinhos</div><div class="ac-hs">Move o\
 saldo sem contar como gasto ou entrada</div></div></div>
${A.length<1||A.length+PG.length<2?'<div class="ac-empty">Cadastre ao menos uma conta e mais uma conta ou cofrinho.</div>':`<div class="ac-form"><select id="tfF\
rom" class="ac-in">${trOpts(A[0].id)}</select><select id="tfTo" class="ac-in">${trOpts(A.length>1?A[1].id:"pg:"+PG[0].id)}</select><input id="tfAmt" type="numbe\
r" min="0.01" step="0.01" placeholder="Valor" class="ac-in"><input id="tfDate" type="date" value="${localToday()}" class="ac-in"><input id="tfDesc" placeholder=\
"Descrição (opcional)" class="ac-in"><button onclick="addTransfer()" class="ac-btn">Transferir</button></div>${tfs?`<div style="margin-top:.7rem">${tfs}</div>`:
""}`}</div>
</div>`;const sec=(t,d)=>`<div class="ac-sec"><h3>${t}</h3><span>${d}</span></div>`;el.innerHTML='<div class="fx-stack">'+hero+tiles+"</div>"+(A.length?charts:"")+
(A.length?sec("Contas",A.length+(A.length===1?" conta":" contas")+" · toque para ver o extrato"):"")+cards+detail+orphanCard+forms;el.querySelectorAll(".ac-nam\
e button").forEach((button,index)=>{button.onclick=event=>{event.stopPropagation();window.accSelect(A[index].id);const target=el.querySelector(".ac-switch .on");
target?.focus({preventScroll:true});target?.scrollIntoView({block:"center",inline:"nearest"})}});const pts=evoPts();const lc=$("acLine");if(lc){lc._hover=null;lc.
_redraw=()=>line(lc,pts);lc._redraw()}const dc=$("acDonut");if(dc){dc._hover=null;dc._redraw=()=>donut(dc,dsegs,{title:"Patrimônio",sub:"contas + cofrinhos",empty:"\
Sem saldo"});dc._redraw();wireDonut(dc)}};window.acGo=function(transfer=false){if($("tab-accounts").classList.contains("hidden"))switchTab("accounts");const field=transfer&&
$("tfFrom")||$("acName");if(!field)return;field.focus({preventScroll:true});field.closest(".ac-panel").scrollIntoView({block:"center",behavior:"instant"});if(transfer&&
!$("tfFrom"))showToast("Cadastre dois destinos antes de transferir.","error")};window.addTransfer=function(){const g=i=>$(i).value,amount=r2(parseFloat(g("tfAmt"))),
from=g("tfFrom"),to=g("tfTo"),date=g("tfDate")||localToday(),desc=g("tfDesc").trim();if(!(amount>0)||!from||!to||from===to)return showToast("Escolha dois destin\
os diferentes e um valor.","error");const pf=from.startsWith("pg:"),pt=to.startsWith("pg:");if(pf&&pt)return showToast("Para mover entre cofrinhos, use a aba Co\
frinhos.","error");const rec={id:uid(),from,to,amount,date,desc};if(pf||pt){const pid=pf?from:to,p=appState.piggybanks.find(x=>"pg:"+x.id===pid);if(!p)return showToast(
"Cofrinho não encontrado.","error");const acc=appState.accounts.find(a=>a.id===(pf?to:from));if(pf&&(Number(p.amount)||0)<amount-.001)return showToast("Saldo i\
nsuficiente neste cofrinho!","error");const log={id:"pl_"+uid(),piggyId:p.id,type:pf?"withdraw":"deposit",amount,desc:(pf?"Transferência para ":"Transferência \
de ")+(acc?acc.name:"conta")+(desc?" · "+desc:""),date};p.amount=r2((Number(p.amount)||0)+(pf?-amount:amount));appState.piggyLogs=appState.piggyLogs||[];appState.
piggyLogs.push(log);rec.logId=log.id}appState.transfers.push(rec);saveData();refreshAll();renderAccounts();showToast("Transferência registrada!")};window.delTransfer=
function(id){const f=appState.transfers.find(x=>x.id===id);if(!f)return;const pf=String(f.from).startsWith("pg:"),pt=String(f.to).startsWith("pg:");if(pf||pt){const p=appState.
piggybanks.find(x=>"pg:"+x.id===(pf?f.from:f.to));if(p){const delta=pf?f.amount:-f.amount;if((Number(p.amount)||0)+delta<-.001)return showToast("Não dá para des\
fazer: o cofrinho ficaria negativo.","error");p.amount=r2((Number(p.amount)||0)+delta)}if(f.logId)appState.piggyLogs=(appState.piggyLogs||[]).filter(l=>l.id!==f.
logId)}appState.transfers=appState.transfers.filter(x=>x.id!==id);saveData();refreshAll();renderAccounts();showToast("Transferência desfeita.")};function injectDash(){
const tab=$("tab-dashboard");if(!tab||$("dashBottom"))return;const rt=$("dashRecentTable");if(!rt)return;let recent=rt;while(recent&&recent.parentElement!==tab)
recent=recent.parentElement;if(!recent)return;const wrap=document.createElement("div");wrap.id="dashBottom";tab.insertBefore(wrap,recent);wrap.appendChild(recent);
wrap.insertAdjacentHTML("beforeend",`<div class="da-card"><div class="da-head"><div><div class="da-t">Minhas contas</div><div class="da-s" id="daSub">Total nas \
contas</div></div><button class="da-link" onclick="switchTab('accounts')">Ver contas &rarr;</button></div><div class="da-total acc-val" id="daTotal"></div><div \
class="da-spark"><canvas id="daSpark"></canvas></div><div id="daList" class="da-list"></div></div>`)}function spark(cv,pts){const g=setup(cv);if(!g)return;const{
ctx,w,h}=g;const vals=pts.map(p=>p.value);let lo=Math.min(...vals),hi=Math.max(...vals);if(hi===lo){hi+=1;lo-=1}const X=i=>6+(w-12)*i/(pts.length-1),Y=v=>6+(h-12)*
(1-(v-lo)/(hi-lo));const gr=ctx.createLinearGradient(0,0,0,h);gr.addColorStop(0,gold(.35));gr.addColorStop(1,gold(0));ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(
X(i),Y(p.value)):ctx.moveTo(X(i),Y(p.value)));ctx.lineTo(X(pts.length-1),h);ctx.lineTo(X(0),h);ctx.closePath();ctx.fillStyle=gr;ctx.fill();ctx.beginPath();pts.forEach(
(p,i)=>i?ctx.lineTo(X(i),Y(p.value)):ctx.moveTo(X(i),Y(p.value)));ctx.strokeStyle=gold();ctx.lineWidth=2;ctx.lineJoin="round";ctx.stroke();const l=pts.length-1;
ctx.beginPath();ctx.arc(X(l),Y(pts[l].value),3.5,0,Math.PI*2);ctx.fillStyle=gold();ctx.fill()}function renderDashAccounts(){const list=$("daList");if(!list)return;
const A=appState.accounts||[],bal=A.map(a=>accBalance(a)),total=bal.reduce((s,v)=>s+v,0);if(!A.length){$("daTotal").textContent="—";$("daSub").textContent="Ne\
nhuma conta cadastrada";list.innerHTML=`<div class="da-empty">Cadastre seus bancos para ver o saldo de cada um aqui.<br><button class="da-link" style="margin-to\
p:.5rem" onclick="switchTab('accounts')">Cadastrar contas &rarr;</button></div>`;const c2=$("daSpark");if(c2)c2.getContext("2d").clearRect(0,0,c2.width,c2.height);
return}const pts=evoPts(),dl=pts[pts.length-1].value-pts[pts.length-2].value;$("daTotal").innerHTML=`<span class="${total<0?"da-neg":""}">${signed(total)}</span\
>`;$("daSub").innerHTML=`Total em ${A.length} conta${A.length>1?"s":""} · <span class="${dl>=0?"da-pos":"da-neg"}">${dl>=0?"▲":"▼"} ${esc(money(Math.abs(dl)))}\
</span> no mês`;list.innerHTML=A.map((a,i)=>`<div class="da-row" onclick="window._accSel='${esc(a.id)}';switchTab('accounts')">${logoHTML(a,26)}<span class="da\
-n">${esc(a.name)}</span><b class="acc-val ${bal[i]<0?"da-neg":""}">${signed(bal[i])}</b></div>`).join("");const c=$("daSpark");if(c)spark(c,pts)}injectDash();const _ud=window.
updateDashboard;if(typeof _ud==="function"){window.updateDashboard=function(){const r=_ud.apply(this,arguments);try{renderDashAccounts()}catch(e){console.warn("\
[Contas] Falha ao atualizar o resumo do dashboard:",e)}return r}}else{console.warn("[Contas] updateDashboard indisponível; resumo de contas não foi conectado.")}
let rz;window.addEventListener("resize",()=>{clearTimeout(rz);rz=setTimeout(()=>{const t=$("tab-accounts");if(t&&!t.classList.contains("hidden")){for(const id of[
"acLine","acDonut"])$(id)?._redraw?.()}},200)});function watch(id,fn){const c=$(id);if(!c||!c.parentElement||!window.ResizeObserver)return;let t;new ResizeObserver(
()=>{clearTimeout(t);t=setTimeout(fn,80)}).observe(c.parentElement)}window.addEventListener("load",()=>{try{window.renderBarChart();renderAccounts();renderDashAccounts()}catch(e){
console.warn(e)}watch("barChartCanvas",()=>window.renderBarChart());watch("donutChartCanvas",()=>{const c=$("donutChartCanvas");if(c&&c._redraw)c._redraw()});watch(
"daSpark",()=>renderDashAccounts())})})();;(function(){"use strict";var PARTS=[{k:"transactions",label:"Lançamentos (extrato)",hint:"entradas e gastos"},{k:"pi\
ggybanks",label:"Cofrinhos",hint:"com o histórico de cada um"},{k:"accounts",label:"Contas",hint:"bancos e carteiras"},{k:"transfers",label:"Transferências",hint:"\
entre contas e cofrinhos"},{k:"templates",label:"Modelos de um toque"},{k:"settings",label:"Configurações",hint:"tema, nome etc. (o PIN nunca entra no backup)"}];
function norm(s){return String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]/g,"")}function arr(x){return Array.isArray(
x)?x:[]}function cnt(s,k){if(k==="settings")return s&&s.settings&&typeof s.settings==="object"&&Object.keys(s.settings).length?1:0;return arr(s&&s[k]).length}function clone(o){
return JSON.parse(JSON.stringify(o))}function toast(m,t){try{showToast(m,t||"success")}catch(e){}}function E(s){try{return esc(s)}catch(e){return String(s).replace(
/[&<>"']/g,"")}}function noPeriodo(d,per){if(!per)return true;d=String(d||"").slice(0,10);return(!per.de||d>=per.de)&&(!per.ate||d<=per.ate)}function montarExport(state,sel,per){
var all=PARTS.every(function(p){return sel[p.k]});if(all&&!per)return{obj:state,parcial:false};var o={_parcial:true,_partes:PARTS.filter(function(p){return sel[p.
k]}).map(function(p){return p.k}),_exportadoEm:new Date().toISOString()};if(per)o._periodo={de:per.de||null,ate:per.ate||null};PARTS.forEach(function(p){if(!sel[p.
k])return;var v=p.k==="settings"?state.settings||{}:arr(state[p.k]);if(per&&(p.k==="transactions"||p.k==="transfers"))v=v.filter(function(x){return noPeriodo(x.
date,per)});o[p.k]=clone(v);if(p.k==="piggybanks")o.piggyLogs=clone(arr(state.piggyLogs).filter(function(l){return noPeriodo(l.date,per)}))});return{obj:o,parcial:true}}
function pad(n){return String(n).padStart(2,"0")}function iso(d){return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())}function periodoHTML(){return'\
<div class="border-t border-dark-border pt-2 space-y-2"><label class="text-white block">Período</label><select id="ffPer" class="w-full bg-dark-bg border border\
-dark-border rounded-xl px-3 py-2 text-xs text-white"><option value="tudo">Tudo (sem filtro)</option><option value="mes">Mês atual</option><option value="mesAnt\
">Mês passado</option><option value="30">Últimos 30 dias</option><option value="90">Últimos 90 dias</option><option value="ano">Este ano</option><option value="\
custom">Personalizado…</option></select><div id="ffPerCustom" class="grid grid-cols-2 gap-2" style="display:none"><label>De<input type="date" id="ffDe" class="w\
-full bg-dark-bg border border-dark-border rounded-xl px-2 py-2 text-xs text-white"></label><label>Até<input type="date" id="ffAte" class="w-full bg-dark-bg bor\
der border-dark-border rounded-xl px-2 py-2 text-xs text-white"></label></div><p id="ffPerInfo" class="text-gray-500"></p></div>'}function lerPeriodo(m){var v=m.
querySelector("#ffPer").value,h=new Date,y=h.getFullYear(),mo=h.getMonth();if(v==="tudo")return null;if(v==="mes")return{de:iso(new Date(y,mo,1)),ate:iso(new Date(
y,mo+1,0))};if(v==="mesAnt")return{de:iso(new Date(y,mo-1,1)),ate:iso(new Date(y,mo,0))};if(v==="30"||v==="90"){var d0=new Date(h);d0.setDate(d0.getDate()-(Number(
v)-1));return{de:iso(d0),ate:iso(h)}}if(v==="ano")return{de:y+"-01-01",ate:y+"-12-31"};var de=m.querySelector("#ffDe").value,ate=m.querySelector("#ffAte").value;
return{de:de||"",ate:ate||"",custom:true}}function ligarPeriodo(m,onChange){function upd(){var v=m.querySelector("#ffPer").value,per=lerPeriodo(m);m.querySelector(
"#ffPerCustom").style.display=v==="custom"?"":"none";var info=m.querySelector("#ffPerInfo");if(!per)info.textContent="Exporta todos os lançamentos.";else if(per.
de&&per.ate&&per.de>per.ate)info.textContent="A data inicial é depois da final.";else{var n=arr(appState.transactions).filter(function(t){return noPeriodo(t.date,
per)}).length;info.textContent=n+" lançamento(s) no período"+(per.de?" de "+per.de.split("-").reverse().join("/"):"")+(per.ate?" até "+per.ate.split("-").reverse().
join("/"):"")+"."}if(onChange)onChange(per)}m.addEventListener("change",function(e){if(e.target.id==="ffPer"||e.target.id==="ffDe"||e.target.id==="ffAte")upd()});
upd()}function perValido(per){return!per||(per.de||per.ate)&&!(per.de&&per.ate&&per.de>per.ate)}function perNome(per){return per?"_"+(per.de||"inicio")+"_a_"+(per.
ate||"hoje"):""}function mesclar(st,c,sel,o){var rep={add:{},skip:{},sem:0};function inc(m,k,n){m[k]=(m[k]||0)+(n??1)}["transactions","piggybanks","piggyLogs","\
accounts","transfers","templates"].forEach(function(k){st[k]=st[k]||[]});if(o.modo==="substituir"){PARTS.forEach(function(p){if(!sel[p.k])return;if(p.k==="setti\
ngs"){st.settings=Object.assign({},st.settings,c.settings);inc(rep.add,"settings");return}st[p.k]=clone(arr(c[p.k]));inc(rep.add,p.k,st[p.k].length);if(p.k==="p\
iggybanks")st.piggyLogs=clone(arr(c.piggyLogs))});return rep}const accMap=Object.create(null),pgMap=Object.create(null),novosPg=Object.create(null);if(sel.accounts)
arr(c.accounts).forEach(function(a){var m=st.accounts.filter(function(x){return x.id===a.id})[0]||st.accounts.filter(function(x){return norm(x.name)===norm(a.name)})[0];
if(m){accMap[a.id]=m.id;inc(rep.skip,"accounts")}else{st.accounts.push(clone(a));accMap[a.id]=a.id;inc(rep.add,"accounts")}});if(sel.piggybanks){arr(c.piggybanks).
forEach(function(p){var m=st.piggybanks.filter(function(x){return x.id===p.id})[0]||st.piggybanks.filter(function(x){return norm(x.name)===norm(p.name)})[0];if(m){
pgMap[p.id]=m.id;inc(rep.skip,"piggybanks")}else{st.piggybanks.push(clone(p));pgMap[p.id]=p.id;novosPg[p.id]=1;inc(rep.add,"piggybanks")}});arr(c.piggyLogs).forEach(
function(l){if(!novosPg[l.piggyId])return;if(st.piggyLogs.some(function(x){return x.id===l.id})){inc(rep.skip,"piggyLogs");return}st.piggyLogs.push(clone(l));inc(
rep.add,"piggyLogs")})}function mapAcc(id){if(!id)return"";if(accMap[id])return accMap[id];return st.accounts.some(function(a){return a.id===id})?id:""}function mapEnd(id){
id=String(id);if(id.indexOf("pg:")===0){var r=id.slice(3),x=pgMap[r]||r;return st.piggybanks.some(function(p){return p.id===x})?"pg:"+x:""}return mapAcc(id)}if(sel.
transactions){let bucketKey=function(t){return t.type+"|"+t.date};const byId=Object.create(null),byBank=Object.create(null),buckets=new Map,used=new Set;st.transactions.
forEach(function(t){const key=bucketKey(t);if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(t);byId[t.id]=t;if(t.bankId)byBank[t.bankId]=t});arr(c.
transactions).forEach(function(t){var ex=byId[t.id]||t.bankId&&byBank[t.bankId];if(ex){if(t._de&&ex.category===t._de&&t.category!==t._de){ex.category=t.category;
inc(rep.add,"recat")}inc(rep.skip,"transactions");return}const hit=buckets.get(bucketKey(t))?.find(p=>!used.has(p)&&Math.abs((Number(p.amount)||0)-t.amount)<.005&&
(o.aprox||p.desc===t.desc));if(hit){used.add(hit);if(!hit.bankId&&t.bankId){hit.bankId=t.bankId;byBank[t.bankId]=hit}inc(rep.skip,"transactions");return}var n=clone(
t);delete n._de;if(n.account){var a=mapAcc(n.account);if(a)n.account=a;else delete n.account}st.transactions.push(n);byId[n.id]=n;if(n.bankId)byBank[n.bankId]=n;
inc(rep.add,"transactions")})}if(sel.transfers)arr(c.transfers).forEach(function(f){var from=mapEnd(f.from),to=mapEnd(f.to);if(!from||!to){rep.sem++;return}var ja=st.
transfers.some(function(x){return x.id===f.id||x.date===f.date&&x.from===from&&x.to===to&&Math.abs(x.amount-f.amount)<.005});if(ja){inc(rep.skip,"transfers");return}
var n=clone(f);n.from=from;n.to=to;st.transfers.push(n);inc(rep.add,"transfers")});if(sel.templates)arr(c.templates).forEach(function(t){if(st.templates.some(function(x){
return norm(x.label)===norm(t.label)&&Math.abs(x.amount-t.amount)<.005})){inc(rep.skip,"templates");return}st.templates.push(clone(t));inc(rep.add,"templates")});
if(sel.settings){st.settings=Object.assign({},st.settings,c.settings);inc(rep.add,"settings")}return rep}function fechar(){var m=document.getElementById("ffSelM\
odal");if(m)m.remove()}function abrir(html){fechar();var m=document.createElement("div");m.id="ffSelModal";m.setAttribute("role","dialog");m.setAttribute("aria-\
modal","true");m.className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm";m.innerHTML='<div class="bg-dark-card border b\
order-dark-border rounded-2xl p-5 w-full max-w-md max-h-[90vh] overflow-y-auto text-xs text-gray-300 space-y-3">'+html+"</div>";m.addEventListener("mousedown",function(e){
if(e.target===m)fechar()});document.body.appendChild(m);return m}function checks(src,onlyPresent,defaults){return PARTS.map(function(p){var n=cnt(src,p.k),dis=onlyPresent&&
!n;var det=p.k==="settings"?"":' <span class="text-gray-500">('+n+")</span>";return'<label class="flex items-start gap-2 py-1'+(dis?" opacity-40":"")+'"><input \
type="checkbox" data-p="'+p.k+'" class="mt-0.5 w-4 h-4"'+(dis?" disabled":defaults(p.k,n)?" checked":"")+'><span><span class="text-white">'+p.label+"</span>"+det+
(p.hint?'<br><span class="text-gray-500">'+p.hint+"</span>":"")+"</span></label>"}).join("")}function lerSel(m){var s={};PARTS.forEach(function(p){var i=m.querySelector(
'input[data-p="'+p.k+'"]');s[p.k]=!!(i&&i.checked&&!i.disabled)});return s}window.exportData=function(){var m=abrir('<div class="flex justify-between items-star\
t"><div><h3 class="font-bold text-white text-base">Exportar</h3><p class="text-gray-400">Escolha o que vai no arquivo.</p></div><button id="ffX" aria-label="Fec\
har" class="text-gray-500 hover:text-white"><i class="fa-solid fa-xmark"></i></button></div><div>'+checks(appState,false,function(){return true})+"</div>"+periodoHTML()+
'<div class="flex justify-end gap-2 pt-1"><button id="ffC" class="px-4 py-2 text-xs rounded-xl bg-dark-border text-gray-300">Cancelar</button><button id="ffGo" \
class="px-4 py-2 text-xs rounded-xl bg-gold-500 text-black font-bold">Exportar</button></div>');m.querySelector("#ffX").onclick=m.querySelector("#ffC").onclick=
fechar;ligarPeriodo(m);m.querySelector("#ffGo").onclick=function(){var sel=lerSel(m);if(!PARTS.some(function(p){return sel[p.k]}))return toast("Marque pelo meno\
s uma parte.","error");var per=lerPeriodo(m);if(!perValido(per))return toast("Confira o período escolhido.","error");var r=montarExport(appState,sel,per);var nome=r.
parcial?"_"+r.obj._partes.join("-")+perNome(per):"";var url=URL.createObjectURL(new Blob([JSON.stringify(r.obj,null,2)],{type:"application/json"}));var a=document.
createElement("a");a.href=url;a.download="backup_felipe_fernandes"+nome+"_"+localToday()+".json";document.body.appendChild(a);a.click();a.remove();setTimeout(function(){
URL.revokeObjectURL(url)},4e3);if(!r.parcial){try{volatileUI.setItem(STORAGE_KEY+"_last",Date.now())}catch(e){}try{snapVersion("Ao exportar")}catch(e){}}fechar();
toast(r.parcial?"Exportado: "+PARTS.filter(function(p){return sel[p.k]}).map(function(p){return p.label.split(" (")[0].toLowerCase()}).join(", ")+".":"Backup JS\
ON completo exportado!");try{renderSettings()}catch(e){}}};window.exportCSV=function(){var m=abrir('<div class="flex justify-between items-start"><div><h3 class\
="font-bold text-white text-base">Exportar CSV</h3><p class="text-gray-400">Escolha o período dos lançamentos.</p></div><button id="ffX" aria-label="Fechar" cla\
ss="text-gray-500 hover:text-white"><i class="fa-solid fa-xmark"></i></button></div>'+periodoHTML()+'<div class="flex justify-end gap-2 pt-1"><button id="ffC" c\
lass="px-4 py-2 text-xs rounded-xl bg-dark-border text-gray-300">Cancelar</button><button id="ffGo" class="px-4 py-2 text-xs rounded-xl bg-gold-500 text-black f\
ont-bold">Exportar</button></div>');m.querySelector("#ffX").onclick=m.querySelector("#ffC").onclick=fechar;ligarPeriodo(m);m.querySelector("#ffGo").onclick=function(){
var per=lerPeriodo(m);if(!perValido(per))return toast("Confira o período escolhido.","error");var q=function(v,index){if(index!==5&&/^[\s]*[=+@-]/.test(String(
v)))v="'"+v;return'"'+String(v==null?"":v).replace(/"/g,'""')+'"'};var rows=[["Data","Tipo","Descrição","Categoria","Forma","Valor"].map(q).join(";")];arr(appState.
transactions).filter(function(t){return noPeriodo(t.date,per)}).sort(function(a2,b){return a2.date.localeCompare(b.date)}).forEach(function(t){rows.push([formatDate(
t.date),t.type==="income"?"Entrada":"Gasto",t.desc,t.category,t.method||"",String(t.amount).replace(".",",")].map(q).join(";"))});if(rows.length===1)return toast(
"Nenhum lançamento nesse período.","error");var url=URL.createObjectURL(new Blob(["\uFEFF"+rows.join("\r\n")],{type:"text/csv;charset=utf-8"}));var a=document.
createElement("a");a.href=url;a.download="lancamentos"+perNome(per)+"_"+localToday()+".csv";document.body.appendChild(a);a.click();a.remove();setTimeout(function(){
URL.revokeObjectURL(url)},4e3);fechar();toast("CSV exportado: "+(rows.length-1)+" lançamentos.")}};window.importData=function(event){var file=event.target.files&&
event.target.files[0];if(!file)return;var rd=new FileReader;rd.onload=function(e){var raw;try{raw=JSON.parse(e.target.result)}catch(err){event.target.value="";return toast(
"Erro ao ler o arquivo JSON.","error")}event.target.value="";if(!raw||typeof raw!=="object"||!PARTS.some(function(p){return raw[p.k]!==void 0}))return toast("Fo\
rmato de arquivo JSON inválido.","error");const lists=["transactions","piggybanks","piggyLogs","accounts","transfers","templates"];if(lists.some(key=>raw[key]!=
null&&!Array.isArray(raw[key]))||raw.settings!=null&&(typeof raw.settings!=="object"||Array.isArray(raw.settings))){return toast("Estrutura inválida. Confira as\
 listas do arquivo.","error")}var clean;try{clean=sanitizeState(raw)}catch{return toast("Não foi possível validar o arquivo.","error")}var src={transactions:clean.
transactions,piggybanks:clean.piggybanks,piggyLogs:clean.piggyLogs,accounts:clean.accounts,transfers:clean.transfers,templates:clean.templates,settings:raw.settings&&
typeof raw.settings==="object"?clean.settings:null};var de=Object.create(null);arr(raw.transactions).forEach(function(t){if(t&&t._de)de[t.id]=t._de});src.transactions.
forEach(function(t){var k=String(t.id);if(de[k])t._de=de[k]});var m=abrir('<div class="flex justify-between items-start"><div><h3 class="font-bold text-white te\
xt-base">Importar</h3><p class="text-gray-400">'+E(file.name)+'</p></div><button id="ffX" aria-label="Fechar" class="text-gray-500 hover:text-white"><i class="f\
a-solid fa-xmark"></i></button></div><p class="text-gray-400">Marque o que deseja trazer. O que você não marcar não é tocado.</p><div>'+checks(src,true,function(k,n){
return k!=="settings"&&n>0})+'</div><div class="space-y-1 border-t border-dark-border pt-2"><label class="flex gap-2"><input type="radio" name="ffModo" value="j\
untar" checked class="mt-0.5"><span><span class="text-white">Juntar ao que já tenho</span><br><span class="text-gray-500">Não duplica. Só entra o que ainda não \
existe.</span></span></label><label class="flex gap-2"><input type="radio" name="ffModo" value="substituir" class="mt-0.5"><span><span class="text-white">Substi\
tuir as partes marcadas</span><br><span class="text-gray-500">Apaga o que há hoje nessas partes e coloca o do arquivo.</span></span></label><label class="flex g\
ap-2 pt-1" id="ffAproxBox"><input type="checkbox" id="ffAprox" checked class="mt-0.5"><span class="text-gray-300">Tratar como repetido o lançamento com mesma da\
ta, tipo e valor<br><span class="text-gray-500">Evita duplicar o que veio de outro app, como o Plenyos.</span></span></label></div><div id="ffPrev" class="round\
ed-xl bg-dark-bg border border-dark-border p-3 text-gray-300"></div><div class="flex justify-end gap-2"><button id="ffC" class="px-4 py-2 text-xs rounded-xl bg-\
dark-border text-gray-300">Cancelar</button><button id="ffGo" class="px-4 py-2 text-xs rounded-xl bg-gold-500 text-black font-bold">Importar</button></div>');var nomes={
transactions:"lançamentos",piggybanks:"cofrinhos",piggyLogs:"registros de cofrinho",accounts:"contas",transfers:"transferências",templates:"modelos",settings:"\
configurações",recat:"categorias corrigidas"};function opts(){return{modo:m.querySelector('input[name="ffModo"]:checked').value,aprox:m.querySelector("#ffApro\
x").checked}}function lista(o){return Object.keys(o).map(function(k){return'<b class="text-white">'+o[k]+"</b> "+nomes[k]}).join(", ")||"nada"}function atualizar(){
var sel=lerSel(m),o=opts(),box=m.querySelector("#ffPrev"),go=m.querySelector("#ffGo");m.querySelector("#ffAproxBox").style.display=o.modo==="juntar"&&sel.transactions?
"":"none";if(!PARTS.some(function(p){return sel[p.k]})){box.textContent="Marque pelo menos uma parte.";go.disabled=true;return}go.disabled=false;if(o.modo==="su\
bstituir"&&lists.some(k=>sel[k==="piggyLogs"?"piggybanks":k]&&arr(raw[k]).length!==clean[k].length)){go.disabled=true;box.textContent="Há registros inválidos. C\
orrija o arquivo antes de substituir os dados.";return}var r=mesclar(clone(appState),src,sel,o);if(o.modo==="substituir")box.innerHTML='<span class="text-rose-4\
00">Vai substituir:</span> '+lista(r.add)+". Uma cópia do estado atual é guardada antes.";else box.innerHTML="Vão entrar: "+lista(r.add)+'.<br><span class="t\
ext-gray-500">Já existiam e serão ignorados: '+lista(r.skip)+(r.sem?"; "+r.sem+" transferências sem conta ou cofrinho correspondente":"")+".</span>"}m.addEventListener(
"change",function(ev){if(ev.target.getAttribute&&ev.target.getAttribute("data-p")==="transfers"&&ev.target.checked){["accounts","piggybanks"].forEach(function(k){
var i=m.querySelector('input[data-p="'+k+'"]');if(i&&!i.disabled)i.checked=true})}atualizar()});m.querySelector("#ffX").onclick=m.querySelector("#ffC").onclick=
fechar;m.querySelector("#ffGo").onclick=async function(){var sel=lerSel(m),o=opts();if(o.modo==="substituir"&&!await ffAsk("Substituir "+PARTS.filter(function(p){
return sel[p.k]}).map(function(p){return p.label.split(" (")[0].toLowerCase()}).join(", ")+" pelo que está no arquivo? O que há hoje nessas partes será apagado \
(uma cópia fica guardada)."))return;try{volatileUI.setItem(STORAGE_KEY+"_prev",JSON.stringify(appState))}catch(e2){}try{snapVersion("Antes de importar",true)}catch(e2){}
const staged=clone(appState);var r=mesclar(staged,src,sel,o);Object.assign(appState,staged);saveData();try{fillAccSelects()}catch(e2){}try{refreshAll()}catch(e2){}
try{renderAccounts()}catch(e2){}try{applySettings();if(window.renderSettingsIfOpen)renderSettingsIfOpen()}catch(e2){}fechar();toast(o.modo==="substituir"?"Impor\
tado: "+Object.keys(r.add).map(function(k){return nomes[k]}).join(", ")+".":(r.add.transactions||0)+" lançamentos e "+(r.add.piggybanks||0)+" cofrinhos novos i\
mportados.")};atualizar()};rd.onerror=()=>{event.target.value="";toast("Não foi possível ler o arquivo.","error")};rd.readAsText(file)};window.__ffSel={mesclar,
montarExport,PARTS}})();;(function(){"use strict";var GK=STORAGE_KEY+"_guard",pend=false,last=0;function cn(s){return{t:(s.transactions||[]).length,p:(s.piggybanks||
[]).length,a:(s.accounts||[]).length}}function rg(){try{return JSON.parse(volatileUI.getItem(GK))}catch(e){return null}}function wg(){try{volatileUI.setItem(GK,
JSON.stringify(appState));last=Date.now()}catch(e){}}function fechaAviso(){var b=document.getElementById("ffGuard");if(b)b.remove();pend=false}function aviso(c,g,gs){
pend=true;var perd=[];if(g.p>c.p)perd.push(g.p-c.p+" cofrinho(s)");if(g.t>c.t)perd.push(g.t-c.t+" lançamento(s)");if(g.a>c.a)perd.push(g.a-c.a+" conta(s)");var b=document.
createElement("div");b.id="ffGuard";b.setAttribute("role","alert");b.innerHTML='<b style="color:#FFD60A">Atenção:</b> parece que dados sumiram ('+perd.join(",\
 ")+'). Quer trazer de volta do último estado seguro? Nada que existe hoje será apagado.<div class="g-a"><button id="ffGkeep" style="background:#1d2946;color:#e\
4eaf2">Foi de propósito</button><button id="ffGrest" style="background:#FFD60A;color:#090d17">Restaurar</button></div>';document.body.appendChild(b);document.getElementById(
"ffGkeep").onclick=function(){fechaAviso();wg()};document.getElementById("ffGrest").onclick=function(){try{volatileUI.setItem(STORAGE_KEY+"_prev",JSON.stringify(
appState))}catch(e){}fechaAviso();try{if(window.__ffSel)window.__ffSel.mesclar(appState,gs,{transactions:true,piggybanks:true,accounts:true,transfers:true,templates:true},
{modo:"juntar",aprox:false});saveData();try{fillAccSelects()}catch(e){}try{refreshAll()}catch(e){}try{renderAccounts()}catch(e){}showToast("Dados restaurados do\
 último estado seguro.")}catch(e){showToast("Não foi possível restaurar.","error")}}}function checa(){if(typeof appState!=="object"||!appState||pend)return;var c=cn(
appState),gs=rg(),g=gs&&cn(gs);if(g&&(g.p>0&&c.p===0||g.a>0&&c.a===0||g.t>=10&&c.t<g.t*.7)){aviso(c,g,gs);return}if(!gs||Date.now()-last>3e4)wg()}afterEdit(checa,
500);window.addEventListener("load",function(){setTimeout(function(){try{checa()}catch(e){}},3e3)});document.addEventListener("keydown",function(e){if(e.key!=="\
Escape")return;["ffSelModal","impResumo"].forEach(function(id){var m=document.getElementById(id);if(m)m.remove()})})})();;(function(){"use strict";var LOGK=STORAGE_KEY+
"_log",B1="px-3 py-2 text-xs rounded-xl bg-dark-border hover:bg-gray-800 text-gray-300 transition",BP="px-3 py-2 text-xs rounded-xl bg-gold-500 text-black font-\
bold",BD="px-3 py-2 text-xs rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 transition";function A(k){return Array.isArray(
appState[k])?appState[k]:[]}function fm(v){try{return formatCurr(v)}catch(e){return"R$ "+Number(v).toFixed(2)}}function dt(s){return String(s||"").split("-").reverse().
join("/")}function hora(t){try{return new Date(t).toLocaleString("pt-BR",{dateStyle:"short",timeStyle:"short"})}catch(e){return""}}function backup(){try{volatileUI.
setItem(STORAGE_KEY+"_prev",JSON.stringify(appState))}catch(e){}try{snapVersion("Antes de ajustar dados",true)}catch(e){}}function atualizar(){saveData();try{fillAccSelects()}catch(e){}
try{refreshAll()}catch(e){}try{renderAccounts()}catch(e){}try{renderSettings()}catch(e){}}function modal(html){var o=document.getElementById("ffDadosModal");if(o)
o.remove();o=document.createElement("div");o.id="ffDadosModal";o.setAttribute("role","dialog");o.setAttribute("aria-modal","true");o.className="fixed inset-0 bg\
-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm";o.innerHTML='<div class="bg-dark-card border border-dark-border rounded-2xl p-5 w-full max\
-w-lg max-h-[90vh] overflow-y-auto text-xs text-gray-300 space-y-3">'+html+"</div>";o.addEventListener("mousedown",function(e){if(e.target===o)o.remove()});document.
body.appendChild(o);return o}function fecha(){var o=document.getElementById("ffDadosModal");if(o)o.remove()}document.addEventListener("keydown",function(e){if(e.
key==="Escape")fecha()});function head(t,s){return'<div class="flex justify-between items-start"><div><h3 class="font-bold text-white text-base">'+t+"</h3>"+(s?
'<p class="text-gray-400">'+s+"</p>":"")+'</div><button data-x aria-label="Fechar" class="text-gray-500 hover:text-white"><i class="fa-solid fa-xmark"></i></but\
ton></div>'}function ligaX(m){m.querySelectorAll("[data-x]").forEach(function(b){b.onclick=fecha})}function achar(){var acc={},pg={},r={txOrf:[],tfOrf:[],lgOrf:[],
idDup:[],inval:[]};A("accounts").forEach(function(a){acc[a.id]=1});A("piggybanks").forEach(function(p){pg[p.id]=1});var seen={};A("transactions").forEach(function(t){
if(t.account&&!acc[t.account])r.txOrf.push(t);if(!/^\d{4}-\d{2}-\d{2}$/.test(t.date||"")||!isFinite(t.amount)||!(t.amount>0))r.inval.push(t);if(seen[t.id])r.idDup.
push(t);else seen[t.id]=1});var ok=function(id){id=String(id);return id.indexOf("pg:")===0?!!pg[id.slice(3)]:!!acc[id]};A("transfers").forEach(function(f){if(!ok(
f.from)||!ok(f.to))r.tfOrf.push(f)});A("piggyLogs").forEach(function(l){if(!pg[l.piggyId])r.lgOrf.push(l)});return r}function verIntegridade(){var r=achar(),n=r.
txOrf.length+r.tfOrf.length+r.lgOrf.length+r.idDup.length+r.inval.length;var li=function(c,t){return c?'<li><b class="text-white">'+c+"</b> "+t+"</li>":""};var m=modal(
head("Verificar integridade","Procura ligações quebradas nos seus dados.")+(n?'<ul class="list-disc pl-5 space-y-1">'+li(r.txOrf.length,"lançamento(s) ligado(\
s) a uma conta que não existe mais (a ligação será removida; o lançamento fica)")+li(r.tfOrf.length,"transferência(s) com conta ou cofrinho inexistente (se\
rão removidas)")+li(r.lgOrf.length,"registro(s) de cofrinho sem cofrinho (serão removidos)")+li(r.idDup.length,"lançamento(s) com ID repetido (ganham um ID no\
vo)")+li(r.inval.length,"lançamento(s) com data ou valor inválido (só listados, não mexo)")+"</ul>"+(r.inval.length?'<div class="text-gray-500">Inválidos: '+
r.inval.slice(0,5).map(function(t){return esc(t.desc||"?")+" ("+esc(t.date)+")"}).join("; ")+"</div>":"")+'<div class="flex justify-end gap-2"><button data-x cl\
ass="'+B1+'">Fechar</button><button id="ffFix" class="'+BP+'">Corrigir</button></div>':'<p class="text-emerald-400"><i class="fa-solid fa-circle-check mr-1"></i\
>Tudo certo: nenhuma ligação quebrada.</p><div class="flex justify-end"><button data-x class="'+B1+'">Fechar</button></div>'));ligaX(m);var fx=m.querySelector(
"#ffFix");if(fx)fx.onclick=function(){if(!(r.txOrf.length+r.tfOrf.length+r.lgOrf.length+r.idDup.length))return fecha();backup();r.txOrf.forEach(function(t){delete t.
account});var f={};r.tfOrf.forEach(function(x){f[x.id]=1});appState.transfers=A("transfers").filter(function(x){return!f[x.id]});var l={};r.lgOrf.forEach(function(x){
l[x.id]=1});appState.piggyLogs=A("piggyLogs").filter(function(x){return!l[x.id]});r.idDup.forEach(function(t){t.id=uid()});fecha();atualizar();showToast("Dados \
corrigidos. Uma cópia anterior foi guardada.")}}function norm(s){return String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]/g,
"")}function grupos(){var ex={},pr={};A("transactions").forEach(function(t){var k=[t.date,t.type,Math.round(t.amount*100)].join("|");(pr[k]=pr[k]||[]).push(t);var ke=k+
"|"+norm(t.desc);(ex[ke]=ex[ke]||[]).push(t)});var out=[],usados={};Object.keys(ex).forEach(function(k){if(ex[k].length>1){out.push({tipo:"exato",itens:ex[k]});
ex[k].forEach(function(t){usados[t.id]=1})}});Object.keys(pr).forEach(function(k){var rest=pr[k].filter(function(t){return!usados[t.id]});if(rest.length>1&&new Set(
rest.map(function(t){return norm(t.desc)})).size>1)out.push({tipo:"provavel",itens:rest})});return out.sort(function(a,b){return(b.itens[0].date||"").localeCompare(
a.itens[0].date||"")})}function melhor(it){return it.slice().sort(function(a,b){return(b.bankId?1:0)-(a.bankId?1:0)||(b.account?1:0)-(a.account?1:0)})[0]}function verDuplicados(){
var g=grupos();var lista=g.slice(0,40).map(function(x,i){var t=x.itens[0];return'<label class="flex gap-2 items-start py-1 border-b border-dark-border/40"><inpu\
t type="checkbox" data-g="'+i+'" class="mt-0.5 w-4 h-4"'+(x.tipo==="exato"?" checked":"")+'><span><span class="text-white">'+dt(t.date)+" · "+fm(t.amount)+" · "+
(t.type==="income"?"entrada":"gasto")+'</span> <span class="'+(x.tipo==="exato"?"text-amber-400":"text-gray-500")+'">('+x.itens.length+" "+(x.tipo==="exato"?"ig\
uais":"parecidos")+')</span><br><span class="text-gray-500">'+x.itens.map(function(y){return esc(y.desc)}).join(" | ")+"</span></span></label>"}).join("");var m=modal(
head("Achar duplicados",g.length?g.length+' grupo(s). "Iguais" já vêm marcados; "parecidos" você decide.':"")+(g.length?'<div class="max-h-72 overflow-y-auto\
">'+lista+"</div>"+(g.length>40?'<p class="text-gray-500">Mostrando os 40 mais recentes.</p>':"")+'<p class="text-gray-500">Em cada grupo marcado fica só um (o \
que tem ID do banco ou conta). Uma cópia é guardada antes.</p><div class="flex justify-end gap-2"><button data-x class="'+B1+'">Fechar</button><button id="ffM\
erge" class="'+BP+'">Juntar marcados</button></div>':'<p class="text-emerald-400"><i class="fa-solid fa-circle-check mr-1"></i>Nenhum lançamento duplicado.</p><\
div class="flex justify-end"><button data-x class="'+B1+'">Fechar</button></div>'));ligaX(m);var bt=m.querySelector("#ffMerge");if(bt)bt.onclick=function(){var rem={},
n=0;m.querySelectorAll("input[data-g]:checked").forEach(function(c){var x=g[+c.getAttribute("data-g")],keep=melhor(x.itens);x.itens.forEach(function(t){if(t!==keep){
rem[t.id+"|"+A("transactions").indexOf(t)]=t;n++}})});if(!n)return showToast("Nada marcado.","error");backup();var del=new Set(Object.keys(rem).map(function(k){
return rem[k]}));appState.transactions=A("transactions").filter(function(t){return!del.has(t)});fecha();atualizar();showToast(n+" lançamento(s) duplicado(s) rem\
ovido(s).")}}function rLog(){try{return JSON.parse(volatileUI.getItem(LOGK))||[]}catch(e){return[]}}var idx=null;function indice(){var o={t:{},p:{},a:{},f:{}};A(
"transactions").forEach(function(t){o.t[t.id]=t.amount+"|"+t.desc+"|"+t.category+"|"+t.date});A("piggybanks").forEach(function(p){o.p[p.id]={n:p.name,v:p.amount}});
A("accounts").forEach(function(a){o.a[a.id]=a.name});A("transfers").forEach(function(f){o.f[f.id]=1});return o}function registra(){var n=indice();if(idx){let cnt=function(k,nome,plural){
var ad=Object.keys(n[k]).filter(function(i){return!(i in idx[k])}).length,rm=Object.keys(idx[k]).filter(function(i){return!(i in n[k])});if(ad)s.push("+"+ad+" "+
(ad>1?plural:nome));if(rm.length)s.push("−"+rm.length+" "+(rm.length>1?plural:nome)+(k==="p"||k==="a"?" ("+rm.slice(0,3).map(function(i){return k==="p"?idx.p[i].
n:idx.a[i]}).join(", ")+")":""))};var s=[];cnt("t","lançamento","lançamentos");cnt("p","cofrinho","cofrinhos");cnt("a","conta","contas");cnt("f","transferênci\
a","transferências");var ed=Object.keys(n.t).filter(function(i){return i in idx.t&&idx.t[i]!==n.t[i]}).length;if(ed)s.push(ed+" editado"+(ed>1?"s":""));var vp=Object.
keys(n.p).filter(function(i){return i in idx.p&&idx.p[i].v!==n.p[i].v}).length;if(vp)s.push("valor de "+vp+" cofrinho"+(vp>1?"s":"")+" alterado");if(s.length){var l=rLog();
l.unshift({t:Date.now(),s:s.join(" · ")});try{volatileUI.setItem(LOGK,JSON.stringify(l.slice(0,150)))}catch(e){}}}idx=n}afterEdit(registra,900);window.addEventListener(
"load",function(){setTimeout(function(){try{idx=indice()}catch(e){}},3500)});function verLog(){var l=rLog();var m=modal(head("Registro de alterações","Últimas\
 "+Math.min(l.length,60)+" de "+l.length+". Mostra o que mudou nos seus dados nesta sessão.")+(l.length?'<div class="max-h-72 overflow-y-auto">'+l.slice(0,60).
map(function(x){return'<div class="py-1.5 border-b border-dark-border/40"><span class="text-gray-500">'+hora(x.t)+'</span><br><span class="text-gray-200">'+esc(
x.s)+"</span></div>"}).join("")+"</div>":'<p class="text-gray-500">Ainda sem alterações registradas. A partir de agora, tudo que mudar aparece aqui.</p>')+'<d\
iv class="flex justify-end gap-2"><button id="ffLlimpa" class="'+BD+'">Limpar registro</button><button data-x class="'+B1+'">Fechar</button></div>');ligaX(m);m.
querySelector("#ffLlimpa").onclick=function(){try{volatileUI.removeItem(LOGK)}catch(e){}fecha();showToast("Registro limpo.")}}window.ffDados={integ:verIntegridade,
dup:verDuplicados,log:verLog};function cartao(row,card){var inf=typeof window.__nvInfo==="function"?window.__nvInfo():null,nuv;if(!inf)nuv=row("Nuvem",'<button \
onclick="nuvemMenu()" class="'+B1+'">Abrir</button>');else if(!inf.logged)nuv=row("Nuvem",'<span class="text-xs text-gray-500">Não conectada</span>')+'<div cla\
ss="flex gap-2 pt-2"><button onclick="nuvemMenu()" class="'+BP+'"><i class="fa-solid fa-right-to-bracket mr-1"></i>Entrar</button></div>';else nuv=row("Conta co\
nectada",'<span class="text-xs text-gray-300">'+esc(inf.email)+"</span>")+row("Última sincronização",'<span class="text-xs text-gray-300">'+(inf.at?hora(inf.
at):"—")+"</span>",inf.dirty?"Há alterações ainda não enviadas":"Tudo enviado")+'<div class="flex flex-wrap gap-2 pt-2"><button id="ffNvSync" class="'+B1+
'"><i class="fa-solid fa-rotate mr-1"></i>Sincronizar agora</button><button id="ffNvOut" class="'+B1+'"><i class="fa-solid fa-right-from-bracket mr-1"></i>Sair \
da conta</button></div>';return card("fa-shield-halved","Conta e sincronização",nuv)+card("fa-list-check","Integridade e atividade",row("Verificar integridade",
'<button onclick="ffDados.integ()" class="'+B1+'">Verificar</button>',"Acha ligações quebradas entre contas, cofrinhos e transferências")+row("Achar duplicad\
os",'<button onclick="ffDados.dup()" class="'+B1+'">Procurar</button>',"Útil depois de várias importações")+row("Registro de alterações",'<button onclick=\
"ffDados.log()" class="'+B1+'">Ver</button>',"O que mudou e quando, nesta sessão"))}(window.ffCards=window.ffCards||{}).cloud=cartao;(window.ffCards.hooks=window.
ffCards.hooks||[]).push(function(){var s=document.getElementById("ffNvSync"),o=document.getElementById("ffNvOut");if(s)s.onclick=async function(){s.disabled=true;
try{await window.__nvSync()}catch(e){}renderSettings()};if(o)o.onclick=()=>window.__nvOut()})})();;(function(){"use strict";var $=function(id){return document.getElementById(
id)};var pad=function(n){return String(n).padStart(2,"0")};function P(){var p=appState.pro=appState.pro||{};p.recurring=Array.isArray(p.recurring)?p.recurring:[];
return p}function genRec(){var p=P(),now=new Date,cur=now.getFullYear()*12+now.getMonth(),today=localToday(),made=0;p.recurring.forEach(function(r){if(r.paused)
return;var s=String(r.start||"").split("-").map(Number);if(s.length<2||!s[0])return;var idx=s[0]*12+s[1]-1;if(r.last){var l=r.last.split("-").map(Number);idx=l[0]*
12+l[1]}for(var m=idx;m<=cur;m++){var k=r.done||0;if(r.count&&k>=r.count)break;var y=Math.floor(m/12),mo=m%12,d=Math.min(Number(r.day)||1,new Date(y,mo+1,0).getDate());
var date=y+"-"+pad(mo+1)+"-"+pad(d);if(date>today)break;var dup=appState.transactions.some(function(t2){return t2.recId===r.id&&t2.date===date});if(!dup){var t={
id:uid(),type:r.type,desc:r.count?r.desc+" ("+(k+1)+"/"+r.count+")":r.desc,amount:r.amount,date,category:r.category,recId:r.id};if(r.type==="expense")t.method=r.
count?"Parcelado":"Recorrente";if(r.account&&appState.accounts.some(function(a){return a.id===r.account}))t.account=r.account;appState.transactions.push(t);made++}
r.last=y+"-"+pad(mo+1);r.done=k+1}});if(made){saveData();try{refreshAll()}catch(e){}try{renderAccounts()}catch(e){}if(window.ffNotify)window.ffNotify("rec_"+Date.
now(),"info","Lançamentos automáticos",made+(made===1?" lançamento recorrente foi criado":" lançamentos recorrentes foram criados")+" automaticamente.","his\
tory","recurring");else showToast(made+" lançamento(s) recorrente(s) gerado(s) automaticamente.")}return made}var deferred=null;function pwa(){window.addEventListener(
"beforeinstallprompt",function(e){e.preventDefault();deferred=e;if(volatileUI.getItem("ff_install_no"))return;var b=document.createElement("div");b.id="ffInstal\
l";b.innerHTML='<span><b>Instalar o app</b> no seu aparelho</span><button id="ffIyes" style="background:rgb(var(--g5));color:#090d17">Instalar</button><button i\
d="ffIno" style="background:rgb(var(--c-hover));color:rgb(var(--c-text))">Agora não</button>';document.body.appendChild(b);$("ffIyes").onclick=function(){b.remove();
deferred.prompt();deferred=null};$("ffIno").onclick=function(){b.remove();try{volatileUI.setItem("ff_install_no","1")}catch(x){}}});var off=function(){$("ffOffl\
ine").style.display=navigator.onLine?"none":"block"};window.addEventListener("online",off);window.addEventListener("offline",off);off()}window.addEventListener(
"load",function(){pwa();setTimeout(genRec,1500);document.addEventListener("visibilitychange",function(){if(document.visibilityState==="visible")genRec()});var g=0;
document.addEventListener("keydown",function(e){var a=document.activeElement,typing=a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName);if(typing||e.ctrlKey||e.metaKey||
e.altKey||document.getElementById("pinLock")||document.getElementById("nvOv"))return;var k=e.key.toLowerCase();if(g&&Date.now()-g<1500){var map={d:"dashboard",e:"\
incomes",g:"expenses",c:"piggybanks",h:"history",t:"accounts",s:"settings"};g=0;if(map[k]){e.preventDefault();switchTab(map[k])}return}if(k==="n"&&!document.querySelector(
"#txEditModal,.ffd-ov")){e.preventDefault();quickAdd()}else if(k==="g")g=Date.now()})})})();;(function(){"use strict";var $=function(id){return document.getElementById(
id)};var SH=["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];function render(){var bar=$("monthBar"),sel=$("filterMonth");if(!bar||!sel)
return;var cur=sel.value,now=new Date,isNowYear=Number($("filterYear").value)===now.getFullYear();var ms=window.i18nMonthsShort?window.i18nMonthsShort():SH;bar.
innerHTML='<button type="button" class="mb-pill'+(cur==="all"?" on":"")+'" data-m="all">Ano todo</button>'+ms.map(function(m,i){return'<button type="button" cla\
ss="mb-pill'+(cur===String(i)?" on":"")+(isNowYear&&i===now.getMonth()?" now":"")+'" data-m="'+i+'">'+m+"</button>"}).join("");const picker=$("nxPeriod");if(picker){
const label=sel.selectedOptions[0]?.textContent||"Mês";picker.querySelector("span").textContent=label;picker.setAttribute("aria-label","Selecionar mês · "+label)}
for(const b of bar.children)b.setAttribute("aria-pressed",String(b.dataset.m===cur))}document.addEventListener("click",function(e){var b=e.target.closest&&e.target.
closest("#monthBar .mb-pill");if(!b)return;$("filterMonth").value=b.getAttribute("data-m");updateDashboard()});var _ud=window.updateDashboard;if(typeof _ud==="f\
unction"){window.updateDashboard=function(){var r=_ud.apply(this,arguments);try{render()}catch(e){console.error("[Período] Falha ao atualizar a barra de meses:",
e)}return r}}else{console.warn("[Período] updateDashboard indisponível; barra de meses sem atualização automática.")}var _sw=window.switchTab;if(typeof _sw===
"function"){window.switchTab=function(id){var r=_sw.apply(this,arguments);var b=$("monthBar");if(b)b.style.display=id==="settings"?"none":"";return r}}else{console.
warn("[Período] switchTab indisponível; controle de visibilidade da barra foi desativado.")}window.addEventListener("load",function(){render()})})();;(function(){
"use strict";var NK="ff_notif_v1",SK="ff_notif_seen_v1",PK="ff_notif_prefs_v1";var DEF={backup:true,negative:true,accounts:true,goals:true,recurring:true,daily:false,
dailyHour:20,browser:false};var ICON={info:"fa-circle-info",warn:"fa-triangle-exclamation",good:"fa-circle-check"};var $=function(id){return document.getElementById(
id)};var pad=function(n){return String(n).padStart(2,"0")};function rd(k,d){try{var v=JSON.parse(volatileUI.getItem(k));return v==null?d:v}catch(e){return d}}function wr(k,v){
try{volatileUI.setItem(k,JSON.stringify(v))}catch(e){}}function prefs(){return Object.assign({},DEF,rd(PK,{}))}function items(){var l=rd(NK,[]);return Array.isArray(
l)?l:[]}function seen(){var s=rd(SK,[]);return Array.isArray(s)?s:[]}function esc2(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&am\
p;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}function ago(ts){var s=Math.max(1,Math.round((Date.now()-ts)/1e3));if(s<60)return"agora";var m=Math.round(
s/60);if(m<60)return"há "+m+" min";var h=Math.round(m/60);if(h<24)return"há "+h+" h";var d=Math.round(h/24);return d===1?"ontem":"há "+d+" dias"}function money(v){
try{return formatCurr(v)}catch(e){return"R$ "+Number(v).toFixed(2)}}function badge(){var n=items().filter(function(x){return!x.r}).length;document.querySelectorAll(
".nf-badge").forEach(function(b){b.textContent=n>9?"9+":String(n);b.style.display=n?"block":"none"});document.querySelectorAll(".nf-bell").forEach(function(b){b.
setAttribute("aria-label",n?"Notificações ("+n+" não lidas)":"Notificações")})}window.refreshNotificationBadge=badge;function sys(title,body,key){if(!prefs().
browser||!("Notification"in window)||Notification.permission!=="granted")return;var o={body,tag:key,icon:window.APP_LOGO_URI,badge:window.APP_LOGO_URI};try{if(navigator.
serviceWorker&&navigator.serviceWorker.getRegistration){navigator.serviceWorker.getRegistration().then(function(r){if(r&&r.showNotification)r.showNotification(title,
o);else new Notification(title,o)}).catch(function(){try{new Notification(title,o)}catch(e){}})}else new Notification(title,o)}catch(e){}}window.ffNotify=function(key,lvl,title,text,go2,pref){
if(pref&&prefs()[pref]===false)return false;var s=seen();if(s.indexOf(key)>=0)return false;s.push(key);wr(SK,s.slice(-500));var l=items();l.unshift({k:key,t:Date.
now(),l:lvl||"info",ti:title,tx:text,go:go2||"",r:0});wr(NK,l.slice(0,50));badge();sys(title,text,key);refreshPanel();return true};window.ffNfPrefs=prefs;function closePanel(){
var p=$("nfPanel");if(p)p.remove();document.removeEventListener("mousedown",outside,true);document.removeEventListener("keydown",keyEsc)}function outside(e){var p=$(
"nfPanel");if(p&&!p.contains(e.target)&&!(e.target.closest&&e.target.closest(".nf-bell")))closePanel()}function keyEsc(e){if(e.key==="Escape")closePanel()}function listHTML(){
var l=items();if(!l.length)return'<div class="nf-e"><i class="fa-regular fa-bell-slash"></i>Nenhuma notificação por enquanto.<br>Avisos de backup, metas, saldo \
e lembretes aparecem aqui.</div>';return l.map(function(x,i){return'<div class="nf-it'+(x.r?"":" un")+'" data-i="'+i+'"><span class="nf-ic '+esc2(x.l)+'"><i cla\
ss="fa-solid '+(ICON[x.l]||ICON.info)+'"></i></span><div class="nf-b"><div class="nf-t">'+esc2(x.ti)+'</div><div class="nf-x">'+esc2(x.tx)+'</div><div class="nf\
-w">'+ago(x.t)+"</div></div>"+(x.r?"":'<span class="nf-d"></span>')+"</div>"}).join("")}function refreshPanel(){var p=$("nfPanel");if(!p)return;p.querySelector(
".nf-list").innerHTML=listHTML();var un=items().filter(function(x){return!x.r}).length;p.querySelector(".nf-h b").textContent="Notificações"+(un?" ("+un+")":"")}
function go(dest){closePanel();if(dest==="quick"){try{quickAdd()}catch(e){}}else if(dest){try{switchTab(dest)}catch(e){}}}window.ffNfToggle=function(btn){if($("\
nfPanel"))return closePanel();var p=document.createElement("div");p.id="nfPanel";p.setAttribute("role","dialog");p.setAttribute("aria-label","Notificações");p.
innerHTML='<div class="nf-h"><b>Notificações</b><div class="a"><button class="nf-link" data-a="read">Marcar lidas</button><button class="nf-link" data-a="clear"\
>Limpar</button></div></div><div class="nf-list"></div><div class="nf-f"><button class="nf-link" data-a="cfg"><i class="fa-solid fa-gear" style="margin-right:.3\
rem"></i>Configurar avisos</button></div>';document.body.appendChild(p);var r=btn.getBoundingClientRect(),w=p.offsetWidth,left=Math.min(Math.max(8,r.right-w),window.
innerWidth-w-8);p.style.top=Math.round(r.bottom+8)+"px";p.style.left=Math.round(left)+"px";refreshPanel();p.addEventListener("click",function(e){var a=e.target.
closest("[data-a]"),it=e.target.closest(".nf-it");if(a){var act=a.getAttribute("data-a");if(act==="read"){var l=items();l.forEach(function(x2){x2.r=1});wr(NK,l);
badge();refreshPanel()}else if(act==="clear"){wr(NK,[]);badge();refreshPanel()}else if(act==="cfg"){go("settings");ffSetTab("avisos")}return}if(it){var l2=items(),
x=l2[Number(it.getAttribute("data-i"))];if(!x)return;x.r=1;wr(NK,l2);badge();refreshPanel();if(x.go)go(x.go)}});document.addEventListener("mousedown",outside,true);
document.addEventListener("keydown",keyEsc)};function check(){if(!window.nexusReady)return;var S=appState;if(!S||!Array.isArray(S.transactions))return;if(document.
getElementById("pinLock")||document.documentElement.classList.contains("locked"))return;var p=prefs(),now=new Date,tk=localToday(),mk=now.getFullYear()+"-"+pad(
now.getMonth()+1);var MN=["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];try{var bd=S.settings&&
S.settings.backupDays!=null?Number(S.settings.backupDays):7;if(bd>0&&S.transactions.length){var last=Number(volatileUI.getItem(STORAGE_KEY+"_last"))||0;if(last&&
Date.now()-last>bd*864e5)ffNotify("backup_"+Math.floor(Date.now()/(bd*864e5)),"warn","Hora de fazer backup",last?"Faz mais de "+bd+" dias desde o último backup.\
 Exporte o JSON para guardar seus dados.":"Você ainda não fez nenhum backup. Exporte o JSON para guardar seus dados.","settings","backup")}var inc=0,exp=0;S.transactions.
forEach(function(t){if(String(t.date).slice(0,7)!==mk)return;if(t.type==="income")inc+=Number(t.amount)||0;else if(t.type==="expense")exp+=Number(t.amount)||0});
if(inc>0&&exp>inc)ffNotify("neg_"+mk,"warn","Gastos acima das entradas","Em "+MN[now.getMonth()]+" você gastou "+money(exp)+" e recebeu "+money(inc)+".","expen\
ses","negative");else if(inc>0&&exp>=inc*.9)ffNotify("near_"+mk,"warn","Gastos perto do limite do mês","Você já usou "+Math.round(exp/inc*100)+"% das entrada\
s de "+MN[now.getMonth()]+".","expenses","negative");(S.accounts||[]).forEach(function(a){var b=accBalance(a);if(b<0)ffNotify("accneg_"+a.id+"_"+mk,"warn","Sald\
o negativo em "+a.name,"Saldo atual: "+money(b)+".","accounts","accounts")});(S.piggybanks||[]).forEach(function(q){var tgt=Number(q.target)||0,amt=Number(q.amount)||
0;if(!(tgt>0))return;if(amt>=tgt){ffNotify("goal_"+q.id+"_"+tgt,"good","Meta alcançada!",'"'+q.name+'" chegou a '+money(amt)+".","piggybanks","goals");return}if(q.
deadline){var days=Math.ceil((new Date(q.deadline+"T00:00:00")-new Date(tk+"T00:00:00"))/864e5);if(days>=0&&days<=7)ffNotify("dl_"+q.id+"_"+q.deadline,"info","P\
razo da meta se aproxima",'"'+q.name+'" vence '+(days===0?"hoje":"em "+days+(days===1?" dia":" dias"))+". Faltam "+money(tgt-amt)+".","piggybanks","goals");else if(days<
0)ffNotify("dlp_"+q.id+"_"+q.deadline,"warn","Prazo da meta passou",'"'+q.name+'" não atingiu o valor-alvo. Faltam '+money(tgt-amt)+".","piggybanks","goals")}});
if(p.daily&&now.getHours()>=Number(p.dailyHour)&&!S.transactions.some(function(t){return t.date===tk}))ffNotify("daily_"+tk,"info","Registre os gastos de hoje",
"Você ainda não lançou nada hoje. Toque aqui para um lançamento rápido.","quick","daily")}catch(e){console.warn("[notificações]",e)}}window.ffNfPref=function(k,v){
var p=prefs();p[k]=k==="dailyHour"?Number(v):!!v;wr(PK,p);if(k==="daily"||k==="dailyHour")check();if(k==="daily")renderSettingsIfOpen();showToast("Preferência s\
alva!")};window.ffNfBrowser=function(on){var p=prefs();if(!on){p.browser=false;wr(PK,p);showToast("Avisos do navegador desativados.");return renderSettings()}if(!("\
Notification"in window)){showToast("Este navegador não suporta avisos do sistema.","error");return renderSettings()}if(Notification.permission==="denied"){showToast(
"Os avisos estão bloqueados nas configurações do navegador para este site.","error");return renderSettings()}var done=function(res){p.browser=res==="granted";
wr(PK,p);showToast(p.browser?"Avisos do navegador ativados!":"Permissão não concedida.",p.browser?"success":"error");renderSettings()};var rq=Notification.requestPermission(
done);if(rq&&rq.then)rq.then(done)};window.ffNfTest=function(){var ok=ffNotify("test_"+Date.now(),"info","Notificação de teste","Tudo certo! É assim que os av\
isos vão aparecer.","");if(ok)showToast("Teste enviado. Veja o sino.")};function cfgCard(row,card){var p=prefs(),perm="Notification"in window?Notification.permission:
"unsupported";var cb=function(k){return'<input type="checkbox" class="w-4 h-4" '+(p[k]?"checked":"")+` onchange="ffNfPref('`+k+`',this.checked)">`};var hours=[];
for(var h=6;h<=23;h++)hours.push('<option value="'+h+'"'+(Number(p.dailyHour)===h?" selected":"")+">"+pad(h)+":00</option>");var IN2="bg-dark-bg border border-d\
ark-border rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-gold-500";var B1="px-3 py-2 text-xs rounded-xl bg-dark-border hover:bg-gray-8\
00 text-gray-300 transition";var browser=perm==="unsupported"?'<span class="text-xs text-gray-500">Indisponível</span>':perm==="denied"?'<span class="text-xs t\
ext-rose-400">Bloqueado no navegador</span>':'<input type="checkbox" class="w-4 h-4" '+(p.browser&&perm==="granted"?"checked":"")+' onchange="ffNfBrowser(this.c\
hecked)">';return card("fa-bell","Notificações",row("Lembrete de backup",cb("backup"),"Usa o intervalo definido em Backup")+row("Gastos acima das entradas",cb(
"negative"),"Avisa quando o mês fica no vermelho ou perto disso")+row("Saldo negativo em contas",cb("accounts"))+row("Metas e prazos",cb("goals"),"Meta alcança\
da, prazo chegando ou vencido")+row("Lançamentos automáticos",cb("recurring"),"Quando recorrências e parcelas são criadas")+row("Lembrete diário de lançar g\
astos",cb("daily"),"Só se ainda não houver lançamento no dia")+(p.daily?row("Horário do lembrete",'<select class="'+IN2+`" onchange="ffNfPref('dailyHour',th\
is.value)">`+hours.join("")+"</select>"):"")+row("Avisos do navegador",browser,"Também mostra o aviso fora do app. Funciona com o app aberto ou instalado; não h\
á envio com o app totalmente fechado.")+'<div class="flex flex-wrap gap-2 pt-3"><button onclick="ffNfTest()" class="'+B1+'"><i class="fa-solid fa-paper-plane m\
r-1"></i>Enviar teste</button></div>')}(window.ffCards=window.ffCards||{}).notify=cfgCard;afterEdit(check,2500);window.addEventListener("nexus:loaded",check);window.
addEventListener("load",function(){badge();setInterval(function(){check();refreshPanel()},10*60*1e3);document.addEventListener("visibilitychange",function(){if(document.
visibilityState==="visible"){check();badge()}})})})();;(function(){"use strict";var $=function(id){return document.getElementById(id)};var PW=794,PH=1123,MG=40,
SEG=PH-MG*2,A4W=595.28,A4H=841.89,KEY="ff_pdf_opts_v3";var MN=["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Nove\
mbro","Dezembro"];var OPTS=[["g","Gráficos"],["c","Comparar com período anterior"],["a","Contas e cofrinhos"],["l","Lista de movimentações"]];var layout=null,
timer=null,seq=0,libP=null,busy=false;function loadOpts(){var d={g:1,c:1,a:1,l:1};try{var o=JSON.parse(volatileUI.getItem(KEY));if(o)OPTS.forEach(function(x){if(x[0]in
o)d[x[0]]=o[x[0]]})}catch(e){}return d}function readOp(){var o={};OPTS.forEach(function(x){var i=$("pvo_"+x[0]);o[x[0]]=!!(i&&i.checked)});return o}function period(){
var m=$("pvM").value;return{m:m==="all"?"all":Number(m),y:Number($("pvY").value)}}function html(){var p=period();return window.__pdfHtml(readOp(),p.m,p.y)}function fileName(){
var p=period();return"relatorio_"+window.__pdfLabel(p.m,p.y).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"_")+".pdf"}function cuts(doc){
var win=doc.defaultView,H=Math.ceil(Math.max(doc.body.scrollHeight,doc.documentElement.scrollHeight));var top=function(el){return el.getBoundingClientRect().top+
win.scrollY};var cand=[].slice.call(doc.querySelectorAll("section,tr,.cards,.grid2,.head")).filter(function(el){return el.matches(".grid2")||!el.closest(".grid2")}).
map(top).filter(function(v){return v>1}).sort(function(a,b){return a-b});var forced=[].slice.call(doc.querySelectorAll(".break")).map(top);var heads=[].slice.call(
doc.querySelectorAll("h2")).map(function(e){var r=e.getBoundingClientRect();return{t:r.top+win.scrollY,b:r.bottom+win.scrollY}});var tb=doc.querySelector("secti\
on.lst tbody"),h2=doc.querySelector("section.lst h2");var Hn=function(){return Math.ceil(doc.body.getBoundingClientRect().bottom+win.scrollY)};if(tb)[].slice.call(
tb.rows).reverse().forEach(function(r){tb.appendChild(r)});while(Hn()>SEG&&tb&&tb.rows.length>0){tb.deleteRow(tb.rows.length-1)}if(tb&&h2){if(!tb.rows.length)h2.
parentNode.remove();else h2.firstChild.nodeValue="Últimas movimentações ("+tb.rows.length+")"}var tg=[].slice.call(doc.querySelectorAll("section")).filter(function(x){
return/Maiores gastos/.test(x.textContent.slice(0,40))})[0];while(Hn()>SEG&&tg&&tg.querySelectorAll("tr").length>3){var q=tg.querySelectorAll("tr");q[q.length-1].
remove()}var ft=doc.querySelector(".foot");if(Hn()>SEG&&ft)ft.remove();H=Hn();if(H<=SEG+40)return{starts:[0],H:Math.min(H,SEG)};var starts=[0],start=0,guard=0;while(H-
start>SEG&&guard++<200){var lim=start+SEG,cut=lim;var f=forced.filter(function(v){return v>start+20&&v<=lim})[0];if(f)cut=f;else{var c=cand.filter(function(v){return v>
start+SEG*.45&&v<=lim+.5});if(c.length)cut=c[c.length-1];heads.forEach(function(h){if(h.t<cut&&h.b>cut-70&&h.t>start+100)cut=h.t})}if(cut<=start+50)cut=lim;cut=
Math.round(cut);starts.push(cut);start=cut}return{starts,H}}function fit(){var v=$("pvView"),w=$("pvWrap"),pa=$("pvPaper");if(!v||!w)return;var sc=Math.min(1,(v.
clientWidth-24)/PW);pa.style.transform="scale("+sc+")";w.style.width=Math.round(PW*sc)+"px";w.style.height=Math.round(((layout&&layout.H||PH)+80)*sc)+"px"}function refresh(){
var my=++seq,fr=$("pvFrame");if(!fr)return;$("pvLoad").style.display="flex";$("pvLoad").textContent="Montando a pré-visualização…";var h;try{h=html()}catch(e){
console.error(e);$("pvLoad").textContent="Erro ao montar o relatório.";return}fr.onload=function(){if(my!==seq)return;var doc=fr.contentDocument,c=cuts(doc);fr.
style.height=c.H+"px";layout=c;doc.body.style.position="relative";c.starts.slice(1).forEach(function(y,i){var d=doc.createElement("div");d.style.cssText="positi\
on:absolute;left:0;right:0;top:"+y+"px;border-top:2px dashed #8793ab;z-index:9;pointer-events:none";d.innerHTML='<span style="position:absolute;right:8px;top:2p\
x;font:700 9px Arial;color:#8793ab;background:#fff;padding:0 4px">Página '+(i+2)+"</span>";doc.body.appendChild(d)});$("pvPages").textContent=c.starts.length+(c.
starts.length===1?" página":" páginas");$("pvLoad").style.display="none";fit()};fr.srcdoc=h}function later(){clearTimeout(timer);timer=setTimeout(refresh,250)}
function onKey(e){if(e.key==="Escape"&&!busy)close()}function close(){var o=$("pvOv");if(o)o.remove();document.removeEventListener("keydown",onKey);window.removeEventListener(
"resize",fit);clearTimeout(timer);layout=null;seq++}window.exportPDF=function(){close();var now=new Date,fmEl=$("filterMonth"),fyEl=$("filterYear");var fm=fmEl?
fmEl.value:String(now.getMonth()),fy=fyEl&&Number(fyEl.value)||now.getFullYear();var ys={};ys[now.getFullYear()]=1;ys[fy]=1;(appState.transactions||[]).forEach(
function(t){var y=parseInt(String(t.date).slice(0,4),10);if(y>1990&&y<2100)ys[y]=1});var years=Object.keys(ys).map(Number).sort(function(a,b){return b-a}),op=loadOpts();
var o=document.createElement("div");o.id="pvOv";o.setAttribute("role","dialog");o.setAttribute("aria-modal","true");o.innerHTML='<div class="pv-head"><div class\
="pv-title"><i class="fa-solid fa-file-pdf"></i><span>Relatório em PDF</span><span class="pv-badge" id="pvPages">…</span></div><button id="pvX" aria-label="Fech\
ar" class="pv-x"><i class="fa-solid fa-xmark"></i></button></div><div class="pv-main"><div class="pv-side"><div><h4>Período</h4><div class="pv-two"><select id="\
pvM" aria-label="Mês"><option value="all">Ano inteiro</option>'+MN.map(function(n,i){return'<option value="'+i+'"'+(String(i)===fm?" selected":"")+">"+n+"</opt\
ion>"}).join("")+'</select><select id="pvY" aria-label="Ano">'+years.map(function(y){return"<option"+(y===fy?" selected":"")+">"+y+"</option>"}).join("")+"</sel\
ect></div></div><div><h4>Incluir</h4>"+OPTS.map(function(x){return'<label class="pv-sw"><span>'+x[1]+'</span><input type="checkbox" id="pvo_'+x[0]+'"'+(op[x[0]]?
" checked":"")+"><i></i></label>"}).join("")+'</div><div class="pv-act"><button class="pv-btn p" id="pvDl"><i class="fa-solid fa-download" style="margin-right:.\
4rem"></i>Baixar PDF</button><button class="pv-btn" id="pvPrint"><i class="fa-solid fa-print" style="margin-right:.4rem"></i>Imprimir</button></div></div><div c\
lass="pv-view" id="pvView"><div class="pv-wrap" id="pvWrap"><div class="pv-paper" id="pvPaper" style="width:'+PW+'px"><iframe id="pvFrame" title="Pré-visualizaç\
ão do relatório" style="width:'+PW+"px;height:"+PH+'px"></iframe></div><div class="pv-load" id="pvLoad">Montando a pré-visualização…</div></div></div></div>';
document.body.appendChild(o);$("pvX").onclick=close;$("pvPrint").onclick=printIt;$("pvDl").onclick=download;o.addEventListener("change",function(){try{volatileUI.
setItem(KEY,JSON.stringify(readOp()))}catch(e){}later()});window.addEventListener("resize",fit);document.addEventListener("keydown",onKey);refresh()};function printIt(){
var fr=document.createElement("iframe");fr.style.cssText="position:fixed;right:0;bottom:0;width:0;height:0;border:0";fr.setAttribute("aria-hidden","true");fr.onload=
function(){try{fr.contentWindow.focus();fr.contentWindow.print()}catch(e){showToast("Não foi possível abrir a impressão.","error")}setTimeout(function(){fr.remove()},
6e4)};document.body.appendChild(fr);fr.srcdoc=html()}function script(src){return new Promise(function(ok,no){var s=document.createElement("script");s.src=src;s.
onload=ok;s.onerror=function(){s.remove();no(new Error("lib"))};document.head.appendChild(s)})}function libs(){if(window.html2canvas&&window.jspdf)return Promise.
resolve();if(!libP)libP=Promise.all([window.html2canvas?0:script("./assets/html2canvas-1.4.1.js"),window.jspdf?0:script("./assets/jspdf-4.2.1.js")]).catch(function(e){
libP=null;throw e});return libP}function setBtn(t){var b=$("pvDl"),p=$("pvPrint");if(!b)return;b.disabled=p.disabled=!!t;b.innerHTML='<i class="fa-solid '+(t?"f\
a-spinner fa-spin":"fa-download")+'" style="margin-right:.4rem"></i>'+(t||"Baixar PDF")}async function download(){if(busy)return;busy=true;var fr=null;try{setBtn(
"Preparando…");await libs();var p=period(),label=window.__pdfLabel(p.m,p.y);fr=document.createElement("iframe");fr.setAttribute("aria-hidden","true");fr.style.
cssText="position:fixed;left:-10000px;top:0;width:"+PW+"px;height:"+PH+"px;border:0";document.body.appendChild(fr);await new Promise(function(ok){fr.onload=ok;fr.
srcdoc=html()});var doc=fr.contentDocument;if(doc.fonts&&doc.fonts.ready)await doc.fonts.ready;var c=cuts(doc),n=c.starts.length,K=A4W/PW;var pdf=new window.jspdf.
jsPDF({unit:"pt",format:"a4",compress:true});pdf.setProperties({title:"Relatório financeiro - "+label,subject:"Finanças Pessoais",creator:"Finanças Pessoais"});
for(var i=0;i<n;i++){setBtn("Página "+(i+1)+" de "+n+"…");var y0=c.starts[i],h=Math.max(1,(i+1<n?c.starts[i+1]:c.H)-y0);var cv=await window.html2canvas(doc.body,
{scale:2,backgroundColor:"#ffffff",x:0,y:y0,width:PW,height:h,windowWidth:PW,windowHeight:c.H,scrollX:0,scrollY:0,logging:false});if(i)pdf.addPage();pdf.addImage(
cv.toDataURL("image/jpeg",.93),"JPEG",0,MG*K,PW*K,h*K,void 0,"FAST");pdf.setFontSize(8);pdf.setTextColor(150,156,168);pdf.text("Relatório financeiro · "+label,
36,A4H-18);pdf.text("Página "+(i+1)+" de "+n,A4W-36,A4H-18,{align:"right"})}var name=fileName();pdf.save(name);showToast("PDF baixado: "+name)}catch(e){console.
error(e);showToast('Não consegui gerar o PDF direto (precisa de internet na primeira vez). Use "Imprimir" e escolha Salvar como PDF.',"error")}finally{if(fr)fr.
remove();busy=false;setBtn("")}}})();;(function(){"use strict";var $=function(id){return document.getElementById(id)};var MN=["Janeiro","Fevereiro","Março","Ab\
ril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];var N=function(v){return Number(v)||0},R=function(v){return'<span class="acc-va\
l">'+formatCurr(v)+"</span>"};var mlabel=function(k){return MN[+k.slice(5,7)-1]+" de "+k.slice(0,4)};var flow=function(){return(appState.transactions||[]).filter(
function(t){return t.type==="income"||t.type==="expense"})};var monthsOf=function(){var o={};flow().forEach(function(t){o[String(t.date).slice(0,7)]=1});return Object.
keys(o).sort().reverse()};var tabs={};function addTab(id,label,icon,sub,render){tabs[id]={label,icon,sub,render};var nav=document.querySelector("nav"),st=$("nav\
-settings");var b=document.createElement("button");b.id="nav-"+id;b.className="nav-btn w-full flex items-center space-x-3 px-4 py-3 rounded-xl font-medium text-\
sm text-gray-400 hover:text-white hover:bg-dark-hover transition-all duration-200";b.setAttribute("onclick","switchTab('"+id+"')");b.innerHTML='<i class="fa-sol\
id '+icon+' w-5 text-center"></i><span>'+label+"</span>";nav.insertBefore(b,st||null);document.querySelector("main").insertAdjacentHTML("beforeend",'<section id\
="tab-'+id+'" class="tab-content hidden space-y-6"><div class="nb" id="nb-'+id+'"></div></section>')}function draw(id){var el=$("nb-"+id);if(el)try{tabs[id].render(
el)}catch(e){console.error(e);el.innerHTML='<div class="nb-card nb-mut">Não consegui montar esta aba.</div>'}}function pills(items,cur,fn){return'<div class="n\
b-tabs">'+items.map(function(x){return'<button class="'+(x[0]===cur?"on":"")+'" onclick="'+fn+"('"+x[0]+`')">`+x[1]+"</button>"}).join("")+"</div>"}function monthSel(id,cur,fn,extra){
return'<select id="'+id+'" class="nb-in" onchange="'+fn+'()">'+(extra||"")+monthsOf().map(function(k){return'<option value="'+k+'"'+(k===cur?" selected":"")+">"+
mlabel(k)+"</option>"}).join("")+"</select>"}function renderGoals(el){var P=appState.piggybanks||[],L=appState.piggyLogs||[],now=new Date,since=new Date(now.getFullYear(),
now.getMonth()-3,now.getDate()).toISOString().slice(0,10);if(!P.length){el.innerHTML='<div class="nb-card nb-mut">Crie um cofrinho para acompanhar uma meta com \
prazo.</div>';return}el.innerHTML='<div class="nb-g">'+P.map(function(p){var tgt=N(p.target),amt=N(p.amount),pct=tgt>0?Math.min(100,amt/tgt*100):0,left=Math.max(
0,tgt-amt);var net=L.filter(function(l){return l.piggyId===p.id&&l.date>=since}).reduce(function(s,l){return s+(/deposit|transfer_in/.test(l.type)?N(l.amount):/withdraw|transfer_out/.
test(l.type)?-N(l.amount):0)},0)/3;var info="",tag="";if(!(tgt>0))info="Edite o cofrinho para definir o valor da meta.";else if(left<=0)tag='<span class="nb-tag\
 nb-pos">Concluída</span>';else{if(net>0){var m=Math.ceil(left/net),d=new Date(now.getFullYear(),now.getMonth()+m,1);info="No ritmo atual ("+formatCurr(net)+"/\
mês) você chega em "+MN[d.getMonth()].slice(0,3).toLowerCase()+"/"+d.getFullYear()+"."}else info="Sem depósitos nos últimos 3 meses para projetar.";if(p.deadline){
var ml=Math.max(1,Math.ceil((new Date(p.deadline+"T00:00:00")-now)/26298e5)),need=left/ml,late=new Date(p.deadline+"T23:59:59")<now;info=(late?"Prazo vencido. ":
"Guarde "+formatCurr(need)+"/mês por "+ml+(ml>1?" meses":" mês")+". ")+info;tag=late?'<span class="nb-tag nb-neg">Atrasada</span>':net>=need?'<span class="nb-\
tag nb-pos">No ritmo</span>':'<span class="nb-tag" style="color:#FF9F0A">Abaixo do ritmo</span>'}}return'<div class="nb-card"><div class="nb-row" style="border:\
0;padding:0"><h3>'+esc(p.name)+"</h3>"+tag+'</div><div class="s">'+R(amt)+(tgt>0?" de "+R(tgt):"")+'</div><div class="nb-bar"><i style="width:'+pct.toFixed(1)+'\
%"></i></div><div class="s" style="margin:0 0 .6rem">'+info+'</div><label class="s">Prazo <input type="date" class="nb-in" value="'+esc(p.deadline||"")+`" oncha\
nge="nbGoal('`+esc(p.id)+`',this.value)"></label></div>`}).join("")+"</div>"}window.nbGoal=function(id,v){var p=appState.piggybanks.find(function(x){return x.id===
id});if(!p)return;if(v)p.deadline=v;else delete p.deadline;saveData();renderGoals($("nb-goals"))};var an={v:"cmp",a:"",b:""};var IGN="ff_anom_ignore";var ign=function(){
try{return JSON.parse(volatileUI.getItem(IGN))||[]}catch(e){return[]}};function byCat(key,ty){var o={};flow().forEach(function(t){if(t.type===ty&&String(t.date).
startsWith(key)){var k=t.category||"Outros";o[k]=(o[k]||0)+N(t.amount)}});return o}function sumM(key,ty){return flow().reduce(function(s,t){return s+(t.type===ty&&
String(t.date).startsWith(key)?N(t.amount):0)},0)}function cmpHtml(){var ms=monthsOf();if(ms.length<2)return'<div class="nb-card nb-mut">Preciso de lançamentos \
em pelo menos 2 meses para comparar.</div>';if(!an.b){an.b=ms[0];an.a=ms[1]}var A=byCat(an.a,"expense"),B=byCat(an.b,"expense"),cats=Object.keys(Object.assign({},
A,B)).sort(function(x,y){return Math.abs((B[y]||0)-(A[y]||0))-Math.abs((B[x]||0)-(A[x]||0))});var d=function(x,y){var df=y-x;return'<span class="'+(df>0?"nb-neg":
df<0?"nb-pos":"nb-mut")+'">'+(df>0?"▲ ":df<0?"▼ ":"")+formatCurr(Math.abs(df))+(x>0?" ("+Math.round(df/x*100)+"%)":"")+"</span>"};var ia=sumM(an.a,"income"),
ib=sumM(an.b,"income"),ea=sumM(an.a,"expense"),eb=sumM(an.b,"expense");return'<div class="nb-card"><div class="nb-row" style="border:0;padding:0 0 .75rem"><div>\
<h3>Comparar meses</h3><div class="s">Gastos por categoria, do maior movimento ao menor</div></div><div style="display:flex;gap:.5rem;flex-wrap:wrap">'+monthSel(
"nbA",an.a,"nbCmp")+'<span class="nb-mut" style="align-self:center">vs</span>'+monthSel("nbB",an.b,"nbCmp")+'</div></div><div class="nb-wrap"><table class="nb-t\
bl"><thead><tr><th>Categoria</th><th class="r">'+mlabel(an.a).split(" de ")[0].slice(0,3)+'</th><th class="r">'+mlabel(an.b).split(" de ")[0].slice(0,3)+'</th><\
th class="r">Diferença</th></tr></thead><tbody>'+cats.map(function(k){return"<tr><td>"+esc(k)+'</td><td class="r">'+R(A[k]||0)+'</td><td class="r">'+R(B[k]||0)+
'</td><td class="r">'+d(A[k]||0,B[k]||0)+"</td></tr>"}).join("")+'<tr style="font-weight:700"><td>Total de gastos</td><td class="r">'+R(ea)+'</td><td class="r">'+
R(eb)+'</td><td class="r">'+d(ea,eb)+'</td></tr><tr style="font-weight:700"><td>Entradas</td><td class="r">'+R(ia)+'</td><td class="r">'+R(ib)+'</td><td class="\
r">'+d(ib,ia).replace(/nb-neg/g,"X").replace(/nb-pos/g,"nb-neg").replace(/X/g,"nb-pos")+'</td></tr><tr style="font-weight:700"><td>Resultado</td><td class="r">'+
R(ia-ea)+'</td><td class="r">'+R(ib-eb)+'</td><td class="r nb-mut">'+formatCurr(Math.abs(ib-eb-(ia-ea)))+(ib-eb>=ia-ea?" a mais":" a menos")+"</td></tr></tbody>\
</table></div></div>"}function findOdd(){var ex=flow().filter(function(t){return t.type==="expense"}),g={},out=[],hid=ign();ex.forEach(function(t){(g[t.category||
"Outros"]=g[t.category||"Outros"]||[]).push(t)});Object.keys(g).forEach(function(k){var a=g[k];if(a.length<5)return;var m=a.reduce(function(s,t){return s+N(t.amount)},
0)/a.length,sd=Math.sqrt(a.reduce(function(s,t){return s+Math.pow(N(t.amount)-m,2)},0)/a.length);a.forEach(function(t){if(N(t.amount)>m+2*sd&&N(t.amount)>=1.8*m)
out.push({t,why:"Acima do padrão de "+esc(k)+" (média "+formatCurr(m)+")"})})});var grp={};flow().forEach(function(t){var key=t.type+"|"+N(t.amount).toFixed(2)+
"|"+String(t.desc).toLowerCase().replace(/[^a-z]/g,"");(grp[key]=grp[key]||[]).push(t)});Object.keys(grp).forEach(function(k){var a=grp[k].sort(function(x,y){return x.
date<y.date?-1:1});for(var i=1;i<a.length;i++)if((new Date(a[i].date)-new Date(a[i-1].date))/864e5<=1)out.push({t:a[i],why:"Possível duplicado de "+formatDate(
a[i-1].date)})});return out.filter(function(o){return hid.indexOf(o.t.id)<0}).sort(function(x,y){return x.t.date<y.t.date?1:-1})}function oddHtml(){var o=findOdd();
return'<div class="nb-card"><h3>Fora do padrão</h3><div class="s">Gastos muito acima da média da categoria e lançamentos que parecem duplicados</div>'+(o.length?
'<div style="margin-top:.5rem">'+o.slice(0,60).map(function(x){return'<div class="nb-row"><div style="min-width:0"><div>'+esc(x.t.desc)+' <span class="nb-mut">·\
 '+formatDate(x.t.date)+'</span></div><div class="s">'+x.why+'</div></div><div style="display:flex;align-items:center;gap:.6rem"><b>'+R(x.t.amount)+`</b><button\
 class="nb-b" onclick="nbIgn('`+esc(x.t.id)+`')">Ignorar</button></div></div>`}).join("")+"</div>":'<p class="nb-mut" style="margin-top:.75rem">Nada suspeito po\
r enquanto.</p>')+"</div>"}function renderAn(el){el.innerHTML=pills([["cmp","Comparar meses"],["odd","Fora do padrão"]],an.v,"nbAn")+(an.v==="cmp"?cmpHtml():oddHtml())}
window.nbAn=function(v){an.v=v;draw("analysis")};window.nbCmp=function(){an.a=$("nbA").value;an.b=$("nbB").value;draw("analysis")};window.nbIgn=function(id){var l=ign();
l.push(id);try{volatileUI.setItem(IGN,JSON.stringify(l))}catch(e){}draw("analysis")};window.addEventListener("load",function(){var rp=window.renderPiggybanks;if(typeof rp===
"function"){window.renderPiggybanks=function(){var r=rp.apply(this,arguments);try{renderGoals($("nb-goals"))}catch(e){console.error("[Análises] Falha ao atualiz\
ar metas:",e)}return r}}addTab("analysis","Análises","fa-chart-column","Compare meses e encontre gastos fora do padrão",renderAn);var sw=window.switchTab;if(typeof sw!==
"function"){console.error("[Análises] Navegação principal indisponível; módulo não instalou o interceptador.");return}window.switchTab=function(id){sw.apply(
this,arguments);var mb=$("monthBar");if(mb)mb.style.display=tabs[id]||id==="settings"?"none":"";if(!tabs[id])return;$("pageTitle").textContent=tabs[id].label;$(
"pageSubtitle").textContent=tabs[id].sub;var h=$("pageHeaderLogo");h.className="w-12 h-12 rounded-2xl border flex items-center justify-center text-xl shadow-lg \
bg-gold-500/10 text-gold-500 border-gold-500/20";h.innerHTML='<i class="fa-solid '+tabs[id].icon+'"></i>';draw(id)}})})();;(function(){"use strict";var $=function(id){
return document.getElementById(id)};var GROUPS=[["Visão geral",["dashboard","incomes","expenses","history"]],["Planejamento",["piggybanks","accounts"]],["Patri\
mônio",["fxnw","fxcr"]],["Sistema",["settings"]]];var KEYS=["dashboard","incomes","expenses","history","piggybanks","accounts","analysis","settings"];function build(){
var nav=document.querySelector("#sidebar nav");if(!nav)return;GROUPS.forEach(function(g,gi){var box=$("ng-"+gi);if(!box){box=document.createElement("div");box.id=
"ng-"+gi;box.className="nav-group";box.innerHTML='<div class="nav-group-title">'+g[0]+"</div>";nav.appendChild(box)}g[1].forEach(function(id){var b=$("nav-"+id);
if(b){if(KEYS.indexOf(id)>=0)b.title="Atalho: "+(KEYS.indexOf(id)+1);box.appendChild(b)}})})}function ago(t){var m=Math.floor((Date.now()-t)/6e4);if(m<1)return"\
agora mesmo";if(m<60)return"há "+m+" min";var h=Math.floor(m/60);if(h<24)return"há "+h+" h";return"há "+Math.floor(h/24)+" d"}function syncSub(){var b=$("nvB\
tn"),sub=$("nvSub");if(!b||!sub)return;var txt="";try{var i=window.__nvInfo&&window.__nvInfo();var t=i&&i.at?typeof i.at==="number"?i.at:Date.parse(i.at):0;if(i&&
i.logged&&t&&b.getAttribute("data-nv")!=="busy")txt="Última: "+ago(t)}catch(e){}if(sub.textContent!==txt)sub.textContent=txt}function eye(){var b=$("hideValsBt\
n");if(!b)return;var on=document.body.classList.contains("hide-vals");b.querySelector("i").className="fa-solid "+(on?"fa-eye":"fa-eye-slash");b.querySelector("s\
pan").textContent=on?"Mostrar valores":"Ocultar valores"}function mark(id){var on=false;document.querySelectorAll("#bottomNav .bn-btn[data-tab]").forEach(function(b){
var is=b.getAttribute("data-tab")===id;b.classList.toggle("on",is);if(is)on=true});var m=$("bnMore");if(m)m.classList.toggle("on",!on&&!!id)}window.addEventListener(
"load",function(){var run=function(){build();syncSub();eye()};setTimeout(run,0);setTimeout(run,1200);setInterval(function(){if(!document.hidden)syncSub()},3e4);
var nv=$("nvBtn");if(nv){new MutationObserver(syncSub).observe(nv,{attributes:true,attributeFilter:["data-nv"]});var l=$("nvLabel");if(l)new MutationObserver(syncSub).
observe(l,{childList:true,characterData:true,subtree:true})}new MutationObserver(eye).observe(document.body,{attributes:true,attributeFilter:["class"]});var sw=window.
switchTab;if(typeof sw==="function"){window.switchTab=function(id){var r=sw.apply(this,arguments);mark(id);return r}}else{console.error("[Navegação] switchTab n\
ão está disponível; atualização da barra inferior foi desativada.")}mark("dashboard");var sidebar=$("sidebar");if(sidebar)sidebar.addEventListener("click",
function(e){var b=e.target.closest(".nav-btn, .sb-item");if(!b||window.innerWidth>=768)return;$("sidebar").classList.add("-translate-x-full");$("sidebarOverlay").
classList.add("hidden");var menuButton=$("mobileMenuBtn");if(menuButton){menuButton.setAttribute("aria-expanded","false");menuButton.setAttribute("aria-label","\
Abrir menu")}});document.addEventListener("keydown",function(e){var a=document.activeElement;if(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)||a&&a.isContentEditable||
e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;if(document.querySelector("#pinLock, #nvOv, #txEditModal, [role=dialog]"))return;var i="12345678".indexOf(e.key);
if(e.key.length!==1||i<0)return;e.preventDefault();try{switchTab(KEYS[i])}catch(x){}})})})();;(function(){var o=window.__applyTheme;if(!o)return;function m(){try{
var v=getComputedStyle(document.documentElement).getPropertyValue("--c-bg").trim().split(/\s+/).join(",");var e=document.querySelector("meta[name=theme-color]");
if(e&&v)e.setAttribute("content","rgb("+v+")")}catch(x){}}window.__applyTheme=function(){var r=o.apply(this,arguments);m();return r};window.addEventListener("lo\
ad",m)})();;(function(window2){"use strict";if(window2.__registerDashboardEnhancer)return;var enhancers=[];var baseUpdate=window2.updateDashboard;window2.__registerDashboardEnhancer=
function(callback){if(typeof callback==="function"&&enhancers.indexOf(callback)===-1)enhancers.push(callback)};if(typeof baseUpdate==="function"){window2.updateDashboard=
function(){var result=baseUpdate.apply(this,arguments);for(var i=0;i<enhancers.length;i++){try{enhancers[i]()}catch(error){console.error("Falha ao atualizar com\
ponente visual:",error)}}return result}}})(window);;(function(){var $=function(i){return document.getElementById(i)};function el(t,c,h){var e=document.createElement(
t);e.className=c;if(h)e.innerHTML=h;return e}function child(tab,id){var n=$(id);while(n&&n.parentElement!==tab)n=n.parentElement;return n}function nome(){var h=document.
querySelector("#brand h1");return h?h.textContent.trim().split(" ")[0]:""}function build(){var tab=$("tab-dashboard");if(!tab||tab.querySelector(".vd-grid"))return;
var metrics=child(tab,"dashTotalBalance"),charts=child(tab,"barChartCanvas"),bottom=$("dashBottom");if(!metrics||!charts||!bottom)return;var heroCard=$("dashTot\
alBalance");while(heroCard.parentElement!==metrics)heroCard=heroCard.parentElement;var recent=bottom.children[0],acc=bottom.querySelector(".da-card");var bar=$(
"barChartCanvas").closest(".bg-dark-card"),donut=$("donutChartCanvas").closest(".bg-dark-card");var top=el("header","vd-top",`<div class="vd-user"><span class="\
vd-av" id="vdAv"></span><div><small id="vdHi"></small><b id="vdName"></b></div></div><button class="vd-eye" type="button" aria-label="Ocultar valores" onclick="\
document.body.classList.toggle('hide-vals')"><i class="fa-regular fa-eye"></i></button>`);var grid=el("section","vd-grid"),main=el("section","vd-main"),side=el(
"aside","vd-side");heroCard.classList.add("vd-hero");heroCard.insertAdjacentHTML("beforeend",'<div class="vd-chips"><span class="vi"><i class="fa-solid fa-arrow\
-down"></i> <em id="vdIn" style="font-style:normal"></em></span><span><i class="fa-solid fa-arrow-up"></i> <em id="vdOut" style="font-style:normal"></em></span>\
</div>');var quick=el("nav","vd-quick",`<button type="button" class="a" onclick="switchTab('incomes')"><span class="qi"><i class="fa-solid fa-plus"></i></span>E\
ntrada</button><button type="button" class="b" onclick="switchTab('expenses')"><span class="qi"><i class="fa-solid fa-minus"></i></span>Gasto</button><button ty\
pe="button" class="c" onclick="switchTab('accounts')"><span class="qi"><i class="fa-solid fa-building-columns"></i></span>Contas</button><button type="button" c\
lass="d" onclick="switchTab('history')"><span class="qi"><i class="fa-solid fa-clock-rotate-left"></i></span>Histórico</button>`);metrics.classList.add("vd-kpi\
s");recent.classList.add("vd-card","vd-recent");bar.classList.add("vd-card","vd-flow");donut.classList.add("vd-card","vd-donut");if(acc)acc.classList.add("vd-ca\
rd","vd-acc");const comparison=el("details","nx-comparison","<summary>Comparar o fluxo com a média de gastos</summary>");comparison.append(bar);comparison.addEventListener(
"toggle",()=>{if(comparison.open)window.renderBarChart?.()});main.append(heroCard,quick,metrics,recent);tab.append(comparison);if(acc)side.append(acc);side.append(
donut);grid.append(main,side);tab.insertBefore(top,tab.firstChild);tab.insertBefore(grid,top.nextSibling);setTimeout(function(){window.dispatchEvent(new Event("\
resize"))},150);update()}function update(){try{var h=new Date().getHours(),g=h<12?"Bom dia,":h<18?"Boa tarde,":"Boa noite,",n=nome();if($("vdHi"))$("vdHi").textContent=
g;if($("vdName"))$("vdName").textContent=n||"Bem-vindo";if($("vdAv"))$("vdAv").textContent=(n||"F").charAt(0).toUpperCase();if($("vdIn"))$("vdIn").textContent="\
Entradas "+$("dashIncome").textContent;if($("vdOut"))$("vdOut").textContent="Gastos "+$("dashExpense").textContent}catch(e){}}if(window.__registerDashboardEnhancer)
window.__registerDashboardEnhancer(update);if(document.readyState==="complete")build();else window.addEventListener("load",build)})();;(function(){var $=function(i){
return document.getElementById(i)};function F(v){return typeof formatCurr==="function"?formatCurr(v):String(v)}function mk(tabId,cls,html){var t=$(tabId);if(!t||
t.querySelector(".vs-strip"))return;var d=document.createElement("section");d.className="vs-strip "+cls;d.innerHTML=html;t.insertBefore(d,t.firstChild)}function build(){
mk("tab-incomes","i",'<div class="vs-hero"><small>Total de entradas</small><b id="vsIT">—</b><span id="vsIN"></span></div><div class="vs-s"><small>Média</small>\
<b id="vsIA">—</b></div><div class="vs-s"><small>Maior entrada</small><b id="vsIM">—</b></div>');mk("tab-expenses","e",'<div class="vs-hero"><small>Total de\
 gastos</small><b id="vsET">—</b><span id="vsEN"></span></div><div class="vs-s"><small>Média</small><b id="vsEA">—</b></div><div class="vs-s"><small>Maior gasto\
</small><b id="vsEM">—</b></div>');mk("tab-history","a",'<div class="vs-hero"><small>Resultado do período</small><b id="vsHT">—</b><span id="vsHN"></span></di\
v><div class="vs-s"><small>Entradas</small><b id="vsHI" class="vs-pos">—</b></div><div class="vs-s"><small>Gastos</small><b id="vsHE" class="vs-neg">—</b></div>');
["incomeForm","expenseForm"].forEach(function(id){var f=$(id);if(!f)return;var c=f.closest(".bg-dark-card");if(!c||c.classList.contains("vf-card"))return;c.classList.
add("vf-card");c.firstElementChild.addEventListener("click",function(){c.classList.toggle("vf-open")})});var pg=$("tab-piggybanks");if(pg&&!pg.querySelector(".v\
p-stats")){var hero=pg.firstElementChild;if(hero)hero.insertAdjacentHTML("beforeend",'<div class="vp-stats"><div><small>Total guardado</small><b id="vpT">—</b><\
/div><div><small>Meta geral</small><b id="vpP">0%</b></div><div><small>Cofrinhos</small><b id="vpN">0</b></div></div>')}update()}function set(i,v){var e=$(i);if(e)
e.textContent=v}function update(){try{var L=getFilteredTransactions(),I=L.filter(function(t2){return t2.type==="income"}),E=L.filter(function(t2){return t2.type===
"expense"});var sum=function(a2){return a2.reduce(function(x,t2){return x+(+t2.amount||0)},0)},mx=function(a2){return a2.reduce(function(x,t2){return Math.max(x,
+t2.amount||0)},0)};var si=sum(I),se=sum(E);set("vsIT",F(si));set("vsIN",I.length+(I.length===1?" lançamento":" lançamentos"));set("vsIA",F(I.length?si/I.length:
0));set("vsIM",F(mx(I)));set("vsET",F(se));set("vsEN",E.length+(E.length===1?" lançamento":" lançamentos"));set("vsEA",F(E.length?se/E.length:0));set("vsEM",F(
mx(E)));set("vsHT",F(si-se));set("vsHN",L.length+" movimentações");set("vsHI",F(si));set("vsHE",F(se));var P=appState.piggybanks||[],a=0,t=0;P.forEach(function(p){
a+=+p.amount||0;t+=+p.target||0});set("vpT",F(a));set("vpP",(t>0?Math.min(100,Math.round(a/t*100)):0)+"%");set("vpN",String(P.length))}catch(e){}}if(window.__registerDashboardEnhancer)
window.__registerDashboardEnhancer(update);if(document.readyState==="complete")build();else window.addEventListener("load",build)})();;(function(){var $=function(i){
return document.getElementById(i)};function chips(selId,cls){var sel=$(selId);if(!sel||sel.dataset.vc)return;sel.dataset.vc=1;sel.classList.add("vc-sel");var box=document.
createElement("div");box.className="vc-chips "+cls;function paint(){[].forEach.call(box.children,function(b){b.classList.toggle("on",b.dataset.v===sel.value);b.
setAttribute("aria-pressed",String(b.dataset.v===sel.value))})}[].forEach.call(sel.options,function(o){var b=document.createElement("button");b.type="button";b.
textContent=o.text;b.dataset.v=o.value;b.onclick=function(){sel.value=o.value;sel.dispatchEvent(new Event("change",{bubbles:true}));paint()};box.appendChild(b)});
sel.insertAdjacentElement("afterend",box);paint();var f=sel.closest("form");if(f){f.addEventListener("reset",function(){setTimeout(paint,0)});f.addEventListener(
"submit",function(){setTimeout(paint,50)})}sel.addEventListener("change",paint)}function seg(){var sel=$("histTypeFilter");if(!sel||sel.dataset.vc)return;sel.dataset.
vc=1;sel.classList.add("vc-sel");var box=document.createElement("div");box.className="vc-seg";function paint(){[].forEach.call(box.children,function(b){b.classList.
toggle("on",b.dataset.v===sel.value)})}var lab={all:"Todos",income:"Entradas",expense:"Gastos"};[].forEach.call(sel.options,function(o){var b=document.createElement(
"button");b.type="button";b.textContent=lab[o.value]||o.text.replace(/^Todos os /,"Todos");b.dataset.v=o.value;b.onclick=function(){sel.value=o.value;sel.dispatchEvent(
new Event("change",{bubbles:true}));paint()};box.appendChild(b)});var wrap=$("histSearch");wrap=wrap&&wrap.parentElement;if(wrap)wrap.insertAdjacentElement("aft\
erend",box);paint()}function tools(){document.querySelectorAll("#backupBox .sb-item").forEach(function(b){var t=b.querySelector("span");if(t&&!b.title)b.title=t.
textContent.trim()})}function piggy(){var g=$("piggyGrid");if(!g)return;function run(){[].forEach.call(g.children,function(c){var p=0;c.querySelectorAll("span").
forEach(function(sp){var m=/^\s*(\d+)%\s*$/.exec(sp.textContent);if(m)p=Math.min(100,+m[1])});c.style.setProperty("--p",p)})}run();new MutationObserver(run).observe(
g,{childList:true})}function analysis(){var nb=$("nb-analysis");if(!nb||!nb.parentElement)return;var hero=document.createElement("section");hero.className="va-h\
ero";hero.id="vaHero";hero.style.display="none";nb.parentElement.insertBefore(hero,nb);var raf=0;function run(){raf=0;var tb=nb.querySelector(".nb-tbl");if(!tb){
hero.style.display="none";return}var th=[].map.call(tb.querySelectorAll("thead th"),function(x){return x.textContent.trim()});function row(re){var r3=[].find.call(
tb.querySelectorAll("tbody tr"),function(r4){return re.test(r4.cells[0]&&r4.cells[0].textContent.trim())});return r3?[].map.call(r3.cells,function(c){return c.textContent.
trim()}):null}var g=row(/^Total de gastos/i),e=row(/^Entradas/i),r=row(/^Resultado/i);if(!g||g.length<4){hero.style.display="none";return}var cls=g[3].indexOf("\
▲")>=0?"bad":g[3].indexOf("▼")>=0?"good":"";hero.innerHTML="<small>Gastos em "+th[2]+" vs "+th[1]+"</small><b>"+g[2]+'</b><span class="va-chip '+cls+'">'+g[3]+
'</span><div class="va-mini"><div><small>Entradas</small><b>'+(e?e[2]:"—")+"</b><em>"+(e?e[3]:"")+"</em></div><div><small>Resultado</small><b>"+(r?r[2]:"—")+
"</b><em>"+(r?r[3]:"")+"</em></div></div>";hero.style.display=""}new MutationObserver(function(){if(!raf)raf=requestAnimationFrame(run)}).observe(nb,{childList:true,
subtree:true});run()}function init(){chips("incCategory","inc");chips("expCategory","exp");seg();tools();piggy();analysis()}if(document.readyState==="complete")
setTimeout(init,50);else window.addEventListener("load",function(){setTimeout(init,50)})})();;(function(){"use strict";window.reclassificarComprasOnline=function(silent){
var re=window.__ONLINE_RE,n=0;if(!re)return 0;(appState.transactions||[]).forEach(function(t){if(t.type==="expense"&&t.category!=="Compras Online"&&(t.category!==
"Assinaturas"||/bytedance/i.test(t.desc))&&re.test(String(t.desc||""))&&!/prime ?video|amazon ?prime|kindle ?unl/i.test(t.desc)){t.category="Compras Online";n++}});
if(n){saveData();try{updateDashboard();renderExpensesTable();renderHistoryTable()}catch(e){}if(!silent)showToast(n+" compra(s) movida(s) para Compras Online")}return n}})();
;(function(){"use strict";var $=function(i){return document.getElementById(i)};var IN2="bg-dark-bg border border-dark-border rounded-xl px-3 py-2 text-xs text-w\
hite focus:outline-none focus:border-gold-500";var B1="px-3 py-2 text-xs rounded-xl bg-dark-border hover:bg-dark-hover text-gray-200 transition";var BD="px-3 py\
-2 text-xs rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 transition";var MONTHS=["Janeiro","Fevereiro","Março","Abril",
"Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];const TABS=[["geral","Perfil e início","fa-user","nome subtítulo idioma data moeda \
tela inicial período"],["visual","Aparência","fa-palette","tema cor estilo modo escuro claro automático texto densidade ícones animações movimento"],["per\
s","Organização","fa-tags","categorias etiquetas extrato regras contas transferências mês evolução"],["avisos","Avisos","fa-bell","lembretes prazos gastos\
 metas notificações diário"],["seg","Segurança","fa-shield-halved","privacidade ocultar valores sincronizar nuvem sair integridade duplicados registro"],["d\
ados","Backup e dados","fa-database","exportar importar csv versões cópias restaurar redefinir apagar lixeira"]];const TK="ff_set_tab";const THEMES=[["light",
"Claro","fa-sun"],["dark","Escuro","fa-moon"],["system","Automático","fa-desktop"]];const ACC=[["laranja","Laranja"],["mint","Menta"],["neon","Azul Neon"],["mo\
no","Minimalista"],["graphite","Grafite"],["blue","Azul"],["green","Esmeralda"],["purple","Violeta"],["pink","Rosa"],["orange","Âmbar"]];var PREF_KEYS=["theme",
"accent","fontPct","compact","noAnim","currency","dateFmt","lang","startTab","startPeriod","name"];function S(){return appState.settings=appState.settings||{}}function sel(k,opts,cur){
return`<select onchange="ffPref('`+k+`',this.value)" class="`+IN2+'">'+opts.map(function(o){return'<option value="'+o[0]+'"'+(String(o[0])===String(cur)?" selec\
ted":"")+">"+o[1]+"</option>"}).join("")+"</select>"}function chk(k,on){return'<input type="checkbox" class="w-4 h-4" '+(on?"checked":"")+` onchange="ffPref('`+
k+`',this.checked)">`}function row(label,control,hint=""){const form=/<(?:select|input)\b/.test(control);const type=/type="checkbox"/.test(control)?" toggle":form?
" field":"";const tag=form?"label":"div";return`<${tag} class="prefs-row${type}"><span class="prefs-label">${label}${hint?`<small>${hint}</small>`:""}</span><sp\
an class="prefs-control">${control}</span></${tag}>`}function card(icon,title,body,hint=""){return`<section class="prefs-card"><header><i class="fa-solid ${icon}\
" aria-hidden="true"></i><div><h3>${title}</h3>${hint?`<p>${hint}</p>`:""}</div></header>${body}</section>`}function themePick(current){return`<div class="prefs\
-choice"><strong>Modo de exibição</strong><div class="prefs-modes" role="group" aria-label="Modo de exibição">${THEMES.map(([key,label,icon])=>`<button type\
="button" data-mode-key="${key}" aria-pressed="${key===current}" onclick="ffPref('theme','${key}')"><i class="fa-solid ${icon}" aria-hidden="true"></i>${label}<\
/button>`).join("")}</div>
    <small>O modo automático acompanha o tema do aparelho.</small></div>`}function accPick(current){return`<div class="prefs-choice"><strong>Paleta de cores</s\
trong><div class="prefs-swatches" role="group" aria-label="Paleta de cores">${ACC.map(([key,label])=>`<button type="button" data-swatch="${key}" aria-pressed="${key===
current}" onclick="ffPref('accent','${key}')"><span class="prefs-sample" aria-hidden="true"><b></b><i></i><i></i><i></i><i></i><i></i></span><span>${label}</spa\
n></button>`).join("")}</div></div>`}function kb(s){return String(s||"").length/1024}function fk(n){return n>=1024?(n/1024).toFixed(2)+" MB":n.toFixed(1)+" KB"}
function vers(){try{return JSON.parse(volatileUI.getItem(STORAGE_KEY+"_vers"))||[]}catch(e){return[]}}window.ffPref=function(k,v){if(["startTab","startPeriod","\
currency","dateFmt","lang"].indexOf(k)>=0){S()[k]=String(v);saveData();if(k==="currency"||k==="dateFmt"||k==="lang"){try{applySettings(false);i18nApply()}catch(e){}
try{refreshAll()}catch(e){}try{renderAccounts()}catch(e){}}renderSettings();showToast("Preferência atualizada.");return}if(k==="icons"){ffSet("icons",v);return}
setPref(k,v)};function after(){try{applySettings(false)}catch(e){}try{__applyTheme(appState.settings)}catch(e){}try{i18nApply()}catch(e){}try{refreshAll()}catch(e){}
try{renderAccounts()}catch(e){}renderSettings()}window.ffResetPrefs=async function(){if(!await ffAsk("Redefinir as preferências do perfil e da aparência (tema, \
cor, texto, idioma, moeda, data, tela inicial e nome)?\n\nLançamentos, contas, cofrinhos, regras e avisos não serão alterados."))return;try{snapVersion("Ante\
s de redefinir preferências",true)}catch(e){}var s=S();PREF_KEYS.forEach(function(k){delete s[k]});if(s.ext){s.ext.sub="";s.ext.icons="color"}saveData();after();
showToast("Preferências redefinidas. Seus dados foram mantidos.")};window.ffResetSettings=async function(){if(!await ffAsk("Restaurar TODAS as configurações pa\
ra o padrão (preferências, avisos, mês inicial e backup automático)?\n\nSeus dados financeiros NÃO serão alterados. Regras de categoria e lixeira são mantidas."))
return;try{snapVersion("Antes de restaurar padrões",true)}catch(e){}var old=S().ext||{};appState.settings={ext:{rules:old.rules||[],trash:old.trash||[]}};try{volatileUI.
removeItem("ff_notif_prefs_v1")}catch(e){}document.body.classList.remove("hide-vals");saveData();after();showToast("Configurações padrão restauradas. Seus dados\
 foram mantidos.")};window.ffDlVer=function(i){var v=vers()[i];if(!v)return;var u=URL.createObjectURL(new Blob([v.d],{type:"application/json"})),a=document.createElement(
"a");a.href=u;a.download="versao_"+new Date(v.t).toISOString().slice(0,16).replace(/[:T]/g,"-")+".json";document.body.appendChild(a);a.click();a.remove();setTimeout(
function(){URL.revokeObjectURL(u)},4e3)};window.ffDelVerC=async function(i){if(await ffAsk("Excluir esta versão do backup? Não dá para desfazer."))ffDelVer(i)};
window.ffClearVers=async function(){if(!await ffAsk("Excluir TODAS as versões desta sessão?\n\nSeus dados atuais não serão alterados."))return;try{volatileUI.
removeItem(STORAGE_KEY+"_vers")}catch(e){}renderSettings();showToast("Versões excluídas.")};function fmt(t){try{return new Date(t).toLocaleString("pt-BR",{dateStyle:"\
short",timeStyle:"short"})}catch(e){return""}}function backupList(hasPrev){var v=vers(),prevKb=hasPrev?kb(volatileUI.getItem(STORAGE_KEY+"_prev")):0,h="";if(hasPrev)
h+='<div class="ff-row"><span>Cópia anterior <span class="text-gray-500">· '+fk(prevKb)+' · guardada antes de importar/restaurar</span></span><button class="'+
B1+'" onclick="restorePrevious()">Restaurar</button></div>';h+=v.map(function(x,i){return'<div class="ff-row"><span class="min-w-0">'+fmt(x.t)+' <span class="te\
xt-gray-500">· '+esc(x.l)+" · "+x.n+" lanç. · "+fk(kb(x.d))+'</span></span><span class="flex gap-1 shrink-0"><button class="'+B1+'" onclick="ffRestoreVer('+
i+')">Restaurar</button><button class="'+B1+'" onclick="ffDlVer('+i+')" aria-label="Baixar"><i class="fa-solid fa-download"></i></button><button class="'+B1+'" \
onclick="ffDelVerC('+i+')" aria-label="Excluir"><i class="fa-solid fa-xmark"></i></button></span></div>'}).join("");if(!h)h='<p class="text-xs text-gray-500 py-\
2">Nenhuma versão guardada ainda.</p>';return h+'<div class="flex flex-wrap gap-2 pt-3"><button class="'+B1+'" onclick="ffSnap()"><i class="fa-solid fa-camera \
mr-1"></i>Salvar versão agora</button>'+(v.length?'<button class="'+BD+'" onclick="ffClearVers()">Excluir todas</button>':"")+"</div>"}function chips(){try{var a=appState,
kb2=Math.round(JSON.stringify(a).length/1024),c=function(n,s,p){return"<span>"+n.toLocaleString("pt-BR")+" "+(n===1?s:p)+"</span>"};return'<div class="prefs-cou\
nts">'+c((a.transactions||[]).length,"lançamento","lançamentos")+c((a.accounts||[]).length,"conta","contas")+c((a.piggybanks||[]).length,"cofrinho","cofrinhos")+
"<span>"+kb2+" KB de dados</span></div>"}catch(e){return""}}window.renderSettings=function(){const el=$("nxPreferences");if(!el)return;const s=S(),X=window.ffCards||
{},e=s.ext||{};const hasPrev=!!volatileUI.getItem(STORAGE_KEY+"_prev"),last=Number(volatileUI.getItem(STORAGE_KEY+"_last"))||0;const sample=formatCurr(1234.5)+"\
 · "+formatDate("2026-11-06");const requested=volatileUI.getItem(TK);const tab=TABS.find(t=>t[0]===requested)?.[0]||"geral";const ex=["pers","dados"].includes(
tab)&&X.extra?X.extra():{};const panels={geral:()=>card("fa-user","Perfil",row("Nome exibido",'<input value="'+esc(s.name||"")+`" placeholder="Visitante" maxlen\
gth="40" oninput="setPref('name',this.value)" class="`+IN2+' w-40">',"Mostrado na página inicial e nos relatórios")+row("Subtítulo",'<input value="'+esc(e.sub||
"")+`" maxlength="30" placeholder="Finanças Pessoais" oninput="ffSet('sub',this.value)" class="`+IN2+' w-40">'))+card("fa-house","Ao abrir o app",row("Tela ini\
cial",sel("startTab",[["dashboard","Dashboard"],["incomes","Entradas"],["expenses","Gastos"],["history","Histórico Central"],["piggybanks","Cofrinhos"],["accou\
nts","Minhas Contas"],["analysis","Análises"]],s.startTab||"dashboard"))+row("Período",sel("startPeriod",[["month","Mês atual"],["all","Ano todo"]],s.startPeriod||
"month")))+card("fa-globe","Idioma, moeda e data",row("Idioma",sel("lang",[["pt","Português"],["en","English"],["es","Español"]],s.lang||"pt"),"Aplica-se aos \
menus e títulos disponíveis.")+row("Moeda",sel("currency",[["BRL","Real (R$)"],["USD","Dólar (US$)"],["EUR","Euro (€)"],["GBP","Libra (£)"]],s.currency||"\
BRL"),"Apenas o formato muda. Os valores permanecem iguais.")+row("Formato da data",sel("dateFmt",[["dmy","DD/MM/AAAA"],["mdy","MM/DD/AAAA"],["ymd","AAAA-MM-DD"]],
s.dateFmt||"dmy"),sample)),visual:()=>card("fa-palette","Aparência",themePick(s.theme||"dark")+accPick(s.accent||"blue"))+card("fa-sliders","Leitura e moviment\
o",row("Tamanho do texto",sel("fontPct",[[90,"Pequeno"],[100,"Normal"],[110,"Grande"],[125,"Maior"]],s.fontPct||100))+row("Densidade",sel("compact",[[0,"Confort\
ável"],[1,"Compacta"]],s.compact?1:0))+row("Estilo dos ícones",sel("icons",[["color","Coloridos"],["simple","Simples"],["none","Sem ícones"]],e.icons||"color"))+
row("Reduzir movimento",chk("noAnim",s.noAnim),"Desativa animações. O Nexus também respeita a preferência do aparelho.")),pers:()=>card("fa-calendar-days","\
Organização mensal",row("Evolução mensal começa em",sel("evolStart",MONTHS.map(function(m,i){return[i,m]}),s.evolStart!=null?s.evolStart:8),"Tabela de evol\
ução na aba Cofrinhos"))+card("fa-tags","Categorias e etiquetas",(ex.rules||"")+(ex.tags||""))+card("fa-building-columns","Contas",'<button class="ac-btn" onc\
lick="acGo()">Gerenciar contas e transferências</button>'),avisos:()=>X.notify(row,card),seg:()=>card("fa-eye-slash","Privacidade",row("Ocultar valores ao abri\
r",chk("hideVals",s.hideVals),"Use o ícone de olho para voltar a mostrá-los."))+X.cloud(row,card),dados:()=>card("fa-floppy-disk","Backup, importação e export\
ação",row("Última exportação completa",'<span class="text-xs text-gray-300">'+(last?fmt(last):"Nenhuma")+"</span>")+row("Lembrar de fazer backup",sel("back\
upDays",[[0,"Nunca"],[7,"A cada 7 dias"],[14,"A cada 14 dias"],[30,"A cada 30 dias"]],s.backupDays!=null?s.backupDays:7))+'<div class="flex flex-wrap gap-2 pt-3\
"><button onclick="exportData()" class="'+B1+`"><i class="fa-solid fa-download mr-1"></i>Exportar</button><button onclick="document.getElementById('importFileIn\
put').click()" class="`+B1+'"><i class="fa-solid fa-upload mr-1"></i>Importar</button><button onclick="exportCSV()" class="'+B1+'"><i class="fa-solid fa-file-cs\
v mr-1"></i>CSV</button></div>')+card("fa-clock-rotate-left","Versões desta sessão",backupList(hasPrev),"As últimas 10 cópias ficam disponíveis enquanto o app\
 está aberto.")+card("fa-database","Dados da conta",row("Banco de dados","Supabase","As alterações só estão salvas quando o banco confirma. As cópias de desfaz\
er duram apenas nesta sessão.")+chips())+card("fa-trash-can","Lixeira",ex.trash||'<p class="text-xs text-gray-500">Lixeira vazia.</p>',"Lançamentos apagados fi\
cam 30 dias na lixeira")+card("fa-triangle-exclamation","Redefinir e apagar",row("Redefinir perfil e aparência",'<button onclick="ffResetPrefs()" class="'+B1+'\
">Redefinir</button>',"Inclui idioma, moeda, datas e tela inicial.")+row("Restaurar todas as configurações",'<button onclick="ffResetSettings()" class="'+B1+'\
">Restaurar</button>',"Todas as configurações voltam ao padrão. Dados financeiros ficam intactos")+row("Apagar todos os dados",'<button onclick="wipeAll()" c\
lass="'+BD+'">Apagar tudo</button>',"Revise o backup antes de confirmar a exclusão."))};const previous=el.querySelector("[data-page][aria-current]");const changed=previous&&
previous.dataset.page!==tab;const focused=el.contains(document.activeElement)?document.activeElement:null;const keyboard=focused?.matches(":focus-visible");const index=focused?
[...el.querySelectorAll("button,input,select")].indexOf(focused):-1;const menu=TABS.map(([key,label,icon,keywords])=>`<button data-page="${key}" data-words="${label}\
 ${keywords}" ${tab===key?'aria-current="page"':""} onclick="ffSetTab('${key}')"><i class="fa-solid ${icon}" aria-hidden="true"></i>${label}</button>`).join("");
el.innerHTML=`<aside class="prefs-side"><div class="prefs-profile"><span aria-hidden="true"></span><div><strong></strong><small></small></div></div>
      <div class="prefs-search"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i><input type="search" autocomplete="off" placeholder="Buscar confi\
guração" aria-label="Filtrar categorias de configuração"></div>
      <div class="prefs-menu" role="group" aria-label="Configurações">${menu}</div><p class="prefs-empty" role="status" hidden>Nenhuma categoria encontrada.</\
p></aside>
      <div class="prefs-content" data-section="${tab}" tabindex="-1">${panels[tab]()}</div>`;window.nxProfile();const search=el.querySelector('input[type="searc\
h"]');const norm=t=>t.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();search.oninput=()=>{const q=norm(search.value);for(const btn of el.querySelectorAll(
"[data-page]"))btn.hidden=!norm(btn.dataset.words).includes(q);el.querySelector(".prefs-empty").hidden=!!el.querySelector("[data-page]:not([hidden])")};search.onkeydown=
ev=>{if(ev.key==="Enter"){ev.preventDefault();el.querySelector("[data-page]:not([hidden])")?.click()}if(ev.key==="Escape"){search.value="";search.oninput()}};(X.
hooks||[]).forEach(h=>h());if(changed){const button=el.querySelector("[data-page][aria-current]");if(keyboard)button.focus({preventScroll:true});if(el.getBoundingClientRect().
top<0)el.scrollIntoView({block:"start"})}else if(index>=0&&keyboard)el.querySelectorAll("button,input,select")[index]?.focus({preventScroll:true})};window.nxProfile=
function(){const profile=document.querySelector("#nxPreferences .prefs-profile");if(!profile)return;const settings=S(),name=settings.name?.trim()||"Visitante";profile.
querySelector("strong").textContent=name;profile.querySelector("small").textContent=settings.ext?.sub||"Finanças Pessoais";profile.querySelector("span").textContent=
name.split(/\s+/).slice(0,2).map(word=>word[0]).join("").toUpperCase()};window.addEventListener("nexus:loaded",()=>{const start=()=>{const s=S();if(s.startPeriod===
"all"&&$("filterMonth")){$("filterMonth").value="all";updateDashboard()}if(s.startTab&&s.startTab!=="dashboard"&&$("tab-"+s.startTab))switchTab(s.startTab)};if(document.
readyState==="complete")start();else window.addEventListener("load",start,{once:true})},{once:true})})();;(function(){"use strict";var $=function(i){return document.
getElementById(i)};var N=function(v){v=Number(v);return isFinite(v)?v:0};var X=function(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"\
&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};var M=function(v){return'<span class="acc-val">'+formatCurr(v)+"</span>"};var C=function(v){return'\
<span class="'+(v<0?"nb-neg":"nb-pos")+'">'+M(v)+"</span>"};var pn=function(v){v=String(v==null?"":v).trim().replace(/\s/g,"");if(!v)return NaN;if(/^[1-9]\d{0,2}(\.\d{3})+$/.
test(v))v=v.replace(/\./g,"");if(v.indexOf(",")>-1)v=v.replace(/\./g,"").replace(",",".");var n=Number(v);return isFinite(n)?n:NaN};var pq=function(v){v=String(
v==null?"":v).trim().replace(/\s/g,"").replace(",",".");var n=Number(v);return v&&isFinite(n)?n:NaN};var UM=function(v){return'<span class="acc-val">US$ '+N(v).
toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2})+"</span>"};var UP=function(v){return'<span class="acc-val">US$ '+N(v).toLocaleString("\
pt-BR",{minimumFractionDigits:2,maximumFractionDigits:N(v)<1?6:2})+"</span>"};var pad=function(n){return String(n).padStart(2,"0")};var iso=function(d){return d.
getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())};var today=function(){return iso(new Date)};var rid=function(){return Date.now().toString(36)+Math.random().
toString(36).slice(2,7)};var fd=function(s){var p=String(s).split("-");return p[2]+"/"+p[1]+"/"+p[0]};var pct=function(v){return(v>=0?"+":"")+v.toFixed(1).replace(
".",",")+"%"};var toast=function(m,t){try{showToast(m,t)}catch(e){}};function D(){var p=appState.pro=appState.pro||{},f=p.fx=p.fx||{};if(!f.nw||typeof f.nw!=="o\
bject"||Array.isArray(f.nw))f.nw={};["debts","assets","plan","ops"].forEach(function(k){if(!Array.isArray(f[k]))f[k]=[]});if(!f.prices||typeof f.prices!=="objec\
t")f.prices={};return f}function save(){try{saveData()}catch(e){}}function flows(){return(appState.transactions||[]).filter(function(t){return t&&(t.type==="inc\
ome"||t.type==="expense")})}function sgn(t){return t.type==="income"?N(t.amount):-N(t.amount)}function cash(cut){var A=appState.accounts||[],ids={};if(!A.length)
return flows().reduce(function(s,t){return t.date<=cut?s+sgn(t):s},0);A.forEach(function(a){ids[a.id]=N(a.initial)});flows().forEach(function(t){if(t.date<=cut&&
ids[t.account]!==void 0)ids[t.account]+=sgn(t)});(appState.transfers||[]).forEach(function(f){if(String(f.date)<=cut){if(ids[f.to]!==void 0)ids[f.to]+=N(f.amount);
if(ids[f.from]!==void 0)ids[f.from]-=N(f.amount)}});return Object.keys(ids).reduce(function(s,k){return s+ids[k]},0)}function piggy(cut){if(!cut)return(appState.
piggybanks||[]).reduce(function(s,p){return s+N(p.amount)},0);return(appState.piggyLogs||[]).reduce(function(s,l){if(!l.date||l.date>cut)return s;var a=N(l.amount);
return/deposit|transfer_in/.test(l.type)?s+a:/withdraw|transfer_out/.test(l.type)?s-a:s},0)}var COINS=[["BTC","bitcoin","Bitcoin"],["ETH","ethereum","Ethereum"],
["SOL","solana","Solana"],["BNB","binancecoin","BNB"],["XRP","ripple","XRP"],["ADA","cardano","Cardano"],["DOGE","dogecoin","Dogecoin"],["USDT","tether","Tether"],
["USDC","usd-coin","USD Coin"],["LTC","litecoin","Litecoin"],["AVAX","avalanche-2","Avalanche"],["DOT","polkadot","Polkadot"],["LINK","chainlink","Chainlink"],[
"TRX","tron","TRON"],["TON","the-open-network","Toncoin"]];var PAL=["#0A84FF","#30D158","#FF9F0A","#BF5AF2","#FF453A","#64D2FF","#FFD60A","#FF375F"];function usdbrl(){
var x=D().fx;return x&&N(x.r)>0?N(x.r):0}function pos(){var m={};D().ops.slice().sort(function(a,b){return String(a.date).localeCompare(String(b.date))}).forEach(
function(o){var c=m[o.coin]=m[o.coin]||{id:o.coin,sym:o.sym,qty:0,cu:0,cb:0,ru:0,rb:0};var q=N(o.qty),tu=N(o.tu),tb=tu*(N(o.rate)||usdbrl());if(o.type==="buy"){
c.qty+=q;c.cu+=tu;c.cb+=tb}else{var s=Math.min(q,c.qty),f=q>0?s/q:0,au=c.qty>0?c.cu/c.qty:0,ab=c.qty>0?c.cb/c.qty:0;c.ru+=tu*f-au*s;c.rb+=tb*f-ab*s;c.cu-=au*s;c.
cb-=ab*s;c.qty-=s}if(c.qty<1e-10){c.qty=0;c.cu=0;c.cb=0}});return Object.keys(m).map(function(k){return m[k]})}function price(id){var p=D().prices[id];return p&&
N(p.usd)>0?N(p.usd):0}function cryptoTotals(){var vu=0,cu=0,cb=0,ok=true,r=usdbrl();pos().forEach(function(p){if(p.qty<=0)return;cu+=p.cu;cb+=p.cb;var pr=price(
p.id);if(pr)vu+=p.qty*pr;else{ok=false;vu+=p.cu}});return{vu,vb:r?vu*r:cu>0?cb*vu/cu:0,cu,cb,priced:ok,r}}var busy=false,lastErr=false;function fetchPrices(force){
var f=D(),ids=pos().filter(function(p){return p.qty>0}).map(function(p){return p.id});if(!ids.length||busy)return Promise.resolve(false);if(!force&&f.fx&&Date.now()-
N(f.fx.ts)<3e5&&ids.every(function(i){return f.prices[i]&&Date.now()-N(f.prices[i].ts)<3e5}))return Promise.resolve(false);busy=true;var q=ids.indexOf("tether")>
-1?ids:ids.concat("tether");return fetch("https://api.coingecko.com/api/v3/simple/price?ids="+encodeURIComponent(q.join(","))+"&vs_currencies=usd,brl&include_24\
hr_change=true").then(function(r){if(!r.ok)throw new Error(r.status);return r.json()}).then(function(j){ids.forEach(function(i){if(j[i]&&N(j[i].usd)>0)f.prices[i]=
{usd:N(j[i].usd),chg:N(j[i].usd_24h_change),ts:Date.now()}});if(j.tether&&N(j.tether.usd)>0&&N(j.tether.brl)>0)f.fx={r:N(j.tether.brl)/N(j.tether.usd),ts:Date.now()};
lastErr=false;save();busy=false;return true}).catch(function(){busy=false;lastErr=true;return false})}function totals(){var f=D(),c=cash(today()),g=piggy(),k=cryptoTotals().
vb;var b=f.assets.reduce(function(s,a){return s+N(a.value)},0),p=f.debts.reduce(function(s,d){return s+N(d.balance)},0);return{c,g,k,b,p,a:c+g+k+b,l:c+g+k+b-p}}
function take(){var f=D(),t=totals(),k=today(),o=f.nw[k],r=function(v){return Math.round(v*100)/100};var n={c:r(t.c),g:r(t.g),k:r(t.k),b:r(t.b),p:r(t.p)};if(o&&
["c","g","k","b","p"].every(function(x){return o[x]===n[x]}))return;f.nw[k]=n;save()}function series(months){var f=D(),keys=Object.keys(f.nw).sort(),pts=[],first=keys[0]||
today();var ds=flows().map(function(t){return t.date}).concat((appState.piggyLogs||[]).map(function(l){return l.date})).filter(Boolean).sort();if(ds.length){var now=new Date,
minM=now.getFullYear()*12+now.getMonth()-35,idx=Math.max(+ds[0].slice(0,4)*12+(+ds[0].slice(5,7)-1),minM);for(;;idx++){var e=iso(new Date(Math.floor(idx/12),idx%
12+1,0));if(e>=first||e>=today())break;pts.push({d:e,v:cash(e)+piggy(e),rec:1})}}keys.forEach(function(k){var s=f.nw[k];pts.push({d:k,v:N(s.c)+N(s.g)+N(s.k)+N(s.
b)-N(s.p)})});if(months){var lim=iso(new Date(new Date().getFullYear(),new Date().getMonth()-months,new Date().getDate()));pts=pts.filter(function(p){return p.d>=
lim})}return pts}function line(pts,zero){if(pts.length<2)return'<div class="nb-mut" style="padding:1rem 0;font-size:.75rem">O histórico começa a ser guardado ho\
je. Volte nos próximos dias para ver a evolução.</div>';var W=640,H=170,P=8,vs=pts.map(function(p){return p.v}),mn=Math.min.apply(null,zero?vs.concat(0):vs),
mx=Math.max.apply(null,zero?vs.concat(0):vs);if(mx===mn){mx+=1;mn-=1}var x=function(i){return P+i*(W-2*P)/(pts.length-1)},y=function(v){return H-P-(v-mn)*(H-2*P)/
(mx-mn)};var pt=function(i){return x(i).toFixed(1)+","+y(pts[i].v).toFixed(1)};var split=pts.reduce(function(a,p,i){return p.rec?i:a},-1),solid=[],dash=[];pts.forEach(
function(p,i){if(i<=split+1&&split>=0)dash.push(pt(i));if(i>=split+1)solid.push(pt(i))});var area=solid.join(" ")+" "+x(pts.length-1).toFixed(1)+","+(H-P)+" "+x(
split+1).toFixed(1)+","+(H-P);var s='<svg viewBox="0 0 '+W+" "+H+'" preserveAspectRatio="none" style="width:100%;height:170px;display:block">';if(zero&&mn<0)s+=
'<line x1="0" x2="'+W+'" y1="'+y(0).toFixed(1)+'" y2="'+y(0).toFixed(1)+'" stroke="var(--chart-out)" stroke-dasharray="4 4" stroke-width="1" vector-effect="non-\
scaling-stroke"/>';s+='<polygon points="'+area+'" fill="var(--brand)" fill-opacity=".12"/>';if(dash.length>1)s+='<polyline points="'+dash.join(" ")+'" fill="non\
e" stroke="var(--brand)" stroke-width="2" stroke-dasharray="5 4" stroke-opacity=".7" vector-effect="non-scaling-stroke"/>';s+='<polyline points="'+solid.join(" ")+
'" fill="none" stroke="var(--brand)" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>';return s+'<div class="nb-mut nx-char\
t-range"><span>'+fd(pts[0].d)+"</span><span>mín "+M(mn)+" · máx "+M(mx)+"</span><span>"+fd(pts[pts.length-1].d)+"</span></div>"}var RNG=12;function pills(items,cur,fn){
return'<div class="nb-tabs">'+items.map(function(x){return'<button class="'+(x[0]===cur?"on":"")+'" onclick="FX.'+fn+"("+x[0]+')">'+x[1]+"</button>"}).join("")+
"</div>"}function btn(label,fn,extra){return'<button class="nb-b" onclick="'+fn+'" '+(extra||"")+">"+label+"</button>"}var tile=function(ic,lb,v,sub){return'<di\
v class="ac-tile"><div class="ac-lbl"><span>'+lb+'</span><span class="ac-ico"><i class="fa-solid '+ic+'"></i></span></div><div class="ac-big">'+v+'</div><div cl\
ass="ac-sub">'+(sub||"&nbsp;")+"</div></div>"};var pnl=function(t,s,body,right){return'<div class="ac-panel"><div class="ac-head"><div><div class="ac-h">'+t+"</\
div>"+(s?'<div class="ac-hs">'+s+"</div>":"")+"</div>"+(right||"")+"</div>"+body+"</div>"};var fi=function(id,lb,type,extra,cls){return'<label class="fx-f'+(cls?
" "+cls:"")+'"><span>'+lb+'</span><input id="'+id+'" class="nb-in"'+(type?' type="'+type+'"':"")+(extra||"")+"></label>"};var ib=function(fn,ic,ttl,d){return'<b\
utton type="button" class="ac-ib'+(d?" d":"")+'" onclick="'+fn+'" title="'+ttl+'" aria-label="'+ttl+'"><i class="fa-solid '+ic+'"></i></button>'};var chip=function(cls,ic,html){
return'<span class="'+cls+'"><i class="fa-solid '+ic+'"></i>'+html+"</span>"};var hb=function(ic,lb,fn){return'<button type="button" onclick="'+fn+'"><i class="\
fa-solid '+ic+'"></i>'+lb+"</button>"};var hero=function(lb,v,sub,chips,acts){return'<div class="ac-hero"><div class="ac-hero-top"><div><div class="ac-hero-l">'+
lb+'</div><div class="ac-hero-v">'+v+'</div><div class="ac-hero-s">'+sub+"</div></div>"+(acts?'<div class="ac-hero-act">'+acts+"</div>":"")+"</div>"+(chips?'<di\
v class="ac-hero-chips">'+chips+"</div>":"")+"</div>"};var btnp=function(label,fn){return'<button type="button" class="ac-btn" onclick="'+fn+'">'+label+"</butto\
n>"};function tblBA(arr,k,fld,none,head){if(!arr.length)return'<div class="ac-empty">'+none+"</div>";var sum=arr.reduce(function(s,x){return s+N(x[fld])},0);return'\
<div class="fx-wrap"><table class="ac-tbl"><thead><tr><th>Nome</th><th class="r">'+head+'</th><th class="r"></th></tr></thead><tbody>'+arr.map(function(x,i){return"\
<tr><td><b>"+X(x.name)+"</b>"+(k==="debts"&&N(x.pay)>0?'<div class="nb-mut" style="font-size:.68rem;margin-top:.1rem">'+debtInfo(x)+"</div>":"")+'</td><td class\
="r">'+M(N(x[fld]))+'</td><td class="r">'+ib("FX.upd('"+k+"',"+i+")","fa-pen","Atualizar valor")+ib("FX.del('"+k+"',"+i+")","fa-trash","Remover",1)+"</td></tr>"}).
join("")+'</tbody><tfoot><tr><td><b>Total</b></td><td class="r"><b>'+M(sum)+"</b></td><td></td></tr></tfoot></table></div>"}function renderNW(el,fromCloud=false){
if(!fromCloud)take();var f=D(),t=totals(),pts=series(RNG),all=series(0),real=all.filter(function(p){return!p.rec});var lim=iso(new Date(Date.now()-30*864e5)),old=all.
filter(function(p){return p.d<=lim}),diff=old.length?t.l-old[old.length-1].v:null;var comp=[["Contas",t.c],["Cofrinhos",t.g],["Cripto",t.k],["Bens",t.b]],pc=comp.
filter(function(x){return x[1]>0}),tot=pc.reduce(function(s,x){return s+x[1]},0)||1;var bar=pc.length?'<div class="fx-bar">'+pc.map(function(x){return'<div titl\
e="'+x[0]+'" style="width:'+x[1]/tot*100+"%;background:"+PAL[comp.indexOf(x)]+'"></div>'}).join("")+"</div>":"";var legend=comp.map(function(x,i){return'<div cl\
ass="ac-lg"><span class="ac-dot" style="background:'+PAL[i]+'"></span><span class="ac-ln">'+x[0]+'</span><span class="v">'+M(x[1])+"</span><b>"+(x[1]>0?Math.round(
x[1]/tot*100):0)+"%</b></div>"}).join("");var goal=N(f.goal),gp=0,left=0,eta="";if(goal>0){gp=Math.max(0,Math.min(100,t.l/goal*100));left=goal-t.l;if(left<=0)eta=
'<span class="nb-pos">Meta atingida 🎉</span>';else if(real.length>=2&&(new Date(real[real.length-1].d)-new Date(real[0].d))/864e5>=25){var rate=(real[real.length-
1].v-real[0].v)/((new Date(real[real.length-1].d)-new Date(real[0].d))/864e5)*30;if(rate>0){var mo=Math.ceil(left/rate),dt=new Date;dt.setMonth(dt.getMonth()+mo);
eta="No ritmo atual ("+C(rate)+"/mês): cerca de "+mo+(mo===1?" mês":" meses")+" ("+pad(dt.getMonth()+1)+"/"+dt.getFullYear()+")"}else eta='<span class="nb-neg\
">No ritmo atual o patrimônio não está crescendo.</span>'}else eta='<span class="nb-mut">A estimativa de prazo aparece após 30 dias de histórico.</span>'}var mm={},
mr={};all.forEach(function(p){mm[p.d.slice(0,7)]=p.v;mr[p.d.slice(0,7)]=p.rec});var ks=Object.keys(mm).sort().slice(-7),mrows=ks.slice(1).map(function(k,i){var d=mm[k]-
mm[ks[i]];return"<tr><td>"+k.slice(5)+"/"+k.slice(0,4)+(mr[k]?" *":"")+'</td><td class="r">'+M(mm[k])+'</td><td class="r">'+C(d)+"</td></tr>"}).reverse().join("");
var dr=t.a>0?t.p/t.a*100:0,K=cryptoTotals();var chips=(diff==null?chip("","fa-clock","Variação após 30 dias de histórico"):chip(diff>=0?"up":"dn","fa-arrow-\
trend-"+(diff>=0?"up":"down"),"Últimos 30 dias <b>"+(diff>=0?"+":"−")+M(Math.abs(diff))+"</b>"))+(goal>0?chip("","fa-bullseye","Meta "+gp.toFixed(0)+"%"):"")+
(t.p>0?chip("","fa-scale-unbalanced","Dívidas "+dr.toFixed(0)+"% dos ativos"):"");var head='<div class="fx-stack">'+hero("Patrimônio líquido",M(t.l),"Ativos "+
M(t.a)+" · Passivos "+M(t.p),chips,"")+'<div class="ac-tiles">'+tile("fa-arrow-trend-up","Ativos",M(t.a),"Contas, cofrinhos, cripto e bens")+tile("fa-file-invo\
ice-dollar","Passivos",'<span class="'+(t.p>0?"nb-neg":"")+'">'+M(t.p)+"</span>",t.p>0?dr.toFixed(0)+"% dos ativos":"Nenhuma dívida")+tile("fa-house","Bens",M(
t.b),f.assets.length+(f.assets.length===1?" item":" itens"))+tile("fa-bitcoin-sign","Cripto",M(t.k),UM(K.vu))+"</div></div>";var evo=pnl("Evolução do patrimônio\
 líquido","Tracejado: reconstruído pelos lançamentos (contas e cofrinhos). Linha contínua: inclui bens, cripto e dívidas.",line(pts,true),pills([[3,"3m"],[
6,"6m"],[12,"12m"],[0,"Tudo"]],RNG,"rng"));var comp3='<div class="fx-g3">'+pnl("Composição dos ativos","Onde está o seu patrimônio",bar+'<div style="margin-\
top:.6rem">'+legend+"</div>")+pnl("Meta de patrimônio","Quanto você quer juntar",'<div class="fx-form">'+fi("fxGo","Valor da meta (R$)","text",' inputmode="de\
cimal" value="'+(goal>0?String(goal).replace(".",","):"")+'"')+btnp("Salvar meta","FX.setGoal()")+"</div>"+(goal>0?'<div style="margin-top:.9rem;font-size:.8rem\
">'+M(t.l)+" de "+M(goal)+" · faltam "+M(Math.max(0,left))+'</div><div class="ac-share"><i style="width:'+gp+'%;--ac:#30D158"></i></div><div class="ac-sharel">\
<span>'+gp.toFixed(0)+'% concluído</span></div><div class="ac-sub" style="margin-top:.5rem">'+eta+"</div>":'<div class="ac-empty">Defina uma meta para acompanh\
ar o progresso.</div>'))+pnl("Últimos meses","Patrimônio ao fim de cada mês",mrows?'<div class="fx-wrap"><table class="ac-tbl"><thead><tr><th>Mês</th><th cla\
ss="r">Patrimônio</th><th class="r">Variação</th></tr></thead><tbody>'+mrows+'</tbody></table></div><div class="ac-hs" style="margin-top:.5rem">* mês reconst\
ruído, sem bens, cripto e dívidas</div>':'<div class="ac-empty">Ainda sem meses suficientes.</div>')+"</div>";var bd='<div class="fx-g2">'+pnl("Bens","Imóvel,\
 veículo, investimentos fora do app",tblBA(f.assets,"assets","value","Nenhum bem cadastrado.","Valor")+'<div class="fx-form" style="margin-top:.9rem">'+fi("fxA\
n","Nome do bem","",' placeholder="Ex: Apartamento"')+fi("fxAv","Valor (R$)","text",' inputmode="decimal"')+btnp("Adicionar bem","FX.addAsset()")+"</div>")+pnl(
"Dívidas e financiamentos","Saldo devedor, juros e parcela",tblBA(f.debts,"debts","balance","Nenhuma dívida cadastrada.","Saldo devedor")+'<div class="fx-form\
" style="margin-top:.9rem">'+fi("fxDn","Nome","",' placeholder="Ex: Financiamento"')+fi("fxDb","Saldo devedor (R$)","text",' inputmode="decimal"')+fi("fxDr","Ju\
ros (% ao mês)","text",' inputmode="decimal"')+fi("fxDp","Parcela mensal (R$)","text",' inputmode="decimal"')+btnp("Adicionar dívida","FX.addDebt()")+"</div>")+
"</div>";el.innerHTML=head+evo+comp3+bd;if(window.ffNwSplit)ffNwSplit(el)}function debtInfo(d){var rem=N(d.balance),pay=N(d.pay),r=N(d.rate)/100,n=0,tot=0;if(!(rem>
0)||!(pay>0))return"";if(pay<=rem*r)return"a parcela não cobre os juros";while(rem>0&&n<1200){var i=rem*r;tot+=i;rem=rem+i-Math.min(pay,rem+i);n++}return"quita\
 em "+n+(n===1?" mês":" meses")+(tot>0?" · juros ≈ "+formatCurr(tot):"")}var CH={id:"",sym:"",days:7,mode:"c"},OH={},chn=0;function chartCoins(){var seen={},
out=[];pos().filter(function(p){return p.qty>0}).map(function(p){return[p.sym,p.id]}).concat(COINS.map(function(c){return[c[0],c[1]]})).forEach(function(x){if(!seen[x[1]]){
seen[x[1]]=1;out.push(x)}});return out}function ohlc(id,days){var k=id+"|"+days,c=OH[k];if(c&&Date.now()-c.ts<12e4)return Promise.resolve(c.d);return fetch("htt\
ps://api.coingecko.com/api/v3/coins/"+encodeURIComponent(id)+"/ohlc?vs_currency=usd&days="+days).then(function(r){if(!r.ok)throw new Error(r.status);return r.json()}).
then(function(a){if(!Array.isArray(a))throw new Error("x");OH[k]={ts:Date.now(),d:a};return a})}var fa=function(v){return N(v).toLocaleString("pt-BR",{minimumFractionDigits:v>=
1?2:0,maximumFractionDigits:v>=1e3?2:v>=1?2:6})};var tl=function(ts,days){var d=new Date(ts);return days<=1?pad(d.getHours())+":"+pad(d.getMinutes()):pad(d.getDate())+
"/"+pad(d.getMonth()+1)+(days>=90?"/"+String(d.getFullYear()).slice(2):"")};var tfu=function(ts){var d=new Date(ts);return pad(d.getDate())+"/"+pad(d.getMonth()+
1)+"/"+d.getFullYear()+" "+pad(d.getHours())+":"+pad(d.getMinutes())};function chartCtl(){var cs=chartCoins(),dd=[[1,"24h"],[7,"7d"],[30,"30d"],[90,"90d"],[365,
"1a"]];return`<div style="display:flex;gap:.5rem;flex-wrap:wrap;align-items:center;margin-bottom:.6rem"><select class="nb-in" onchange="FX.chart({id:this.value.\
split('|')[0],sym:this.value.split('|')[1]})">`+cs.map(function(c){return'<option value="'+X(c[1])+"|"+X(c[0])+'"'+(c[1]===CH.id?" selected":"")+">"+X(c[0])+"/U\
SD</option>"}).join("")+'</select><div class="nb-tabs">'+dd.map(function(x){return'<button class="'+(x[0]===CH.days?"on":"")+'" onclick="FX.chart({days:'+x[0]+'\
})">'+x[1]+"</button>"}).join("")+'</div><div class="nb-tabs"><button class="'+(CH.mode==="c"?"on":"")+`" onclick="FX.chart({mode:'c'})">Velas</button><button c\
lass="`+(CH.mode==="l"?"on":"")+`" onclick="FX.chart({mode:'l'})">Linha</button></div></div>`}function drawChart(){var box=$("fxChart");if(!box)return;if(!CH.id){
var cs=chartCoins();CH.id=cs[0][1];CH.sym=cs[0][0]}var key=++chn,c=OH[CH.id+"|"+CH.days],fresh=c&&Date.now()-c.ts<12e4;box.innerHTML=chartCtl()+'<div id="fxChBo\
dy">'+(fresh?"":'<div class="nb-mut" style="padding:2.5rem 0;text-align:center;font-size:.8rem">Carregando gráfico…</div>')+"</div>";ohlc(CH.id,CH.days).then(
function(d){if(key===chn&&$("fxChBody"))paint($("fxChBody"),d)}).catch(function(){if(key===chn&&$("fxChBody"))$("fxChBody").innerHTML='<div class="nb-mut" style\
="padding:1.5rem 0;text-align:center;font-size:.8rem">Não consegui carregar o gráfico (sem internet ou limite da API).<br><br>'+btn("Tentar de novo","FX.chart\
({})")+"</div>"})}function paint(body,d){if(!d||d.length<2){body.innerHTML='<div class="nb-mut" style="padding:1.5rem 0;text-align:center;font-size:.8rem">Sem d\
ados para este período.</div>';return}var n=d.length,W=Math.max(300,Math.floor(body.clientWidth)||600),H=W<520?270:380,L=6,R=64,T=10,B=22,pw=W-L-R,ph=H-T-B,line2=CH.
mode==="l";var hi=Math.max.apply(null,d.map(function(c){return line2?c[4]:c[2]})),lo=Math.min.apply(null,d.map(function(c){return line2?c[4]:c[3]}));var pd=(hi-
lo)*.07||hi*.01;hi+=pd;lo-=pd;var x=function(i2){return L+(i2+.5)*pw/n},y=function(v2){return T+(hi-v2)*ph/(hi-lo)};var last=d[n-1][4],first=d[0][1],chg=(last/first-
1)*100,hh=Math.max.apply(null,d.map(function(c){return c[2]})),ll=Math.min.apply(null,d.map(function(c){return c[3]}));var up=last>=first,col=up?"#30D158":"#FF4\
53A",g="";for(var k=0;k<=4;k++){var v=hi-k*(hi-lo)/4,yy=y(v);g+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+yy+'" y2="'+yy+'" style="stroke:rgb(var(--c-border))" str\
oke-width="1" opacity=".6"/><text x="'+(W-R+5)+'" y="'+(yy+3)+'" font-size="10" fill="currentColor" opacity=".65">'+fa(v)+"</text>"}for(var q=0;q<5;q++){var i=Math.
round(q*(n-1)/4);g+='<text x="'+Math.min(Math.max(x(i),22),W-R-20)+'" y="'+(H-6)+'" font-size="10" text-anchor="middle" fill="currentColor" opacity=".65">'+tl(d[i][0],
CH.days)+"</text>"}if(line2){var pts=d.map(function(c,i2){return x(i2).toFixed(1)+","+y(c[4]).toFixed(1)}).join(" ");g+='<polygon points="'+pts+" "+x(n-1).toFixed(
1)+","+(H-B)+" "+x(0).toFixed(1)+","+(H-B)+'" fill="'+col+'" fill-opacity=".12"/><polyline points="'+pts+'" fill="none" stroke="'+col+'" stroke-width="2" stroke\
-linejoin="round"/>'}else{var bw=Math.max(1,Math.min(14,pw/n*.7));d.forEach(function(c,i2){var u=c[4]>=c[1],cc=u?"#30D158":"#FF453A",yo=y(c[1]),yc=y(c[4]);g+='<\
line x1="'+x(i2)+'" x2="'+x(i2)+'" y1="'+y(c[2])+'" y2="'+y(c[3])+'" stroke="'+cc+'" stroke-width="1"/><rect x="'+(x(i2)-bw/2)+'" y="'+Math.min(yo,yc)+'" width=\
"'+bw+'" height="'+Math.max(1,Math.abs(yo-yc))+'" fill="'+cc+'"/>'})}var P=pos().filter(function(z){return z.id===CH.id&&z.qty>0})[0],avg=P?P.cu/P.qty:0;if(avg>
lo&&avg<hi)g+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+y(avg)+'" y2="'+y(avg)+'" stroke="var(--brand)" stroke-dasharray="5 4" stroke-width="1.2"/><rect x="'+(W-R)+
'" y="'+(y(avg)-8)+'" width="'+R+'" height="16" fill="var(--brand)"/><text x="'+(W-R+4)+'" y="'+(y(avg)+4)+'" font-size="10" fill="var(--mint-ink)">PM '+fa(avg)+
"</text>";g+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+y(last)+'" y2="'+y(last)+'" stroke="'+col+'" stroke-dasharray="2 3" stroke-width="1"/><rect x="'+(W-R)+'" y=\
"'+(y(last)-8)+'" width="'+R+'" height="16" fill="'+col+'"/><text x="'+(W-R+4)+'" y="'+(y(last)+4)+'" font-size="10" fill="#000" font-weight="700">'+fa(last)+"<\
/text>";var step=(d[n-1][0]-d[0][0])/(n-1||1);D().ops.filter(function(o){return o.coin===CH.id}).forEach(function(o){var ts=new Date(o.date+"T12:00:00").getTime();
if(ts<d[0][0]-step||ts>d[n-1][0]+step)return;var i2=Math.min(n-1,Math.max(0,Math.round((ts-d[0][0])/step))),yy2=Math.min(H-B-4,Math.max(T+4,y(N(o.px)))),b=o.type===
"buy",cx=x(i2);g+='<polygon points="'+(b?cx+","+(yy2-6)+" "+(cx-6)+","+(yy2+5)+" "+(cx+6)+","+(yy2+5):cx+","+(yy2+6)+" "+(cx-6)+","+(yy2-5)+" "+(cx+6)+","+(yy2-
5))+'" fill="'+(b?"#0A84FF":"#BF5AF2")+'" stroke="#fff" stroke-width="1"><title>'+(b?"Compra":"Venda")+" "+fd(o.date)+" a US$ "+fa(N(o.px))+"</title></polygon>"});
g+='<line id="fxVx" y1="'+T+'" y2="'+(H-B)+'" stroke="currentColor" opacity=".45" stroke-dasharray="3 3" style="display:none"/><line id="fxHy" x1="'+L+'" x2="'+
(W-R)+'" stroke="currentColor" opacity=".45" stroke-dasharray="3 3" style="display:none"/><rect id="fxOv" x="'+L+'" y="'+T+'" width="'+pw+'" height="'+ph+'" fil\
l="transparent"/>';var pr=price(CH.id)||last,pos1=P?'<span class="nb-mut">Sua posição: '+P.qty.toLocaleString("pt-BR",{maximumFractionDigits:8})+" "+X(P.sym)+
" · PM "+UP(avg)+' · </span><span class="'+(pr>=avg?"nb-pos":"nb-neg")+'">'+pct((pr/avg-1)*100)+"</span>":"";body.innerHTML='<div style="display:flex;gap:1rem\
;flex-wrap:wrap;align-items:baseline;margin-bottom:.3rem"><b style="font-size:1.3rem">'+UP(pr)+'</b><span class="'+(chg<0?"nb-neg":"nb-pos")+'" style="font-size\
:.85rem">'+pct(chg)+' no período</span><span class="nb-mut" style="font-size:.72rem">Máx '+UP(hh)+" · Mín "+UP(ll)+'</span></div><div style="font-size:.72re\
m;margin-bottom:.3rem">'+pos1+'</div><div id="fxTip" class="nb-mut" style="font-size:.7rem;min-height:1rem;margin-bottom:.2rem">Passe o mouse ou o dedo sobre o \
gráfico</div><svg viewBox="0 0 '+W+" "+H+'" width="100%" style="display:block;color:rgb(var(--c-text));touch-action:pan-y;user-select:none">'+g+'</svg><div cla\
ss="nb-mut" style="font-size:.66rem;margin-top:.3rem">Dados de mercado: CoinGecko (USD). Linha amarela: seu preço médio. ▲ azul: compra · ▼ roxo: venda.</div>';
var ov=$("fxOv"),vx=$("fxVx"),hy=$("fxHy"),tip=$("fxTip"),svg=body.querySelector("svg");var mv=function(e){var r=svg.getBoundingClientRect(),px=(e.clientX-r.left)*
W/r.width,i2=Math.min(n-1,Math.max(0,Math.floor((px-L)/(pw/n)))),c=d[i2];vx.setAttribute("x1",x(i2));vx.setAttribute("x2",x(i2));vx.style.display="";hy.setAttribute(
"y1",y(c[4]));hy.setAttribute("y2",y(c[4]));hy.style.display="";tip.innerHTML=tfu(c[0])+" · A "+fa(c[1])+" · M "+fa(c[2])+" · m "+fa(c[3])+" · F "+fa(c[4])+
' <span class="'+(c[4]>=c[1]?"nb-pos":"nb-neg")+'">'+pct((c[4]/c[1]-1)*100)+"</span>"};ov.addEventListener("pointermove",mv);ov.addEventListener("pointerdown",mv);
ov.addEventListener("pointerleave",function(){vx.style.display="none";hy.style.display="none";tip.textContent="Passe o mouse ou o dedo sobre o gráfico"})}var rzT;
window.addEventListener("resize",function(){clearTimeout(rzT);rzT=setTimeout(function(){if(CUR==="fxcr"&&$("fxChBody"))drawChart()},250)});function renderCR(el,fromCloud=false){
var f=D(),all=pos(),ps=all.filter(function(p){return p.qty>0}),T=cryptoTotals(),r=T.r;var resU=T.vu-T.cu,resB=T.vb-T.cb,ru=all.reduce(function(s,p){return s+p.ru},
0),rb=all.reduce(function(s,p){return s+p.rb},0);var ts=ps.reduce(function(m,p){var x=f.prices[p.id];return x?Math.max(m,N(x.ts)):m},0);var st=!ps.length?"Regis\
tre sua primeira compra para ver a carteira":(ts?"Preços atualizados há "+Math.max(0,Math.round((Date.now()-ts)/6e4))+" min (CoinGecko, em dólar)":"Sem preço\
s ainda")+(lastErr?' · <span class="nb-neg">falha ao atualizar, usando o último preço salvo</span>':"")+(T.priced?"":' · <span class="nb-neg">moeda sem preço\
, contada pelo custo</span>');var vOf=function(p){return price(p.id)?p.qty*price(p.id):p.cu};var tot=ps.reduce(function(s,p){return s+vOf(p)},0)||1;var rc=function(v){
return v<0?"nb-neg":"nb-pos"},sg=function(v){return v<0?"−":"+"};var cname=function(id){for(var i=0;i<COINS.length;i++)if(COINS[i][1]===id)return COINS[i][2];
return""};var fq=function(v){return N(v).toLocaleString("pt-BR",{maximumFractionDigits:8})};var bar=ps.length?'<div class="fx-bar">'+ps.map(function(p,i){return'\
<div title="'+X(p.sym)+'" style="width:'+vOf(p)/tot*100+"%;background:"+PAL[i%PAL.length]+'"></div>'}).join("")+'</div><div class="fx-leg">'+ps.map(function(p,i){
return'<span><i class="ac-dot" style="background:'+PAL[i%PAL.length]+'"></i> '+X(p.sym)+" <b>"+(vOf(p)/tot*100).toFixed(0)+"%</b></span>"}).join("")+"</div>":"";
var table=ps.length?'<div class="fx-wrap"><table class="ac-tbl" style="min-width:40rem"><thead><tr><th>Moeda</th><th class="r">Quantidade</th><th class="r">Preç\
o médio</th><th class="r">Preço atual</th><th class="r">Valor</th><th class="r">Resultado</th><th class="r">24h</th><th class="r"></th></tr></thead><tbody>'+ps.
map(function(p,i){var pr=price(p.id),vu=vOf(p),vb=r?vu*r:p.cu>0?p.cb*vu/p.cu:0,ru1=vu-p.cu,ch=f.prices[p.id]?N(f.prices[p.id].chg):null;return'<tr><td><span cla\
ss="fx-coin" style="background:'+PAL[i%PAL.length]+'">'+X(p.sym).slice(0,4)+"</span> <b>"+X(p.sym)+'</b> <span class="nb-mut">'+X(cname(p.id))+'</span></td><td \
class="r">'+fq(p.qty)+'</td><td class="r">'+UP(p.cu/p.qty)+'</td><td class="r">'+(pr?UP(pr):"—")+'</td><td class="r"><b>'+UM(vu)+'</b><div class="nb-mut" styl\
e="font-size:.68rem">'+M(vb)+'</div></td><td class="r"><span class="'+rc(ru1)+'">'+sg(ru1)+UM(Math.abs(ru1))+'</span><div class="nb-mut" style="font-size:.68rem\
">'+(p.cu>0?pct(ru1/p.cu*100):"")+'</div></td><td class="r">'+(ch==null?"—":'<span class="'+rc(ch)+'">'+pct(ch)+"</span>")+'</td><td class="r">'+ib("FX.setPri\
ce('"+X(p.id)+"')","fa-tag","Definir preço atual manualmente")+"</td></tr>"}).join("")+"</tbody></table></div>":'<div class="ac-empty">Nenhuma posição aberta. \
Registre uma compra abaixo, com o preço em dólar que você pagou: preço médio, resultado e alocação são calculados sozinhos.</div>';var ops=f.ops.slice().
sort(function(a,b){return String(b.date).localeCompare(String(a.date))}).slice(0,15);var opsT=ops.length?'<div class="fx-wrap"><table class="ac-tbl" style="min-\
width:40rem"><thead><tr><th>Data</th><th>Tipo</th><th>Moeda</th><th class="r">Quantidade</th><th class="r">Preço (US$)</th><th class="r">Total</th><th class="r"\
>Dólar (R$)</th><th class="r"></th></tr></thead><tbody>'+ops.map(function(o){return"<tr><td>"+fd(o.date)+'</td><td><span class="nb-tag '+(o.type==="buy"?"nb-po\
s":"nb-neg")+'">'+(o.type==="buy"?"Compra":"Venda")+"</span></td><td><b>"+X(o.sym)+'</b></td><td class="r">'+fq(o.qty)+'</td><td class="r">'+UP(o.px)+'</td><td \
class="r">'+UM(o.tu)+(N(o.fee)>0?'<div class="nb-mut" style="font-size:.68rem">taxa '+UM(o.fee)+"</div>":"")+'</td><td class="r">'+N(o.rate).toLocaleString("pt-\
BR",{minimumFractionDigits:2,maximumFractionDigits:4})+'</td><td class="r">'+ib("FX.delOp('"+o.id+"')","fa-trash","Remover operação",1)+"</td></tr>"}).join("")+
"</tbody></table></div>":'<div class="ac-empty">Nenhuma operação registrada.</div>';var chips=chip(resU>=0?"up":"dn","fa-arrow-trend-"+(resU>=0?"up":"down"),"\
Resultado em aberto <b>"+sg(resU)+UM(Math.abs(resU))+"</b> ("+pct(T.cu>0?resU/T.cu*100:0)+")")+(ru!==0?chip("","fa-check","Realizado <b>"+sg(ru)+UM(Math.abs(ru))+
"</b>"):"")+(ps.length?chip("","fa-clock",ts?"Atualizado há "+Math.max(0,Math.round((Date.now()-ts)/6e4))+" min":"Sem preços"):"");var focus="var e=document.g\
etElementById('fxCq');if(e){e.scrollIntoView({behavior:'smooth',block:'center'});e.focus();}";var head='<div class="fx-stack">'+hero("Carteira cripto",UM(T.vu),
M(T.vb)+(r?" · dólar a R$ "+r.toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:4}):""),chips,(ps.length?hb("fa-rotate","Atualizar preços",
"FX.refresh()"):"")+hb("fa-plus","Nova operação",focus))+'<div class="ac-tiles">'+tile("fa-brazilian-real-sign","Valor em reais",M(T.vb),r?"Cotação do dólar e\
m uso":"Cotação automática do dólar")+tile("fa-wallet","Investido (custo)",UM(T.cu),M(T.cb))+tile("fa-chart-line","Resultado em aberto",'<span class="'+rc(resU)+
'">'+sg(resU)+UM(Math.abs(resU))+"</span>",M(resB)+" · "+pct(T.cu>0?resU/T.cu*100:0))+tile("fa-circle-check","Resultado realizado",'<span class="'+rc(ru)+'">'+
sg(ru)+UM(Math.abs(ru))+"</span>","Vendas · "+M(rb))+"</div></div>";var form=pnl("Registrar operação","Valores em dólar. O preço médio usa custo médio e o dó\
lar da data da operação é aplicado automaticamente.",'<div class="fx-form"><label class="fx-f"><span>Tipo</span><select id="fxCt" class="nb-in"><option value\
="buy">Compra</option><option value="sell">Venda</option></select></label><label class="fx-f"><span>Moeda</span><select id="fxCc" class="nb-in" onchange="FX.coi\
nSel()">'+COINS.map(function(c){return'<option value="'+c[1]+"|"+c[0]+'">'+c[0]+" · "+c[2]+"</option>"}).join("")+'<option value="other">Outra moeda…</option><\
/select></label><div id="fxCo" class="fx-wide" style="display:none;gap:.7rem">'+fi("fxCi","ID no CoinGecko","",' placeholder="ex: pepe"')+fi("fxCs","Símbolo","",
' placeholder="ex: PEPE"')+"</div>"+fi("fxCq","Quantidade","text",' inputmode="decimal"')+fi("fxCp","Preço pago por unidade (US$)","text",' inputmode="decimal"\
 placeholder="USDT/USDC: vazio = 1,00"')+fi("fxCf","Taxa (US$) · opcional","text",' inputmode="decimal"')+fi("fxCd","Data","date",' value="'+today()+'"')+btnp(
"Registrar operação","FX.addOp()")+"</div>");el.innerHTML=head+'<div class="fx-market">'+pnl("Evolução","Histórico de preço das moedas da carteira",'<div \
id="fxChart"></div>')+pnl("Carteira",st,bar+'<div style="margin-top:.8rem">'+table+"</div>",ps.length?btnp('<i class="fa-solid fa-rotate"></i> Atualizar preços',
"FX.refresh()"):"")+"</div>"+form+pnl("Últimas operações","As 15 mais recentes",opsT);drawChart();if(!fromCloud)fixRates()}var RENDER={fxnw:renderNW,fxcr:renderCR},
CUR=null;window.addEventListener("nexus:refresh-view",({detail})=>{if(CUR&&detail==="tab-"+CUR)draw(CUR,true)});function draw(id,fromCloud=false){var el=$("nb-"+
id);if(!el)return;try{RENDER[id](el,fromCloud)}catch(e){console.error(e);el.innerHTML='<div class="nb-card nb-mut">Não consegui montar esta aba.</div>'}}function redraw(){
if(CUR&&RENDER[CUR])draw(CUR)}var need=function(v,m){if(!(v>0)){toast(m,"error");return false}return true};var bad={};function rateOn(d){var f=D(),hh=f.fxh=f.fxh||
{};if(d>=today())return Promise.resolve(usdbrl()||null);if(hh[d]>0)return Promise.resolve(hh[d]);return fetch("https://api.frankfurter.app/"+d+"?from=USD&to=BRL").
then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){var v=j&&j.rates?N(j.rates.BRL):0;if(v>0){hh[d]=v;return v}bad[d]=1;return null}).catch(function(){
bad[d]=1;return null})}var fixing=false;function fixRates(){if(fixing)return;var ds=[];D().ops.forEach(function(o){if(!o.rh&&o.date&&o.date<today()&&!bad[o.date]&&
ds.indexOf(o.date)<0)ds.push(o.date)});if(!ds.length)return;fixing=true;ds.reduce(function(p,d){return p.then(function(){return rateOn(d)})},Promise.resolve()).
then(function(){var hh=D().fxh||{},ch=false;D().ops.forEach(function(o){if(!o.rh&&o.date&&o.date<today()&&hh[o.date]>0){o.rate=hh[o.date];o.rh=1;ch=true}});fixing=
false;if(ch){save();take();redraw()}})}function getUsd(){return fetch("https://api.coingecko.com/api/v3/simple/price?ids=tether&vs_currencies=usd,brl").then(function(r){
if(!r.ok)throw 0;return r.json()}).then(function(j){if(j.tether&&N(j.tether.usd)>0&&N(j.tether.brl)>0){D().fx={r:N(j.tether.brl)/N(j.tether.usd),ts:Date.now()};
save();return true}return false}).catch(function(){return false})}window.FX={rng:function(n){RNG=n;redraw()},chart:function(o){if(o.id){CH.id=o.id;CH.sym=o.sym}
if(o.days)CH.days=o.days;if(o.mode)CH.mode=o.mode;drawChart()},addAsset:function(){var n=$("fxAn").value.trim(),v=pn($("fxAv").value);if(!n)return toast("Inform\
e o nome do bem.","error");if(!need(v,"Informe um valor maior que zero."))return;D().assets.push({id:rid(),name:n.slice(0,40),value:v});save();take();redraw()},
addDebt:function(){var n=$("fxDn").value.trim(),b=pn($("fxDb").value),r=pn($("fxDr").value),p=pn($("fxDp").value);if(!n)return toast("Informe o nome da dívida.",
"error");if(!need(b,"Informe o saldo devedor."))return;D().debts.push({id:rid(),name:n.slice(0,40),balance:b,rate:isFinite(r)&&r>=0?r:0,pay:isFinite(p)&&p>0?p:0});
save();take();redraw()},upd:async function(k,i){var o=D()[k][i];if(!o)return;var f=k==="assets"?"value":"balance",v=pn(await ffInput('Novo valor de "'+o.name+'"\
 (R$):',String(N(o[f])).replace(".",",")));if(!isFinite(v)||v<0)return;o[f]=v;save();take();redraw()},del:async function(k,i){var o=D()[k][i];if(!o||!await ffAsk(
'Remover "'+o.name+'"?'))return;D()[k].splice(i,1);save();take();redraw()},setGoal:function(){var v=pn($("fxGo").value);D().goal=isFinite(v)&&v>0?v:0;save();redraw()},
coinSel:function(){$("fxCo").style.display=$("fxCc").value==="other"?"flex":"none"},addOp:function(){var d0=$("fxCd").value;if(/^\d{4}-\d{2}-\d{2}$/.test(d0)&&d0<
today()&&!(D().fxh&&D().fxh[d0]>0)&&!bad[d0]&&!FX._hist){FX._hist=1;rateOn(d0).then(function(){FX._hist=0;FX.addOp()});return}if(!usdbrl()){getUsd().then(function(ok){
if(ok)FX.addOp();else toast("Não consegui obter a cotação do dólar agora. Tente novamente.","error")});return}var sel=$("fxCc").value,id,sym;if(sel==="other"){
id=$("fxCi").value.trim().toLowerCase().replace(/[^a-z0-9-]/g,"");sym=$("fxCs").value.trim().toUpperCase().slice(0,10);if(!id||!sym)return toast("Informe o ID d\
o CoinGecko e o símbolo.","error")}else{var p=sel.split("|");id=p[0];sym=p[1]}var q=pq($("fxCq").value),px=pn($("fxCp").value),fee=pn($("fxCf").value),rate=0,d=$(
"fxCd").value,t=$("fxCt").value==="sell"?"sell":"buy";if(!(px>0)&&(id==="tether"||id==="usd-coin"))px=1;if(!need(q,"Informe a quantidade."))return;if(!need(px,"\
Informe o preço pago por unidade em dólar."))return;fee=fee>0?fee:0;rate=d<today()&&D().fxh&&D().fxh[d]>0?D().fxh[d]:usdbrl();if(!rate)return toast("Informe a\
 cotação do dólar na operação (R$).","error");if(!/^\d{4}-\d{2}-\d{2}$/.test(d))return toast("Escolha a data.","error");if(t==="sell"){var held=pos().filter(
function(x){return x.id===id}).reduce(function(s,x){return s+x.qty},0);if(q>held+1e-10)return toast("Você tem só "+held.toLocaleString("pt-BR",{maximumFractionDigits:8})+
" "+sym+" para vender.","error")}var tu=t==="buy"?q*px+fee:Math.max(0,q*px-fee);D().ops.push({id:rid(),date:d,type:t,coin:id,sym,qty:q,px,fee,rate,tu});save();take();
redraw();fetchPrices(false).then(function(ok){if(ok){take();redraw()}})},delOp:async function(id){if(!await ffAsk("Remover esta operação?"))return;var f=D();f.
ops=f.ops.filter(function(o){return o.id!==id});save();take();redraw()},setPrice:async function(id){var v=pn(await ffInput("Preço atual por unidade (US$):",""));
if(!(v>0))return;D().prices[id]={usd:v,chg:0,ts:Date.now(),manual:1};save();take();redraw()},setUsd:async function(){var v=pn(await ffInput("Cotação do dólar (R\
$):",""));if(!(v>0))return;D().fx={r:v,ts:Date.now(),manual:1};save();take();redraw()},refresh:function(){fetchPrices(true).then(function(){take();redraw()})}};
var TABS={fxnw:["Patrimônio","fa-scale-balanced","Evolução do patrimônio líquido, metas, bens e dívidas"],fxcr:["Cripto","fa-bitcoin-sign","Carteira em dó\
lar, preço médio e resultado"]};function install(){var nav=document.querySelector("#sidebar nav")||document.querySelector("nav"),main=document.querySelector("\
main");if(!nav||!main||typeof window.switchTab!=="function"||$("nav-fxnw")||!$("tab-settings")||!$("tab-analysis"))return!!$("nav-fxnw");Object.keys(TABS).forEach(
function(id){var t=TABS[id],b=document.createElement("button");b.id="nav-"+id;b.className="nav-btn w-full flex items-center space-x-3 px-4 py-3 rounded-xl font-\
medium text-sm text-gray-400 hover:text-white hover:bg-dark-hover transition-all duration-200";b.setAttribute("onclick","switchTab('"+id+"')");b.innerHTML='<i c\
lass="fa-solid '+t[1]+' w-5 text-center"></i><span>'+t[0]+"</span>";($("ng-2")||nav).appendChild(b);main.insertAdjacentHTML("beforeend",'<section id="tab-'+id+'\
" class="tab-content hidden space-y-6"><div class="nb" id="nb-'+id+'"></div></section>')});var sw=window.switchTab;window.switchTab=function(id){sw.apply(this,arguments);
CUR=TABS[id]?id:null;if(!CUR)return;var mb=$("monthBar");if(mb)mb.style.display="none";$("pageTitle").textContent=TABS[id][0];$("pageSubtitle").textContent=TABS[id][2];
var h=$("pageHeaderLogo");if(h){h.className="w-12 h-12 rounded-2xl border flex items-center justify-center text-xl shadow-lg bg-gold-500/10 text-gold-500 border\
-gold-500/20";h.innerHTML='<i class="fa-solid '+TABS[id][1]+'"></i>'}draw(id);if(id==="fxcr"||id==="fxnw")fetchPrices(false).then(function(ok){if(ok&&CUR===id){
take();draw(id)}})};return true}window.addEventListener("load",install,{once:true})})();;(function(){"use strict";var $=function(i){return document.getElementById(
i)};function bar(items,cur,fn,id){return"<div "+(id?'id="'+id+'" ':"")+'class="nb-tabs ff-sub">'+items.map(function(x){return'<button type="button" class="'+(x[0]===
cur?"on":"")+'" onclick="'+fn+"('"+x[0]+`')">`+x[1]+"</button>"}).join("")+"</div>"}function get(k,d){try{return volatileUI.getItem(k)||d}catch(_){return d}}function put(k,v){
try{volatileUI.setItem(k,v)}catch(_){}}var PIG=[["cof","Cofrinhos"],["metas","Metas e prazos"],["mes","Organização mensal"],["evo","Evolução"]];function pigBlocks(){
var t=$("tab-piggybanks");if(!t)return null;var mes=$("piggyMonthlySummary"),ev=$("piggyEvolutionYearLabel"),g=$("nb-goals");return{head:t.firstElementChild,cof:$(
"piggyGrid"),metas:g&&g.parentElement,mes:mes&&mes.parentElement,evo:ev&&ev.closest(".bg-dark-card")}}window.ffPigView=function(v){put("ff_pig_view",v);var b=pigBlocks();
if(!b)return;["cof","metas","mes","evo"].forEach(function(k){if(b[k])b[k].style.display=k===v?"":"none"});var bx=$("ffPigBar");if(bx)bx.outerHTML=bar(PIG,v,"ffP\
igView","ffPigBar")};function initPig(){var b=pigBlocks();if(!b||!b.head||$("ffPigBar"))return;b.head.insertAdjacentHTML("afterend",bar(PIG,"cof","ffPigView","f\
fPigBar"));ffPigView(get("ff_pig_view","cof"))}var NW=[["res","Resumo e evolução"],["bd","Bens e dívidas"]];function nwApply(el){var bx=el.querySelector(".ff\
-sub"),v=get("ff_nw_view","res");var parts=[].filter.call(el.children,function(x){return x!==bx});if(parts.length<4)return;parts[1].style.display=parts[2].style.
display=v==="res"?"":"none";parts[3].style.display=v==="bd"?"":"none";if(bx)bx.outerHTML=bar(NW,v,"ffNwView")}window.ffNwView=function(v){put("ff_nw_view",v);var el=$(
"nb-fxnw");if(el)nwApply(el)};window.ffNwSplit=function(el){var first=el.firstElementChild;if(!first||el.querySelector(".ff-sub"))return;first.querySelector(".a\
c-hero").insertAdjacentHTML("beforeend",bar(NW,get("ff_nw_view","res"),"ffNwView"));nwApply(el)};if(document.readyState==="loading")document.addEventListener("D\
OMContentLoaded",initPig);else initPig();window.addEventListener("load",initPig)})();;(function(){"use strict";function esc2(s){return String(s).replace(/[&<>"]/g,
function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}function show(o){return new Promise(function(res){var prev=document.activeElement,ov=document.
createElement("div");ov.className="ffd-ov";ov.setAttribute("role","dialog");ov.setAttribute("aria-modal","true");ov.innerHTML='<div class="ffd-box"><div class="\
ffd-t">'+esc2(o.title)+'</div><div class="ffd-m">'+esc2(o.msg).replace(/\n/g,"<br>")+"</div>"+(o.input?'<input class="ffd-in" type="'+(o.pw?"password":"text")+'\
" inputmode="'+o.mode+'" autocomplete="off" value="'+esc2(o.def)+'">':"")+'<div class="ffd-a"><button type="button" class="ffd-b" data-k="0">Cancelar</button><b\
utton type="button" class="ffd-b '+(o.danger?"d":"p")+'" data-k="1">'+esc2(o.ok)+"</button></div></div>";document.body.appendChild(ov);var no=o.input?null:false;
function val(){return o.input?ov.querySelector(".ffd-in").value:true}function close(v){document.removeEventListener("keydown",kd,true);ov.remove();try{if(prev&&
prev.focus)prev.focus()}catch(e){}res(v)}function kd(e){if(e.key==="Escape"){e.preventDefault();e.stopPropagation();close(no)}else if(e.key==="Enter"&&(o.input||
document.activeElement.tagName!=="BUTTON")){e.preventDefault();e.stopPropagation();close(val())}else if(e.key==="Tab"){var f=ov.querySelectorAll("input,button"),
a=document.activeElement;if(e.shiftKey&&a===f[0]){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&a===f[f.length-1]){e.preventDefault();f[0].focus()}}}
ov.addEventListener("click",function(e){if(e.target===ov)return close(no);var k=e.target.closest&&e.target.closest("[data-k]");if(k)close(k.getAttribute("data-k")===
"1"?val():no)});document.addEventListener("keydown",kd,true);setTimeout(function(){var f=ov.querySelector(".ffd-in")||ov.querySelector(".ffd-b.p,.ffd-b.d");if(f){
f.focus();if(f.select)f.select()}},30)})}window.ffAsk=function(msg){var d=/exclu|apag|remov|limpa|esvazi|TODOS|substitu|restaur|redefin/i.test(msg);return show(
{title:d?"Tem certeza?":"Confirmar",msg,ok:"Confirmar",danger:d})};window.ffInput=function(msg,def){var pin=/PIN/.test(msg);return show({title:"Informe",msg,input:true,
pw:pin,mode:pin?"numeric":/R\$|US\$|valor|preço|cotação|meta/i.test(msg)?"decimal":"text",def:def==null?"":def,ok:"Salvar"})}})();;(function(){"use strict";var $=function(i){
return document.getElementById(i)};var E=function(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&q\
uot;","'":"&#39;"}[c]})};var brl=function(n){return Number(n).toLocaleString("pt-BR",{style:"currency",currency:"BRL"})};var dt=function(d){var p=String(d).split(
"-");return p.length===3?p[2]+"/"+p[1]+"/"+p[0]:d};var find=function(id){return appState.transactions.find(function(t){return t.id===id})};var IN2="w-full bg-da\
rk-bg border border-dark-border rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-gold-500";var B="px-3 py-1.5 rounded-lg text-xs font-sem\
ibold border border-dark-border text-gray-300 hover:text-white hover:bg-dark-hover";var SHOW="pend";function save(){saveData();draw();badge()}function pending(){
return appState.transactions.filter(function(t){return t.note&&!t.noteDone})}function badge(){var b=$("nav-obs");if(!b)return;var n=pending().length,s=b.querySelector(
".obs-n");if(!s){s=document.createElement("span");s.className="obs-n ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-400";b.
appendChild(s)}s.textContent=n;s.style.display=n?"":"none"}function row(t){var inc=t.type==="income";return'<div class="rounded-xl border border-dark-border p-3\
 '+(t.noteDone?"opacity-60":"")+'"><div class="flex items-start justify-between gap-3"><div class="min-w-0"><div class="text-sm font-semibold text-white">'+E(t.
desc)+'</div><div class="text-[11px] text-gray-500">'+dt(t.date)+" · "+E(t.category)+'</div></div><div class="text-sm font-bold whitespace-nowrap '+(inc?"text-\
emerald-400":"text-rose-400")+'">'+(inc?"+":"-")+" "+brl(t.amount)+'</div></div><div class="mt-2 text-xs text-gray-300 '+(t.noteDone?"line-through":"")+'"><i cl\
ass="fa-regular fa-note-sticky text-amber-400 mr-1"></i>'+E(t.note)+'</div><div class="mt-2 flex gap-2 flex-wrap"><button class="'+B+`" onclick="ffNoteDone('`+E(
t.id)+`')">`+(t.noteDone?"Reabrir":"✔ Resolvido")+'</button><button class="'+B+`" onclick="ffNoteEdit('`+E(t.id)+`')">Editar</button><button class="`+B+`" onc\
lick="ffNoteDel('`+E(t.id)+`')">Remover nota</button></div></div>`}function draw(){var box=$("nb-obs");if(!box)return;var all=appState.transactions.filter(function(t){
return t.note}).sort(function(a,b){return b.date.localeCompare(a.date)});var list=all.filter(function(t){return SHOW==="pend"?!t.noteDone:SHOW==="done"?t.noteDone:
true});var opts=appState.transactions.slice().sort(function(a,b){return b.date.localeCompare(a.date)}).slice(0,300).map(function(t){return'<option value="'+E(t.
id)+'">'+dt(t.date)+" · "+E(t.desc)+" · "+brl(t.amount)+"</option>"}).join("");var tab=function(k,l){return'<button class="'+B+(SHOW===k?" !text-gold-500 !bor\
der-gold-500/40":"")+`" onclick="ffNoteTab('`+k+`')">`+l+"</button>"};box.innerHTML='<div class="bg-dark-card border border-dark-border rounded-2xl p-5 hx-edito\
r"><h3 class="font-bold text-white text-sm">Nova observação</h3><label>Lançamento<select id="obsTx" class="'+IN2+'">'+(opts||'<option value="">Sem lançamento\
s</option>')+'</select></label><label>Observação<textarea id="obsTxt" rows="3" maxlength="300" class="'+IN2+'" placeholder="Ex.: pedir o comprovante desta com\
pra"></textarea></label><button class="'+B+' !bg-gold-500/10 !text-gold-500" onclick="ffNoteAdd()">Salvar observação</button></div><div class="flex gap-2 flex-w\
rap">'+tab("pend","Pendentes ("+pending().length+")")+tab("done","Resolvidas")+tab("all","Todas")+'</div><div class="space-y-2">'+(list.length?list.map(row).join(
""):'<p class="text-xs text-gray-500">Nenhuma observação aqui.</p>')+"</div>"}window.ffNoteTab=function(k){SHOW=k;draw()};window.ffNoteAdd=function(){var t=find(
$("obsTx").value),v=$("obsTxt").value.trim();if(!t||!v){showToast("Escolha o lançamento e escreva a observação.","error");return}t.note=v;t.noteDone=false;save();
showToast("Observação salva!")};window.ffNoteDone=function(id){var t=find(id);if(t){t.noteDone=!t.noteDone;save()}};window.ffNoteDel=function(id){var t=find(id);
if(t){delete t.note;delete t.noteDone;save()}};window.ffNoteEdit=function(id){var t=find(id);if(!t)return;Promise.resolve(window.ffInput?ffInput("Editar observa\
ção",t.note):prompt("Editar observação",t.note)).then(function(v){if(v==null||v===false)return;v=String(v).trim();if(!v)return;t.note=v.slice(0,300);save()})};
function install(){var nav=document.querySelector("#sidebar nav")||document.querySelector("nav"),main=document.querySelector("main");if(!nav||!main||typeof window.
switchTab!=="function"||!$("tab-settings"))return false;if($("nav-obs"))return true;var b=document.createElement("button");b.id="nav-obs";b.className="nav-btn w\
-full flex items-center space-x-3 px-4 py-3 rounded-xl font-medium text-sm text-gray-400 hover:text-white hover:bg-dark-hover transition-all duration-200";b.setAttribute(
"onclick","switchTab('obs')");b.innerHTML='<i class="fa-regular fa-note-sticky w-5 text-center"></i><span>Observações</span>';($("ng-2")||nav).appendChild(b);
main.insertAdjacentHTML("beforeend",'<section id="tab-obs" class="tab-content hidden space-y-6"><div id="nb-obs" class="space-y-4"></div></section>');var sw=window.
switchTab;window.switchTab=function(id){sw.apply(this,arguments);if(id!=="obs")return;var mb=$("monthBar");if(mb)mb.style.display="none";$("pageTitle").textContent=
"Observações";$("pageSubtitle").textContent="Lembretes e anotações sobre lançamentos";var h=$("pageHeaderLogo");if(h){h.className="w-12 h-12 rounded-2xl bo\
rder flex items-center justify-center text-xl shadow-lg bg-amber-500/10 text-amber-400 border-amber-500/20";h.innerHTML='<i class="fa-regular fa-note-sticky"></\
i>'}draw()};window.addEventListener("nexus:refresh-view",({detail})=>{if(detail==="tab-obs")draw()});var et=window.editTransaction;window.editTransaction=function(id){
et.apply(this,arguments);var m=$("txEditModal"),t=find(id),cat=$("teCat");if(!m||!t||!cat)return;cat.insertAdjacentHTML("afterend",'<input id="teNote" maxlength\
="300" placeholder="Observação (opcional)" class="'+cat.className+'" value="'+E(t.note||"")+'">');m.querySelector("form").addEventListener("submit",function(){
var v=$("teNote").value.trim();if(v){if(v!==t.note)t.noteDone=false;t.note=v}else{delete t.note;delete t.noteDone}setTimeout(function(){saveData();badge()},80)},
true)};badge();return true}window.addEventListener("load",install,{once:true})})();;(function(){"use strict";var $=function(i){return document.getElementById(i)};
var E=function(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};var brl=function(n){
return Number(n).toLocaleString("pt-BR",{style:"currency",currency:"BRL"})};var dt=function(d){var p=String(d).split("-");return p.length===3?p[2]+"/"+p[1]+"/"+
p[0]:d};var find=function(id){return appState.transactions.find(function(t){return t.id===id})};var IN2="w-full bg-dark-bg border border-dark-border rounded-xl \
px-3 py-2 text-xs text-white focus:outline-none focus:border-gold-500";var B="px-3 py-1.5 rounded-lg text-xs font-semibold border border-dark-border text-gray-3\
00 hover:text-white hover:bg-dark-hover";var SHOW="pend";function parse(v,base){v=String(v||"").trim().replace(/^R\$\s*/i,"");if(!v)return NaN;var pct=/%$/.test(
v),n=parseFloat(v.replace("%","").replace(/\./g,"").replace(",","."));if(!isFinite(n)||n<=0)return NaN;var r=pct?base*n/100:n;return Math.min(Math.round(r*100)/
100,base)}function pend(){return appState.transactions.filter(function(t){return t.reimbAmt>0&&!t.reimbDone})}function after(){saveData();try{refreshAll()}catch(e){}
draw();badge()}function badge(){var b=$("nav-reimb");if(!b)return;var n=pend().length,s=b.querySelector(".obs-n");if(!s){s=document.createElement("span");s.className=
"obs-n ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400";b.appendChild(s)}s.textContent=n;s.style.display=n?"":"none"}
var _tg=window.tagsHTML;window.tagsHTML=function(x){var h=_tg?_tg.apply(this,arguments):"",t=x&&x.id&&find(x.id)||x;if(t&&t.note)h+='<div class="mt-1 text-[11px\
] '+(t.noteDone?"text-gray-500 line-through":"text-amber-400")+'"><i class="fa-regular fa-note-sticky mr-1"></i>'+E(t.note)+"</div>";if(t&&t.reimbAmt>0)h+='<div\
 class="mt-1 text-[11px] '+(t.reimbDone?"text-gray-500":"text-emerald-400")+'"><i class="fa-solid fa-rotate-left mr-1"></i>Reembolso '+brl(t.reimbAmt)+(t.reimbDone?
" (recebido)":" a receber")+"</div>";return h};function row(t){var pc=Math.round(t.reimbAmt/t.amount*100);return'<div class="rounded-xl border border-dark-borde\
r p-3 '+(t.reimbDone?"opacity-60":"")+'"><div class="flex items-start justify-between gap-3"><div class="min-w-0"><div class="text-sm font-semibold text-white">'+
E(t.desc)+'</div><div class="text-[11px] text-gray-500">'+dt(t.date)+" · gasto de "+brl(t.amount)+'</div></div><div class="text-right whitespace-nowrap"><div c\
lass="text-sm font-bold text-emerald-400">'+brl(t.reimbAmt)+'</div><div class="text-[11px] text-gray-500">'+pc+"% · custo líquido "+brl(t.amount-t.reimbAmt)+'\
</div></div></div><div class="mt-2 flex gap-2 flex-wrap">'+(t.reimbDone?"":'<button class="'+B+`" onclick="ffRbRecv('`+E(t.id)+`')">✔ Recebi</button>`)+'<butt\
on class="'+B+`" onclick="ffRbEdit('`+E(t.id)+`')">Editar</button><button class="`+B+`" onclick="ffRbDel('`+E(t.id)+`')">Remover</button></div></div>`}function draw(){
var box=$("nb-reimb");if(!box)return;var all=appState.transactions.filter(function(t){return t.reimbAmt>0}).sort(function(a,b){return b.date.localeCompare(a.date)});
var P=pend(),toRecv=P.reduce(function(s,t){return s+t.reimbAmt},0);var got=all.filter(function(t){return t.reimbDone}).reduce(function(s,t){return s+t.reimbAmt},
0);var list=all.filter(function(t){return SHOW==="pend"?!t.reimbDone:SHOW==="done"?t.reimbDone:true});var opts=appState.transactions.filter(function(t){return t.
type==="expense"}).sort(function(a,b){return b.date.localeCompare(a.date)}).slice(0,300).map(function(t){return'<option value="'+E(t.id)+'">'+dt(t.date)+" · "+
E(t.desc)+" · "+brl(t.amount)+"</option>"}).join("");var tab=function(k,l){return'<button class="'+B+(SHOW===k?" !text-gold-500 !border-gold-500/40":"")+`" onc\
lick="ffRbTab('`+k+`')">`+l+"</button>"};var card=function(l,v,c){return'<div class="bg-dark-card border border-dark-border rounded-2xl p-4"><div class="text-[1\
1px] text-gray-500">'+l+'</div><div class="text-lg font-bold '+c+'">'+brl(v)+"</div></div>"};box.innerHTML='<div class="grid grid-cols-2 gap-3">'+card("A recebe\
r",toRecv,"text-emerald-400")+card("Já recebido",got,"text-white")+'</div><div class="bg-dark-card border border-dark-border rounded-2xl p-5 hx-editor"><h3 cla\
ss="font-bold text-white text-sm">Novo reembolso esperado</h3><label>Gasto<select id="rbTx" class="'+IN2+'">'+(opts||'<option value="">Sem gastos</option>')+'</\
select></label><label>Valor ou percentual a receber<input id="rbVal" class="'+IN2+'" placeholder="Ex.: 70% ou 46,90"></label><button class="'+B+' !bg-gold-500/1\
0 !text-gold-500" onclick="ffRbAdd()">Salvar</button></div><div class="flex gap-2 flex-wrap">'+tab("pend","A receber ("+P.length+")")+tab("done","Recebidos")+tab(
"all","Todos")+'</div><div class="space-y-2">'+(list.length?list.map(row).join(""):'<p class="text-xs text-gray-500">Nada por aqui.</p>')+'</div><p class="text-\
[11px] text-gray-500">Ao tocar em “Recebi”, o app cria uma Entrada (categoria Reembolsos) com o valor recebido.</p>'}window.ffRbTab=function(k){SHOW=k;draw()};
window.ffRbAdd=function(){var t=find($("rbTx").value),v=t?parse($("rbVal").value,t.amount):NaN;if(!t||isNaN(v)){showToast("Escolha o gasto e informe % ou valor.",
"error");return}t.reimbAmt=v;t.reimbDone=false;after();showToast("Reembolso registrado!")};window.ffRbEdit=function(id){var t=find(id);if(!t)return;Promise.resolve(
window.ffInput?ffInput("Quanto vai voltar? (ex.: 70% ou 46,90)",String(t.reimbAmt).replace(".",",")):prompt("Quanto vai voltar?")).then(function(v){var n=v?parse(
v,t.amount):NaN;if(isNaN(n))return;t.reimbAmt=n;after()})};window.ffRbDel=function(id){var t=find(id);if(t){delete t.reimbAmt;delete t.reimbDone;after()}};window.
ffRbRecv=function(id){var t=find(id);if(!t)return;Promise.resolve(window.ffInput?ffInput("Valor recebido (R$)",String(t.reimbAmt).replace(".",",")):prompt("Valo\
r recebido",t.reimbAmt)).then(function(v){var n=v?parse(v,t.amount):NaN;if(isNaN(n))return;var d=new Date,today=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(
2,"0")+"-"+String(d.getDate()).padStart(2,"0");appState.transactions.push({id:"rb_"+t.id,type:"income",desc:"Reembolso: "+t.desc,amount:n,date:today,category:"R\
eembolsos",method:"Pix"});t.reimbAmt=n;t.reimbDone=true;after();showToast("Entrada de reembolso criada!")})};function dupKey(t){return[t.date,t.type,Number(t.amount).
toFixed(2),String(t.desc).slice(0,4).toLowerCase()].join("|")}function dups(){var seen={},out=[];appState.transactions.forEach(function(t){var k=dupKey(t);if(seen[k])
out.push(t);else seen[k]=t});return out}window.ffDupRemove=function(){var d=dups();if(!d.length)return;Promise.resolve(window.ffAsk?ffAsk("Remover "+d.length+" \
lançamento(s) duplicado(s)? Fica o primeiro de cada grupo."):confirm("Remover duplicados?")).then(function(ok){if(!ok)return;var ids={};d.forEach(function(t){ids[t.
id]=1});appState.transactions=appState.transactions.filter(function(t){return!ids[t.id]});after();if(window.switchTab)switchTab("obs")})};function dupCard(){var box=$(
"nb-obs"),d=dups();if(!box||!d.length)return;box.insertAdjacentHTML("afterbegin",'<details class="nx-duplicates"><summary>'+d.length+(d.length===1?" possível du\
plicado":" possíveis duplicados")+'</summary><div tabindex="0" aria-label="Revisar possíveis duplicados">'+d.map(function(t){return'<div class="text-xs text-g\
ray-300">'+dt(t.date)+" · "+E(t.desc)+" · "+brl(t.amount)+"</div>"}).join("")+'</div><button class="'+B+'" onclick="ffDupRemove()">Remover duplicados</button>\
</details>')}function install(){var nav=document.querySelector("#sidebar nav")||document.querySelector("nav"),main=document.querySelector("main");if(!nav||!main||
!$("nav-obs")||typeof window.switchTab!=="function")return false;if($("nav-reimb"))return true;var b=document.createElement("button");b.id="nav-reimb";b.className=
$("nav-obs").className;b.setAttribute("onclick","switchTab('reimb')");b.innerHTML='<i class="fa-solid fa-rotate-left w-5 text-center"></i><span>Reembolsos</span\
>';$("nav-obs").insertAdjacentElement("afterend",b);main.insertAdjacentHTML("beforeend",'<section id="tab-reimb" class="tab-content hidden space-y-6"><div id="n\
b-reimb" class="space-y-4"></div></section>');window.addEventListener("nexus:refresh-view",({detail})=>{if(detail==="tab-reimb")draw();if(detail==="tab-obs")dupCard()});
var sw=window.switchTab;window.switchTab=function(id){sw.apply(this,arguments);if(id==="obs")dupCard();if(id!=="reimb")return;var mb=$("monthBar");if(mb)mb.style.
display="none";$("pageTitle").textContent="Reembolsos";$("pageSubtitle").textContent="Dinheiro que deve voltar para você";var h=$("pageHeaderLogo");if(h){h.className=
"w-12 h-12 rounded-2xl border flex items-center justify-center text-xl shadow-lg bg-emerald-500/10 text-emerald-400 border-emerald-500/20";h.innerHTML='<i class\
="fa-solid fa-rotate-left"></i>'}draw()};badge();try{refreshAll()}catch(e){}return true}window.addEventListener("load",install,{once:true})})();;(function(){"us\
e strict";var $=function(i){return document.getElementById(i)};var SECS={history:"Histórico",obs:"Observações",reimb:"Reembolsos"};var GOLD="nav-btn w-full f\
lex items-center space-x-3 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 text-gold-500 bg-gold-500/10 border border-gold-500/20";function counts(){
var t=typeof appState!=="undefined"&&appState&&appState.transactions||[];return{obs:t.filter(function(x){return x.note&&!x.noteDone}).length,reimb:t.filter(function(x){
return x.reimbAmt>0&&!x.reimbDone}).length}}function html(cur){var c=counts();function chip(id,label,n){return'<button type="button" class="hc-chip'+(cur===id?"\
 on":"")+'" data-t="'+id+`" onclick="switchTab('`+id+`')">`+label+(n?'<span class="hc-n">'+n+"</span>":"")+"</button>"}return'<div class="hc-bar" data-hc="1">'+
chip("history","Todos os lançamentos",0)+chip("obs","Observações",c.obs)+chip("reimb","Reembolsos",c.reimb)+"</div>"}function paint(cur){Object.keys(SECS).forEach(
function(id){var s=$("tab-"+id);if(!s)return;var old=s.querySelector(":scope > .hc-bar");if(old)old.remove();s.insertAdjacentHTML("afterbegin",html(id))})}function wrap(){
var sw=window.switchTab;if(typeof sw!=="function"||sw.__hc)return false;var n=function(id){var r=sw.apply(this,arguments);if(SECS[id]){paint(id);if(id!=="histor\
y"){var h=$("nav-history");if(h)h.className=GOLD}}return r};n.__hc=true;window.switchTab=n;return true}function init(){if(!$("tab-history")||!$("tab-obs")||!$("\
tab-reimb")||typeof window.switchTab!=="function")return false;wrap();paint("history");return true}window.addEventListener("load",init,{once:true});afterEdit(()=>{
const current=["history","obs","reimb"].find(id=>document.getElementById("tab-"+id)?.matches(":not(.hidden)"));if(current)paint(current)},60)})();;let piggyPhotoDraft="",
piggyPhotoBusy=false,piggyPhotoToken=0;function paintPiggyPhoto(){const img=document.getElementById("piggyPhotoPreview");img.hidden=!piggyPhotoDraft;if(piggyPhotoDraft)
img.src=piggyPhotoDraft;else img.removeAttribute("src")}function resetPiggyPhoto(id){piggyPhotoToken++;piggyPhotoBusy=false;const p=appState.piggybanks.find(x=>x.
id===id);piggyPhotoDraft=p?.coverImage||"";document.getElementById("piggyPhotoStatus").textContent="";paintPiggyPhoto()}document.getElementById("piggyPhotoRemov\
e").onclick=()=>{piggyPhotoToken++;piggyPhotoBusy=false;piggyPhotoDraft="";document.getElementById("piggyPhoto").value="";document.getElementById("piggyPhotoSta\
tus").textContent="Imagem removida ao salvar.";paintPiggyPhoto()};document.getElementById("piggyPhoto").onchange=async function(){const f=this.files[0];if(!f)return;
const token=++piggyPhotoToken;const status=document.getElementById("piggyPhotoStatus");piggyPhotoBusy=true;status.textContent="Preparando imagem…";let url;try{
if(!["image/jpeg","image/png","image/webp"].includes(f.type)||f.size>15e6)throw Error();url=URL.createObjectURL(f);const img=new Image;img.src=url;await img.decode();
const c=document.createElement("canvas");const scale=Math.min(1,960/Math.max(img.width,img.height));c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.
max(1,Math.round(img.height*scale));c.getContext("2d").drawImage(img,0,0,c.width,c.height);if(token!==piggyPhotoToken)return;piggyPhotoDraft=c.toDataURL("image/\
jpeg",.76);paintPiggyPhoto();status.textContent="Imagem pronta. Salve o cofrinho."}catch(e){if(token===piggyPhotoToken)status.textContent="Não foi possível abri\
r a imagem. Use JPG, PNG ou WebP até 15 MB."}finally{if(url)URL.revokeObjectURL(url);if(token===piggyPhotoToken)piggyPhotoBusy=false}};;window.addEventListener(
"load",function(){setTimeout(function(){var t=document.getElementById("tab-piggybanks"),v=t&&t.querySelector(".vp-stats");if(v){t.appendChild(v);v.style.order=1}},
300)});;(function(){"use strict";var $=function(i){return document.getElementById(i)};function budget(){var o=document.querySelector(".sk-bud");if(o)o.remove()}
function layoutFilters(){if($("ffFilterRow"))return;var y=$("filterYear"),mb=$("monthBar");if(!y||!mb)return;var w=y.parentElement;if(!w||!mb.parentElement)return;
var row=document.createElement("div");row.id="ffFilterRow";mb.parentElement.insertBefore(row,mb);row.appendChild(w);if(typeof mb.showPopover==="function"){const button=document.
createElement("button");button.id="nxPeriod";button.type="button";button.setAttribute("popovertarget","monthBar");button.innerHTML='<i aria-hidden="true" class=\
"fa-regular fa-calendar"></i><span></span><i aria-hidden="true" class="fa-solid fa-chevron-down"></i>';w.prepend(button);const place=()=>{const rect=button.getBoundingClientRect();
const width=Math.min(296,innerWidth-24);mb.style.left=Math.max(12,Math.min(innerWidth-width-12,rect.left))+"px";mb.style.top=Math.max(8,Math.min(innerHeight-246,
rect.bottom+7))+"px"};button.addEventListener("click",place);mb.addEventListener("click",event=>{if(event.target.closest("[data-m]"))mb.hidePopover()});const close=()=>{
if(mb.matches(":popover-open"))mb.hidePopover()};window.addEventListener("resize",close);row.closest("main").addEventListener("scroll",close,{passive:true})}row.
appendChild(mb)}function appbar(){var pt=$("pageTitle"),ps=$("pageSubtitle"),mh=$("mobileHeader");if(!pt||!mh)return;var row=pt.closest(".cf-page-head");if(row)
row.classList.add("sk-pghead");var h=mh.querySelector("h1"),p=mh.querySelector("p");if(!h||!p)return;var apply=function(){if(h.textContent!==pt.textContent)h.textContent=
pt.textContent;if(ps&&p.textContent!==ps.textContent)p.textContent=ps.textContent};apply();if(!window.__skBar){window.__skBar=1;var mo=new MutationObserver(apply);
mo.observe(pt,{childList:true,characterData:true,subtree:true});if(ps)mo.observe(ps,{childList:true,characterData:true,subtree:true})}}function go(){try{budget()}catch(e){}
try{layoutFilters()}catch(e){}try{appbar()}catch(e){}}window.addEventListener("load",function(){go();window.__registerDashboardEnhancer?.(go)})})();;window.hideYear=
function(on){var y=document.getElementById("filterYear"),b=y&&y.parentElement;if(b)b.style.display=on?"none":""};window.addEventListener("load",()=>{const switchView=window.
switchTab;window.switchTab=function(...args){hideYear(false);return switchView.apply(this,args)}},{once:true});;(function(){"use strict";var $=function(i){return document.
getElementById(i)};var N=function(v){v=Number(v);return isFinite(v)?v:0};var X=function(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"\
&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};var pad=function(n){return String(n).padStart(2,"0")};var MN=["Janeiro","Fevereiro","Março","Abril",
"Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];var VIEWS=[["cof","Cofrinhos"],["mov","Movimentações"],["evo","Evolução"]];var now=new Date,
ST={view:"cof",y:now.getFullYear(),m:now.getMonth(),ey:now.getFullYear()};try{var sv=volatileUI.getItem("ff_pig2_view");if(sv&&/^(cof|mov|evo)$/.test(sv))ST.view=
sv}catch(e){}var P=function(){return appState.piggybanks||[]};var L=function(){return appState.piggyLogs||[]};var isIn=function(l){return l.type==="deposit"||l.
type==="transfer_in"};var isOut=function(l){return l.type==="withdraw"||l.type==="transfer_out"};var money=function(v){return'<span class="acc-val">'+formatCurr(
v)+"</span>"};window.ffPg=function(k,v){if(k==="view"){ST.view=v;try{volatileUI.setItem("ff_pig2_view",v)}catch(e){}}else if(k==="mm"){ST.m+=v;if(ST.m<0){ST.m=11;
ST.y--}if(ST.m>11){ST.m=0;ST.y++}}else if(k==="ey")ST.ey+=v;render()};function monthsLeft(dl){var t=new Date,d=new Date(dl+"T00:00:00");if(isNaN(d))return 0;var m=(d.
getFullYear()-t.getFullYear())*12+d.getMonth()-t.getMonth();return Math.max(1,m)}function card(p){var amt=N(p.amount),tg=N(p.target),has=tg>0,pct=has?Math.min(100,
amt/tg*100):0,falta=Math.max(0,tg-amt),done=has&&amt>=tg;var lines="";if(has){lines+='<div class="nb-bar" style="margin:0"><i style="width:'+pct.toFixed(1)+"%"+
(done?";background:#30D158":"")+'"></i></div>';lines+='<div class="pg-row"><span>'+(done?'<span class="pg-ok">Meta atingida ✓</span>':"Meta <b>"+formatCurr(tg)+
"</b>")+"</span><span>"+Math.round(pct)+"%</span></div>";if(!done)lines+='<div class="pg-row"><span>Faltam</span><b>'+formatCurr(falta)+"</b></div>"}else lines+=
'<div class="pg-row"><span>Sem meta definida</span></div>';if(p.deadline){var ml=monthsLeft(p.deadline),late=!done&&p.deadline<localToday();lines+='<div class="\
pg-row"><span>Prazo '+formatDate(p.deadline)+"</span>"+(done?"":late?'<span class="pg-late">vencido</span>':ml>0&&has?"<span>≈ <b>"+formatCurr(falta/ml)+"</b>\
/mês</span>":"")+"</div>"}return'<div class="pg-card">'+(p.coverImage?'<div class="pg-cov" style="background-image:url(&quot;'+X(p.coverImage)+'&quot;)"></div>':
"")+'<div class="pg-top"><div class="pg-ic"><i class="fa-solid '+X(p.icon||"fa-piggy-bank")+'"></i></div><div><div class="pg-nm">'+X(p.name)+"</div>"+(p.desc?'<\
div class="pg-ds">'+X(p.desc)+"</div>":"")+'</div></div><div class="pg-val">'+money(amt)+"</div>"+lines+`<div class="pg-act"><button class="nb-b p" onclick="ope\
nPiggyTxModal('`+X(p.id)+`')">Movimentar</button><button class="nb-b pg-i" title="Histórico" aria-label="Histórico" onclick="openPiggyHistModal('`+X(p.id)+`')\
"><i class="fa-solid fa-clock-rotate-left"></i></button><button class="nb-b pg-i" title="Editar" aria-label="Editar" onclick="editPiggy('`+X(p.id)+`')"><i class\
="fa-solid fa-pen"></i></button><button class="nb-b pg-i" title="Excluir" aria-label="Excluir" onclick="deletePiggy('`+X(p.id)+`')"><i class="fa-solid fa-trash"\
></i></button></div></div>`}function hero(){const ps=P();const{totalPiggy:tot,target:tt,funded:tc,progress:pct}=savingsOverview(ps);return'<div class="pg-hero">\
<div class="pg-hero-top"><div><small>Total guardado</small><div class="v acc-val">'+formatCurr(tot)+'</div><div class="s">'+ps.length+(ps.length===1?" cofrinho":
" cofrinhos")+(tt>0?" · "+pct.toFixed(0)+"% das metas ("+formatCurr(tc)+" de "+formatCurr(tt)+")":"")+'</div></div><button type="button" class="pg-new" onclick\
="openPiggyModal()"><i class="fa-solid fa-plus"></i>Novo cofrinho</button></div>'+(tt>0?'<div class="bar"><i style="width:'+pct.toFixed(1)+'%"></i></div>':"")+"\
</div>"}function vCof(){if(!P().length)return'<div class="ac-panel pg-empty"><div style="font-size:2rem;margin-bottom:.4rem"><i class="fa-solid fa-piggy-bank"><\
/i></div>Nenhum cofrinho criado ainda.<br>Crie um para guardar dinheiro e acompanhar uma meta.</div>';return'<div class="pg-grid">'+P().map(card).join("")+"</di\
v>"}function vMov(){var pre=ST.y+"-"+pad(ST.m+1);var logs=L().filter(function(l){return(l.date||"").indexOf(pre)===0}).sort(function(a,b){return String(b.date).
localeCompare(String(a.date))});var din=logs.filter(isIn).reduce(function(s,l){return s+N(l.amount)},0),dout=logs.filter(isOut).reduce(function(s,l){return s+N(
l.amount)},0);var rows=logs.map(function(l){var p=P().filter(function(x){return x.id===l.piggyId})[0],plus=isIn(l);return'<div class="pg-li"><div class="pg-ic" \
style="width:2rem;height:2rem;font-size:.8rem;'+(plus?"":"background:rgba(255,69,58,.14);color:#FF453A")+'"><i class="fa-solid '+(plus?"fa-arrow-down":"fa-arrow\
-up")+'"></i></div><div class="d"><b>'+X(p?p.name:"Cofrinho removido")+"</b><span>"+X(l.desc||l.type)+" · "+formatDate(l.date)+'</span></div><div class="m" sty\
le="color:'+(plus?"#30D158":"#FF453A")+'">'+(plus?"+ ":"− ")+money(N(l.amount))+"</div></div>"}).join("");return`<div class="ac-panel"><div class="pg-nav" sty\
le="margin-bottom:.9rem"><button class="nb-b" aria-label="Mês anterior" onclick="ffPg('mm',-1)"><i class="fa-solid fa-chevron-left"></i></button><span style="mi\
n-width:9.5rem;text-align:center">`+MN[ST.m]+" "+ST.y+`</span><button class="nb-b" aria-label="Próximo mês" onclick="ffPg('mm',1)"><i class="fa-solid fa-chevron\
-right"></i></button></div><div class="ac-tiles" style="margin-bottom:.6rem"><div class="ac-tile"><div class="ac-lbl"><span>Guardado</span></div><div class="ac-\
big" style="color:#30D158">`+money(din)+'</div></div><div class="ac-tile"><div class="ac-lbl"><span>Retirado</span></div><div class="ac-big" style="color:#FF453\
A">'+money(dout)+'</div></div><div class="ac-tile"><div class="ac-lbl"><span>Saldo do mês</span></div><div class="ac-big">'+money(din-dout)+"</div></div></div>"+
(rows?'<div class="pg-lst">'+rows+"</div>":'<div class="pg-empty">Nenhuma movimentação neste mês.</div>')+"</div>"}function balAt(y,m){var cut=y+"-"+pad(m+1)+
"-"+pad(new Date(y,m+1,0).getDate());return L().reduce(function(s,l){if(!l.date||l.date>cut)return s;return isIn(l)?s+N(l.amount):isOut(l)?s-N(l.amount):s},0)}function vEvo(){
var y=ST.ey,cm=now.getFullYear()===y?now.getMonth():y<now.getFullYear()?11:-1,rows="";var first=12;L().concat(appState.transactions||[]).forEach(function(x){var d=x.
date||"";if(d.slice(0,4)===String(y))first=Math.min(first,+d.slice(5,7)-1);else if(d.slice(0,4)<String(y)&&d)first=0});if(first>11)first=0;for(var m=first;m<=11;m++){
var pre=y+"-"+pad(m+1),lg=L().filter(function(l){return(l.date||"").indexOf(pre)===0});var din=lg.filter(isIn).reduce(function(s,l){return s+N(l.amount)},0),dout=lg.
filter(isOut).reduce(function(s,l){return s+N(l.amount)},0);var tx=(appState.transactions||[]).filter(function(t){return t.date&&t.date.indexOf(pre)===0});var res=tx.
reduce(function(s,t){return s+(t.type==="income"?N(t.amount):t.type==="expense"?-N(t.amount):0)},0);var fut=m>cm,net=din-dout;rows+='<tr style="'+(fut?"opacity:\
.4":"")+'"><td>'+MN[m].slice(0,3)+'</td><td class="r" style="color:'+(net>=0?"#30D158":"#FF453A")+'">'+(fut&&!lg.length?"—":(net>=0?"+ ":"− ")+money(Math.abs(
net)))+'</td><td class="r">'+(fut?"—":money(balAt(y,m)))+'</td><td class="r" style="color:'+(res>=0?"#30D158":"#FF453A")+'">'+(fut&&!tx.length?"—":money(res))+
"</td></tr>"}return`<div class="ac-panel"><div class="pg-nav" style="margin-bottom:.8rem"><button class="nb-b" aria-label="Ano anterior" onclick="ffPg('ey',-1)"\
><i class="fa-solid fa-chevron-left"></i></button><span style="min-width:5rem;text-align:center">`+y+`</span><button class="nb-b" aria-label="Próximo ano" oncli\
ck="ffPg('ey',1)"><i class="fa-solid fa-chevron-right"></i></button></div><div class="ac-tblwrap"><table class="ac-tbl pg-ev"><thead><tr><th>Mês</th><th class="\
r">Guardado no mês</th><th class="r">Total nos cofrinhos</th><th class="r">Resultado (entradas − gastos)</th></tr></thead><tbody>`+rows+"</tbody></table></di\
v></div>"}function render(){var el=$("nb-pig2");if(!el)return;var tabs='<div class="nb-tabs">'+VIEWS.map(function(v){return'<button type="button" class="'+(v[0]===
ST.view?"on":"")+`" onclick="ffPg('view','`+v[0]+`')">`+v[1]+"</button>"}).join("")+"</div>";el.innerHTML=hero()+tabs+(ST.view==="mov"?vMov():ST.view==="evo"?vEvo():
vCof())}function install(){var sec=$("tab-piggybanks");if(!sec||typeof window.switchTab!=="function"||typeof window.renderPiggybanks!=="function")return false;if($(
"nb-pig2"))return true;sec.insertAdjacentHTML("beforeend",'<div id="nb-pig2"></div>');var sw=window.switchTab;window.switchTab=function(id){var r=sw.apply(this,
arguments);if(id==="piggybanks"){var mb=$("monthBar");if(mb)mb.style.display="none";hideYear(true);var s=$("pageSubtitle");if(s)s.textContent="Guarde dinheiro, \
acompanhe metas e prazos";render()}return r};var rp=window.renderPiggybanks;window.renderPiggybanks=function(){var r=rp.apply(this,arguments);render();return r};
if(window.__registerDashboardEnhancer)window.__registerDashboardEnhancer(function(){var t=$("tab-piggybanks");if(t&&!t.classList.contains("hidden"))render()});render();
return true}window.addEventListener("load",install,{once:true})})();;(function(){"use strict";var $=function(i){return document.getElementById(i)};var X=function(s){
return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};var norm=function(s){return String(
s==null?"":s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"")};var ST={tab:"dashboard",depth:0,ignore:0,popping:false};var ICON='<svg viewBox="0 0 24 24" \
fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';function curTab(){var t=document.
querySelector(".tab-content:not(.hidden)");return t?t.id.replace("tab-",""):"dashboard"}function overlays(){var out=[].slice.call(document.querySelectorAll('.ff\
d-ov,#txEditModal,#ffSearchOv,[class*="inset-0"].fixed')).filter(function(e){if(e.id==="sidebarOverlay"||e.id==="toast"||e.classList.contains("hidden"))return false;
var cs=getComputedStyle(e);return cs.display!=="none"&&cs.visibility!=="hidden"});out=out.filter(function(e,i){return out.indexOf(e)===i});var sb=$("sidebar");if(sb&&
innerWidth<768&&!sb.classList.contains("-translate-x-full"))out.push(sb);return out}function closeTop(){var o=overlays();if(!o.length)return;var e=o[o.length-1];
if(e.id==="sidebar"){var ov=$("sidebarOverlay");if(ov)ov.click();return}if(e.id==="txEditModal"&&typeof window.closeTxEdit==="function"){window.closeTxEdit();return}
if(e.id==="ffSearchOv"){e.remove();return}var cancel=e.querySelector(".ffd-b:not(.p)");if(cancel){cancel.click();return}document.dispatchEvent(new KeyboardEvent(
"keydown",{key:"Escape",bubbles:true}));if(document.contains(e)&&!e.classList.contains("hidden")){if(e.classList.contains("ffd-ov"))e.remove();else e.classList.
add("hidden")}}var tmr=0;function syncOverlays(){clearTimeout(tmr);tmr=setTimeout(function(){var n=overlays().length;while(n>ST.depth){history.pushState({tab:ST.
tab,ov:ST.depth+1},"");ST.depth++}while(n<ST.depth){ST.depth--;ST.ignore++;history.back()}},60)}function installBack(){if(typeof window.switchTab!=="function"||
window.__ffBack)return false;window.__ffBack=1;ST.tab=curTab();try{history.replaceState({tab:ST.tab},"")}catch(e){}var sw=window.switchTab;window.switchTab=function(id){
var r=sw.apply(this,arguments);if(!ST.popping&&id!==ST.tab){try{history.pushState({tab:id},"")}catch(e){}}ST.tab=id;return r};window.addEventListener("popstate",
function(ev){if(ST.ignore>0){ST.ignore--;return}if(ST.depth>0){ST.depth--;closeTop();return}var s=ev.state;if(s&&s.tab&&s.tab!==ST.tab&&$("tab-"+s.tab)){ST.popping=
true;try{window.switchTab(s.tab)}finally{ST.popping=false}ST.tab=s.tab}});new MutationObserver(syncOverlays).observe(document.body,{childList:true,subtree:true,
attributes:true,attributeFilter:["class","style"]});return true}function stepMonth(d){var fm=$("filterMonth"),fy=$("filterYear");if(!fm||!fy)return;var now=new Date,
y=+fy.value,m=fm.value==="all"?y===now.getFullYear()?now.getMonth():d>0?-1:12:+fm.value;if(fm.value!=="all"||y!==now.getFullYear())m+=d;if(m<0){m=11;y--}if(m>11){
m=0;y++}if(![].some.call(fy.options,function(o){return+o.value===y}))return;fy.value=String(y);fm.value=String(m);if(typeof window.updateDashboard==="function")
window.updateDashboard()}function installArrows(){var row=$("ffFilterRow"),mb=$("monthBar");if(!row||!mb||row.querySelector(".sk-arr"))return!!(row&&row.querySelector(
".sk-arr"));var mk=function(t,d,l){var b=document.createElement("button");b.type="button";b.className="sk-arr";b.textContent=t;b.setAttribute("aria-label",l);b.
onclick=function(){stepMonth(d)};return b};row.insertBefore(mk("‹",-1,"Mês anterior"),mb);row.appendChild(mk("›",1,"Próximo mês"));return true}function openSearch(){
if($("ffSearchOv")){$("ffSearchOv").querySelector("input").focus();return}var ov=document.createElement("div");ov.id="ffSearchOv";ov.setAttribute("role","dialog");
ov.setAttribute("aria-modal","true");ov.setAttribute("aria-label","Buscar");ov.innerHTML='<div class="bx"><input type="search" id="ffQ" placeholder="Buscar lanç\
amentos, cofrinhos, contas…" autocomplete="off" enterkeyhint="search"><div class="rs" id="ffRs"><div class="nf">Digite para buscar</div></div></div>';ov.addEventListener(
"mousedown",function(e){if(e.target===ov)ov.remove()});document.body.appendChild(ov);var q=ov.querySelector("input");q.focus();q.addEventListener("input",function(){
runSearch(q.value)});q.addEventListener("keydown",function(e){if(e.key==="Escape")ov.remove();if(e.key==="Enter"){var f=ov.querySelector(".it");if(f)f.click()}})}
function runSearch(raw){var q=norm(raw).trim(),rs=$("ffRs");if(!rs)return;if(!q){rs.innerHTML='<div class="nf">Digite para buscar</div>';return}var terms=q.split(
/\s+/),has=function(s){s=norm(s);return terms.every(function(t){return s.indexOf(t)>=0})};var tx=(appState.transactions||[]).filter(function(t){return has([t.desc,
t.category,t.method,(t.tags||[]).join(" "),t.date,String(t.amount).replace(".",",")].join(" "))}).sort(function(a,b){return String(b.date).localeCompare(String(
a.date))}).slice(0,30);var pg=(appState.piggybanks||[]).filter(function(p){return has(p.name+" "+(p.desc||""))});var ac=(appState.accounts||[]).filter(function(a){
return has(a.name)});var h="";if(tx.length)h+='<div class="gt">Lançamentos</div>'+tx.map(function(t){var inc=t.type==="income";return'<button class="it" data-k\
="tx" data-id="'+X(t.id)+'"><div><b>'+X(t.desc)+"</b><span>"+X(t.category||"")+" · "+formatDate(t.date)+'</span></div><em style="color:'+(inc?"#30D158":"#FF453\
A")+'">'+(inc?"+ ":"− ")+formatCurr(t.amount)+"</em></button>"}).join("");if(pg.length)h+='<div class="gt">Cofrinhos</div>'+pg.map(function(p){return'<button \
class="it" data-k="pg"><div><b>'+X(p.name)+"</b><span>Cofrinho</span></div><em>"+formatCurr(p.amount)+"</em></button>"}).join("");if(ac.length)h+='<div class="g\
t">Contas</div>'+ac.map(function(a){return'<button class="it" data-k="ac"><div><b>'+X(a.name)+"</b><span>Conta</span></div><em>"+formatCurr(typeof accBalance===
"function"?accBalance(a):a.initial)+"</em></button>"}).join("");rs.innerHTML=h||'<div class="nf">Nada encontrado para "'+X(raw)+'"</div>'}document.addEventListener(
"click",function(e){var b=e.target.closest&&e.target.closest("#ffSearchOv .it");if(!b)return;var k=b.getAttribute("data-k"),id=b.getAttribute("data-id"),ov=$("f\
fSearchOv");if(ov)ov.remove();if(k==="tx"){setTimeout(function(){if(typeof window.editTransaction==="function")window.editTransaction(id)},80)}else if(k==="pg")
window.switchTab("piggybanks");else if(k==="ac")window.switchTab("accounts")});document.addEventListener("keydown",function(e){var tag=e.target&&e.target.tagName||
"",typing=/INPUT|TEXTAREA|SELECT/.test(tag)||e.target&&e.target.isContentEditable;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"||e.key==="/"&&!typing&&!e.
ctrlKey&&!e.metaKey){e.preventDefault();openSearch()}});function installSearchBtns(){var mh=$("mobileHeader"),sb=$("sidebar");if(mh&&!mh.querySelector(".sk-sbtn")){
var box=mh.querySelector(".flex.items-center.gap-1");var b=document.createElement("button");b.type="button";b.className="sk-sbtn";b.setAttribute("aria-label","B\
uscar");b.innerHTML=ICON;b.onclick=openSearch;if(box)box.insertBefore(b,box.firstChild)}if(sb&&!sb.querySelector(".sk-sbtn")){var d=document.createElement("butt\
on");d.type="button";d.className="sk-sbtn hidden md:inline-flex";d.innerHTML=ICON+"<span>Buscar</span><kbd>Ctrl K</kbd>";d.onclick=openSearch;var br=$("brand");
if(br)br.insertAdjacentElement("afterend",d)}}document.addEventListener("focusin",function(e){var t=e.target;if(!t||t.tagName!=="INPUT")return;if(t.type==="numb\
er"&&!t.getAttribute("inputmode"))t.setAttribute("inputmode",/\.\d/.test(t.getAttribute("step")||"")?"decimal":"numeric");if(!t.getAttribute("enterkeyhint")){var box=t.
closest("form,#txEditModal,.ffd-box");var f=box?fields(box):[];t.setAttribute("enterkeyhint",f.length&&f[f.length-1]===t?"done":"next")}});function fields(box){
return[].slice.call(box.querySelectorAll("input,select")).filter(function(e){return e.type!=="hidden"&&e.type!=="checkbox"&&e.type!=="radio"&&!e.disabled&&e.offsetParent!==
null})}document.addEventListener("keydown",function(e){if(e.key!=="Enter"||e.isComposing)return;var t=e.target;if(!t||t.tagName!=="INPUT"||/button|submit|checkbox|radio|search/.
test(t.type))return;var box=t.closest("form,#txEditModal,.ffd-box");if(!box)return;var f=fields(box),i=f.indexOf(t);if(i>=0&&i<f.length-1){e.preventDefault();f[i+
1].focus();if(f[i+1].select&&/text|number/.test(f[i+1].type))try{f[i+1].select()}catch(x){}}},true);(function(){var S=null,TH=88;function rowBtn(tr,what){return[].
slice.call(tr.querySelectorAll("button[onclick]")).filter(function(b){return(b.getAttribute("onclick")||"").indexOf(what)>=0})[0]}document.addEventListener("tou\
chstart",function(e){var tr=e.target.closest&&e.target.closest("#incomeTableBody>tr,#expenseTableBody>tr,#historyTableBody>tr");if(!tr||e.touches.length!==1||e.
target.closest("button,a,input,select")){S=null;return}S={tr,x:e.touches[0].clientX,y:e.touches[0].clientY,lock:0,dx:0}},{passive:true});document.addEventListener(
"touchmove",function(e){if(!S)return;var dx=e.touches[0].clientX-S.x,dy=e.touches[0].clientY-S.y;if(!S.lock){if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){S=null;
return}if(Math.abs(dx)>14&&Math.abs(dx)>Math.abs(dy)*1.6){S.lock=1;S.tr.classList.add("sw")}else return}e.preventDefault();S.dx=dx;var v=Math.max(-140,Math.min(
140,dx*.7));S.tr.style.transform="translateX("+v+"px)";S.tr.style.backgroundColor=dx<-TH*.6?"rgba(255,69,58,.16)":dx>TH*.6?"rgba(143,233,169,.16)":""},{passive:false});
function end(){if(!S)return;var s=S;S=null;if(!s.lock)return;var tr=s.tr;tr.classList.remove("sw");tr.style.transform="";tr.style.backgroundColor="";var b=s.dx<=
-TH?rowBtn(tr,"deleteTransaction"):s.dx>=TH?rowBtn(tr,"editTransaction"):null;if(b)b.click()}document.addEventListener("touchend",end,{passive:true});document.addEventListener(
"touchcancel",end,{passive:true})})();function net(){document.body.classList.toggle("ff-off",!navigator.onLine)}function themeColor(){var m=document.querySelector(
'meta[name="theme-color"]');if(!m)return;var c=getComputedStyle(document.body).backgroundColor;if(c&&c!=="rgba(0, 0, 0, 0)")m.setAttribute("content",c)}function boot(){
var a=installBack(),b=installArrows();installSearchBtns();if(!$("ffOff")){var o=document.createElement("div");o.id="ffOff";o.textContent="Sem conexão. Mantenha \
a página aberta até a confirmação do banco.";document.body.appendChild(o)}net();themeColor();return a&&b}window.addEventListener("online",net);window.addEventListener(
"offline",net);new MutationObserver(themeColor).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme","data-accent"]});window.addEventListener(
"load",boot,{once:true})})();;(function(){"use strict";var $=function(i){return document.getElementById(i)};function sync(){var vis=function(i){return $(i)&&!$(
i).classList.contains("hidden")},on=vis("tab-settings")||vis("tab-analysis");if(vis("tab-settings"))window.nxProfile?.();if(window.hideYear)try{window.hideYear(
!!on)}catch(e){}var mb=$("ffFilterRow");if(mb)mb.style.display=on?"none":""}function watchSections(){const observer=new MutationObserver(sync);for(const id of["\
tab-analysis","tab-settings"]){const tab=$(id);if(tab)observer.observe(tab,{attributes:true,attributeFilter:["class"]})}sync()}window.addEventListener("load",watchSections,
{once:true});window.addEventListener("nexus:loaded",sync);afterEdit(sync,120)})();;(function(){"use strict";var $=function(i){return document.getElementById(i)},
N=function(v){return Number(v)||0},pad=function(n){return String(n).padStart(2,"0")};var E=function(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){
return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};function buzz(n){try{if(navigator.vibrate&&!(appState.settings||{}).noAnim)navigator.vibrate(
n)}catch(e){}}function P(){var p=appState.pro=appState.pro||{};p.recurring=Array.isArray(p.recurring)?p.recurring:[];return p}function cats(){var s=$("expCatego\
ry");return s?[].map.call(s.options,function(o){return o.value}).filter(Boolean):["Alimentação","Transporte","Lazer","Compras","Assinaturas","Contas","Outros"]}
function stats(){var d=new Date,y=d.getFullYear(),m=d.getMonth(),day=d.getDate(),dim=new Date(y,m+1,0).getDate(),pre=y+"-"+pad(m+1),py=m?y:y-1,pm=m?m-1:11,ppre=py+
"-"+pad(pm+1),tx=appState.transactions||[],sp=0,inc=0,psp=0,cat={};tx.forEach(function(t){var a=N(t.amount),dt=t.date||"";if(dt.indexOf(pre)===0){if(t.type==="e\
xpense"){sp+=a;cat[t.category||"Outros"]=(cat[t.category||"Outros"]||0)+a}else if(t.type==="income")inc+=a}else if(dt.indexOf(ppre)===0&&t.type==="expense"&&N(dt.
slice(8,10))<=day)psp+=a});var top=Object.keys(cat).sort(function(a,b){return cat[b]-cat[a]})[0];return{sp,inc,psp,avg:sp/day,proj:sp/day*dim,left:dim-day,top,topv:top?
cat[top]:0,free:inc-sp,perDay:Math.max(0,inc-sp)/Math.max(1,dim-day+1)}}function nextRec(){var d=new Date,out=[],today=d.getFullYear()+"-"+pad(d.getMonth()+1)+"\
-"+pad(d.getDate());P().recurring.forEach(function(r){if(r.paused)return;if(r.count&&(r.done||0)>=r.count)return;var y=d.getFullYear(),m=d.getMonth(),dim=new Date(
y,m+1,0).getDate(),dd=Math.min(N(r.day)||1,dim),dt=y+"-"+pad(m+1)+"-"+pad(dd);if(dt<today){m++;var ny=y+(m>11?1:0);m%=12;dt=ny+"-"+pad(m+1)+"-"+pad(Math.min(N(r.
day)||1,new Date(ny,m+1,0).getDate()))}out.push({r,dt})});return out.sort(function(a,b){return a.dt<b.dt?-1:1}).slice(0,3)}function ins(){var q=document.querySelector(
"#ffD .r2")||document.querySelector(".vd-main");if(!q||typeof appState==="undefined")return;var c=$("ffIns");if(!c){c=document.createElement("section");c.id="ff\
Ins";q.append(c)}var s=stats(),f=window.formatCurr||function(v){return"R$ "+v.toFixed(2)},df=s.psp>0?(s.sp-s.psp)/s.psp*100:null;var cmp=df==null?"<em>sem base \
do mês anterior</em>":"<em>"+(df>0?"+":"")+df.toFixed(0)+"% vs mesmo ponto do mês passado</em>";var nx=nextRec().map(function(o){var dd=o.dt.split("-");return"\
<div><span>"+E(o.r.desc)+" <small>· dia "+dd[2]+"/"+dd[1]+'</small></span><b class="acc-val">'+f(N(o.r.amount))+"</b></div>"}).join("");var h='<h3><span>Insigh\
ts do mês</span><button type="button" id="ffRecBtn">Recorrências</button></h3><div class="ffi-grid"><div class="ffi-c"><small>Média por dia</small><b class="acc\
-val">'+f(s.avg)+"</b><em>"+s.left+(s.left===1?" dia restante":" dias restantes")+'</em></div><div class="ffi-c '+(df!=null&&df>0?"up":"dn")+'"><small>Projeção \
de gastos</small><b class="acc-val">'+f(s.proj)+"</b>"+cmp+'</div><div class="ffi-c"><small>Pode gastar por dia</small><b class="acc-val">'+(s.inc>0?f(s.perDay):
"—")+"</b><em>"+(s.inc>0?"entradas − gastos do mês":"sem entradas no mês")+'</em></div><div class="ffi-c"><small>Maior categoria</small><b>'+(s.top?E(s.top):
"—")+'</b><em class="acc-val">'+(s.top?f(s.topv):"")+"</em></div></div>"+(nx?'<div class="ffi-nx"><small>Próximas recorrências</small>'+nx+"</div>":"");if(c.
dataset.h!==h){c.dataset.h=h;c.innerHTML=h;$("ffRecBtn").onclick=recUI}}function recUI(){var o=$("ffRecOv");if(o)o.remove();o=document.createElement("div");o.id=
"ffRecOv";function draw(){var L=P().recurring,f=window.formatCurr;o.innerHTML='<div class="sh"><h2><span>Recorrências e parcelas</span><button class="ib" id="ff\
rX" aria-label="Fechar">✕</button></h2>'+(L.length?L.map(function(r,i){return'<div class="it'+(r.paused?" p":"")+'"><div class="m"><b>'+E(r.desc)+"</b><small>"+
(r.type==="income"?"Entrada":"Gasto")+" · dia "+(r.day||1)+(r.count?" · "+(r.done||0)+"/"+r.count+" parcelas":" · mensal")+" · "+E(r.category||"")+'</small>\
</div><b class="acc-val">'+f(N(r.amount))+'</b><button class="ib" data-p="'+i+'" aria-label="Pausar">'+(r.paused?"▶":"⏸")+'</button><button class="ib" data-\
d="'+i+'" aria-label="Excluir">🗑</button></div>'}).join(""):'<p style="opacity:.6;font-size:.85rem">Nenhuma recorrência ainda. Cadastre aluguel, assinaturas,\
 salário ou parcelas e o app lança sozinho todo mês.</p>')+'<div class="f"><select id="ffrT"><option value="expense">Gasto</option><option value="income">Ent\
rada</option></select><input id="ffrD" placeholder="Descrição"><input id="ffrV" inputmode="decimal" placeholder="Valor"><input id="ffrDay" type="number" min="1"\
 max="31" placeholder="Dia do mês" value="'+new Date().getDate()+'"><select id="ffrC" class="w">'+cats().map(function(c){return"<option>"+E(c)+"</option>"}).join(
"")+'</select><input id="ffrN" class="w" type="number" min="2" placeholder="Nº de parcelas (vazio = todo mês)"><button class="go" id="ffrS">Adicionar</button></\
div></div>';o.querySelector("#ffrX").onclick=function(){o.remove()};[].forEach.call(o.querySelectorAll("[data-p]"),function(b){b.onclick=function(){var r=L[+b.dataset.
p];r.paused=!r.paused;saveData();draw();ins()}});[].forEach.call(o.querySelectorAll("[data-d]"),function(b){b.onclick=async function(){var r=L[+b.dataset.d];if(window.
ffAsk&&!await ffAsk('Excluir "'+r.desc+'"? Os lançamentos já criados continuam no histórico.'))return;L.splice(+b.dataset.d,1);saveData();draw();ins()}});o.querySelector(
"#ffrS").onclick=function(){var desc=$("ffrD").value.trim(),v=parseFloat(String($("ffrV").value).replace(/\./g,"").replace(",",".")),n=parseInt($("ffrN").value)||
0,d=new Date;if(!desc||!(v>0))return showToast("Informe descrição e valor.","error");var type=$("ffrT").value;L.push({id:uid(),type,desc,amount:type==="expens\
e"&&n?Math.round(v/n*100)/100:v,category:$("ffrC").value,day:Math.min(31,Math.max(1,parseInt($("ffrDay").value)||1)),start:d.getFullYear()+"-"+pad(d.getMonth()+
1),count:n||void 0});saveData();document.dispatchEvent(new Event("visibilitychange"));buzz(15);showToast("Recorrência salva!");draw();ins()}}o.onclick=function(e){
if(e.target===o)o.remove()};document.body.appendChild(o);draw()}window.ffRecorrencias=recUI;function smart(m){var d=$("qDesc"),a=$("qAmt");if(!d||!a||d.dataset.
sm)return;d.dataset.sm=1;var seen={},list=[];(appState.transactions||[]).slice().reverse().forEach(function(t){var k=(t.desc||"").toLowerCase();if(k&&!seen[k]){
seen[k]=t;list.push(t)}});var dl=document.createElement("datalist");dl.id="ffDL";dl.innerHTML=list.slice(0,60).map(function(t){return'<option value="'+E(t.desc)+
'">'}).join("");m.appendChild(dl);d.setAttribute("list","ffDL");d.setAttribute("autocomplete","off");d.addEventListener("change",function(){var t=seen[d.value.trim().
toLowerCase()];if(!t)return;if(!a.value)a.value=t.amount;var T=$("qType");if(T&&t.type){T.value=t.type;T.dispatchEvent(new Event("change"))}var C=$("qCat");if(C&&
t.category)C.value=t.category;var M=$("qMeth");if(M&&t.method)M.value=t.method;buzz(8);a.focus();a.select()});a.type="text";a.setAttribute("inputmode","decimal");
a.placeholder="0,00  (aceita 12+8,5)";function calc(){const amount=quickAmount(a.value);if(Number.isFinite(amount))a.value=amount.toFixed(2).replace(".",",")}a.
addEventListener("blur",calc);a.addEventListener("keydown",function(e){if(e.key==="Enter")calc()});var s=$("qSave");if(s)s.addEventListener("click",calc,true)}new MutationObserver(
function(){var m=$("txEditModal");if(m)smart(m)}).observe(document.body,{childList:true});var lp=null,sx=0,sy=0;function rowId(el){var q=el;for(var i=0;i<6&&q;i++,
q=q.parentElement){var x=q.querySelector&&q.querySelector('button[onclick*="deleteTransaction("]');if(x){var mm=/deleteTransaction\(['"]([^'"]+)/.exec(x.getAttribute(
"onclick"));if(mm)return{id:mm[1],el:q}}}return null}document.addEventListener("pointerdown",function(e){if(e.target.closest("button,a,input,select"))return;var r=rowId(
e.target);if(!r)return;sx=e.clientX;sy=e.clientY;lp=setTimeout(function(){var t=(appState.transactions||[]).find(function(x){return x.id===r.id});if(!t)return;var c=Object.
assign({},t,{id:uid(),date:localToday()});delete c.recId;appState.transactions.push(c);saveData();refreshAll();buzz([12,40,12]);showToast("Duplicado para hoje!")},
650)});["pointerup","pointercancel","scroll"].forEach(function(ev){document.addEventListener(ev,function(){clearTimeout(lp)},true)});document.addEventListener("\
pointermove",function(e){if(Math.abs(e.clientX-sx)>8||Math.abs(e.clientY-sy)>8)clearTimeout(lp)},true);document.addEventListener("click",function(e){if(e.target.
closest("#bottomNav button,.nav-btn,.sb-item,.mb-pill,.vd-quick button"))buzz(6)},true);var ost=window.showToast;if(typeof ost==="function")window.showToast=function(m,t){
buzz(t==="error"?[20,50,20]:10);return ost.apply(this,arguments)};if(window.__registerDashboardEnhancer)window.__registerDashboardEnhancer(ins);document.addEventListener(
"DOMContentLoaded",ins);setTimeout(ins,600)})();;(function(){"use strict";var T=function(bg,body){return'<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/\
svg"><rect width="48" height="48" fill="'+bg+'"/>'+body+"</svg>"};var tx=function(s,c,sz,x,y,w){return'<text x="'+(x||24)+'" y="'+(y||31)+'" text-anchor="middle\
" font-family="Inter,Helvetica,Arial,sans-serif" font-weight="'+(w||800)+'" font-size="'+sz+'" fill="'+c+'" letter-spacing="-.5">'+s+"</text>"};var B=[["nubank",
"Nubank","#8A05BE",function(){return T("#8A05BE",tx("nu","#fff",23,24,31,800))}],["itaú|itau","Itaú","#EC7000",function(){return T("#EC7000",tx("itaú","#003A\
8F",16,24,29,800))}],["bradesco","Bradesco","#CC092F",function(){return T("#CC092F",'<rect x="12" y="12" width="24" height="24" rx="6" fill="none" stroke="#fff"\
 stroke-width="3"/>'+tx("B","#fff",18,24,30))}],["caixa","Caixa","#0070AF",function(){return T("#0070AF",'<path d="M13 13l22 22M35 13L13 35" stroke="#fff" strok\
e-width="6" stroke-linecap="round"/><path d="M13 13l22 22" stroke="#F39200" stroke-width="3" stroke-linecap="round"/>')}],["banco do brasil|bb","Banco do Brasil",
"#F8D117",function(){return T("#F8D117",tx("BB","#0038A8",21,24,31))}],["santander","Santander","#EC0000",function(){return T("#EC0000",'<path d="M24 10c4 6 9 9\
 9 16a9 9 0 01-18 0c0-7 5-10 9-16z" fill="#fff"/><path d="M24 20c2 3 4 4 4 8a4 4 0 01-8 0c0-4 2-5 4-8z" fill="#EC0000"/>')}],["inter","Inter","#FF7A00",function(){
return T("#FF7A00",tx("inter","#fff",14.5,24,29,800))}],["c6","C6 Bank","#242424",function(){return T("#242424",tx("C6","#fff",20,24,31))}],["mercado pago|merca\
dopago","Mercado Pago","#00B1EA",function(){return T("#00B1EA",'<circle cx="24" cy="24" r="13" fill="#fff"/>'+tx("mp","#009EE3",13,24,29))}],["picpay","PicPay",
"#21C25E",function(){return T("#21C25E",tx("P","#fff",26,22,33)+'<circle cx="33" cy="16" r="3.2" fill="#fff"/>')}],["dinheiro|carteira","Dinheiro","#30D158",function(){
return T("#2BB24C",'<rect x="9" y="14" width="30" height="20" rx="4" fill="#fff" opacity=".95"/><circle cx="24" cy="24" r="5.5" fill="#2BB24C"/><circle cx="14.5\
" cy="24" r="1.6" fill="#2BB24C"/><circle cx="33.5" cy="24" r="1.6" fill="#2BB24C"/>')}]];function find(n){n=String(n||"").toLowerCase().trim();for(var i=0;i<B.
length;i++)if(B[i][0].split("|").some(function(k){return n===k||n.indexOf(k)===0||k.length>3&&n.indexOf(k)>=0}))return B[i];return null}function hex(c){c=String(
c||"#0A84FF").replace("#","");if(c.length===3)c=c.replace(/./g,"$&$&");return[parseInt(c.slice(0,2),16)||0,parseInt(c.slice(2,4),16)||0,parseInt(c.slice(4,6),16)||
0]}function gen(a){var c=a.color||"#0A84FF",r=hex(c),lum=(r[0]*299+r[1]*587+r[2]*114)/1e3,ini=String(a.name||"?").trim().split(/\s+/).slice(0,2).map(function(w){
return w[0]}).join("").toUpperCase().replace(/[<>&]/g,"");return T(c,'<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff\
" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient></defs><rect width="48" height="48" fill="url(#g)"/>'+tx(ini,lum>150?
"#111":"#fff",ini.length>1?19:24,24,31))}window.ffBankSVG=function(a){var b=find(a&&a.name);return b?b[3]():gen(a||{})};window.logoHTML=function(a,size){size=size||
40;if(a.logo)return'<img src="'+String(a.logo).replace(/"/g,"&quot;")+'" alt="" style="width:'+size+"px;height:"+size+'px;border-radius:28%" class="object-cover\
 bg-white shrink-0">';return'<span class="ffb" style="width:'+size+"px;height:"+size+'px" aria-hidden="true">'+ffBankSVG(a)+"</span>"};function pick(){[].forEach.
call(document.querySelectorAll(".ac-chip:not([data-ffb])"),function(c){c.dataset.ffb=1;var n=c.textContent.trim(),i=c.querySelector("i"),col=i?i.style.background:
"#0A84FF";var s=document.createElement("span");s.className="ffb";s.style.cssText="width:22px;height:22px;margin-right:.4rem;vertical-align:middle";s.innerHTML=ffBankSVG(
{name:n,color:col});if(i)i.replaceWith(s);else c.insertBefore(s,c.firstChild)})}var _q=0;new MutationObserver(function(){if(_q)return;_q=requestAnimationFrame(function(){
_q=0;pick()})}).observe(document.body,{childList:true,subtree:true});pick();try{if(typeof renderAccounts==="function")renderAccounts()}catch(e){}})();;(function(){
document.addEventListener("keydown",function(e){if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||e.key!=="n"&&e.key!=="N")return;var t=e.target,tag=t&&t.tagName;
if(/INPUT|TEXTAREA|SELECT/.test(tag)||t&&t.isContentEditable||document.getElementById("txEditModal"))return;e.preventDefault();try{quickAdd()}catch(_){}});var q=0;
function fix(){q=0;[].forEach.call(document.querySelectorAll("img:not([loading])"),function(i){i.loading="lazy";i.decoding="async"});[].forEach.call(document.querySelectorAll(
"button:not([aria-label])"),function(b){if(b.textContent.trim())return;var t=b.getAttribute("title")||(/edit/i.test(b.getAttribute("onclick")||"")?"Editar":/delete|del[A-Z]|remove/i.
test(b.getAttribute("onclick")||"")?"Excluir":"");if(t)b.setAttribute("aria-label",t)})}new MutationObserver(function(){if(!q)q=requestAnimationFrame(fix)}).observe(
document.body,{childList:true,subtree:true});fix()})();;window.ffEye=function(){var on=!document.body.classList.contains("hide-vals");if(typeof setPref==="funct\
ion")setPref("hideVals",on);else document.body.classList.toggle("hide-vals",on)};;(function(){"use strict";var $=function(i){return document.getElementById(i)},
N=function(v){return Number(v)||0},E=function(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;",
"'":"&#39;"}[c]})},$$=function(v){return typeof formatCurr==="function"?formatCurr(v):"R$ "+v.toFixed(2)},PAL=["#5B8DEF","#B07CF0","#F2A93B","#2EC4B6","#EF6F8B",
"#7AA2B8","#9BB84A"];function P(){var p=appState.pro=appState.pro||{};p.recurring=Array.isArray(p.recurring)?p.recurring:[];p.recDis=Array.isArray(p.recDis)?p.recDis:
[];return p}window.ffSankey=function(s,I,C,lbl){var rows=Object.keys(C).map(function(k){return{n:k,v:C[k]}}).sort(function(a,b){return b.v-a.v}),Ex=rows.reduce(
function(x,y2){return x+y2.v},0),sv=Math.max(0,I-Ex),tot=Math.max(I,Ex);var W=s.clientWidth-40||320,key=JSON.stringify([rows,I,W,lbl]);if(s.dataset.k===key)return;
s.dataset.k=key;var head='<h3>Para onde vai o dinheiro</h3><div class="sb">'+(I>0?"Receitas":"Gastos")+" · "+lbl+" ("+$$(tot)+") distribuídos por categoria</di\
v>";if(!Ex){s.innerHTML=head+'<div class="sb" style="margin:1rem 0">Sem gastos em '+lbl+".</div>";return}var items=[],oth=0,top=rows.slice(0,5);rows.slice(5).forEach(
function(x){oth+=x.v});top.forEach(function(x,i){items.push({n:x.n,v:x.v,c:window.ffCatColor?ffCatColor(x.n):PAL[i%PAL.length]})});if(oth>0)items.push({n:"Outro\
s",v:oth,c:"#8793ab"});if(sv>0)items.push({n:"Sobrou",v:sv,c:"rgb(var(--g5))"});var narrow=W<420,LW=narrow?112:170,nw=10,gap=10,pd=6,n=items.length,base=Math.max(
150,n*30),avail=base-gap*(n-1),y=pd,cum=pd,Rx=W-LW-nw;items.forEach(function(it){var h=Math.max(6,it.v/tot*avail);it.h=h;it.ly=cum;cum+=h;var sl=Math.max(h,28);
it.ry=y+(sl-h)/2;it.sy=y;y+=sl+gap-(sl>h?0:0)});var H=y-gap+pd,lh=cum-pd,svg='<svg viewBox="0 0 '+W+" "+H+'" height="'+H+'" role="img" aria-label="Distribuição \
dos gastos por categoria"><defs>'+items.map(function(it,i){return'<linearGradient id="fg'+i+'" x1="0" x2="1"><stop offset="0" stop-color="'+it.c+'" stop-opacity\
=".12"/><stop offset="1" stop-color="'+it.c+'" stop-opacity=".7"/></linearGradient>'}).join("")+"</defs><g>";items.forEach(function(it,i){var x0=nw,x1=Rx,xm=(x0+
x1)/2,a=it.ly,b=it.ly+it.h,c=it.ry,d=it.ry+it.h;svg+='<path class="fl" data-i="'+i+'" fill="url(#fg'+i+')" d="M'+x0+" "+a+"C"+xm+" "+a+" "+xm+" "+c+" "+x1+" "+c+
"L"+x1+" "+d+"C"+xm+" "+d+" "+xm+" "+b+" "+x0+" "+b+'Z"/>'});svg+='<rect class="nd" x="0" y="'+pd+'" width="'+nw+'" height="'+lh+'" rx="4" fill="rgb(var(--c-tex\
t))" opacity=".85"/>';items.forEach(function(it,i){svg+='<rect class="nd" data-i="'+i+'" x="'+Rx+'" y="'+it.ry+'" width="'+nw+'" height="'+it.h+'" rx="3" fill="'+
it.c+'"/><g class="lb" data-i="'+i+'"><text x="'+(Rx+nw+8)+'" y="'+(it.ry+it.h/2-3)+'" font-size="12" font-weight="650">'+E(it.n.length>16?it.n.slice(0,15)+"…":
it.n)+'</text><text x="'+(Rx+nw+8)+'" y="'+(it.ry+it.h/2+11)+'" font-size="10.5" opacity=".62">'+E($$(it.v))+" · "+Math.round(it.v/tot*100)+"%</text></g>"});svg+=
"</g></svg>";s.innerHTML=head+svg;var sv_=s.querySelector("svg");function hv(e){var t=e.target.closest&&e.target.closest("[data-i]");[].forEach.call(sv_.querySelectorAll(
".on"),function(x){x.classList.remove("on")});if(!t){sv_.classList.remove("hv");return}sv_.classList.add("hv");[].forEach.call(sv_.querySelectorAll('[data-i="'+
t.dataset.i+'"]'),function(x){x.classList.add("on")})}sv_.addEventListener("pointerover",hv);sv_.addEventListener("pointerdown",hv);sv_.addEventListener("pointe\
rleave",function(){hv({target:document})})};function norm(s){return String(s||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/\(\d+\/\d+\)/g,
"").replace(/[^a-z ]/g," ").replace(/\s+/g," ").trim()}function detect(){var p=P(),have={},G={},now=new Date,cur=now.getFullYear()*12+now.getMonth(),out=[];p.recurring.
forEach(function(r){have[r.type+"|"+norm(r.desc)]=1});p.recDis.forEach(function(k){have[k]=1});(appState.transactions||[]).forEach(function(t){if(!t.date||t.recId||
t.type!=="income"&&t.type!=="expense"||/Recorrente|Parcelado/.test(t.method||""))return;var nm=norm(t.desc);if(nm.length<3)return;var k=t.type+"|"+nm,mk=+t.date.
slice(0,4)*12+(+t.date.slice(5,7)-1);(G[k]=G[k]||{})[mk]=(G[k][mk]||[]).concat(t)});Object.keys(G).forEach(function(k){if(have[k])return;var ms=Object.keys(G[k]).
map(Number).sort(function(a,b){return a-b}),run=[ms[ms.length-1]];for(var i=ms.length-2;i>=0;i--){if(ms[i]===run[0]-1)run.unshift(ms[i]);else break}if(run.length<
3||cur-run[run.length-1]>1)return;var txs=run.map(function(m){return G[k][m][0]}),am=txs.map(function(t){return N(t.amount)}).sort(function(a,b){return a-b}),med=am[Math.
floor(am.length/2)],days=txs.map(function(t){return+t.date.slice(8,10)}),ok=med>0&&am.every(function(a){return Math.abs(a-med)/med<=.2})&&Math.max.apply(0,days)-
Math.min.apply(0,days)<=6;if(!ok)return;var L=txs[txs.length-1];out.push({key:k,type:L.type,desc:String(L.desc).replace(/\s*\(\d+\/\d+\)/,""),amount:med,category:L.
category,day:days.slice().sort(function(a,b){return a-b})[Math.floor(days.length/2)],last:L.date.slice(0,7),account:L.account,n:run.length})});return out.sort(function(a,b){
return b.n-a.n||b.amount-a.amount}).slice(0,3)}function sug(){var q=document.querySelector(".vd-quick"),el=$("ffSug");if(!q||typeof appState==="undefined")return;
var L=detect();if(!L.length){if(el)el.remove();return}if(!el){el=document.createElement("section");el.id="ffSug";q.parentNode.insertBefore(el,q)}var h='<h3>Cont\
as fixas detectadas</h3><div class="sb">Encontramos lançamentos que se repetem todo mês. Cadastre para o app lançar sozinho.</div>'+L.map(function(x,i){return'\
<div class="sg-it"><div class="sg-m"><b>'+E(x.desc)+"</b><small>"+(x.type==="income"?"Entrada":"Gasto")+" · "+$$(x.amount)+" · por volta do dia "+x.day+" · "+
x.n+' meses seguidos</small></div><button class="sg-no" data-no="'+i+'">Ignorar</button><button class="sg-ok" data-ok="'+i+'">Cadastrar</button></div>'}).join("");
if(el.dataset.h===h)return;el.dataset.h=h;el.innerHTML=h;el.onclick=function(e){var b=e.target.closest("button");if(!b)return;var p=P(),x=L[+(b.dataset.ok!=null?
b.dataset.ok:b.dataset.no)];if(!x)return;if(b.dataset.ok!=null){var r={id:uid(),type:x.type,desc:x.desc,amount:x.amount,category:x.category,day:x.day,start:x.last,
last:x.last};if(x.account)r.account=x.account;p.recurring.push(r);showToast("Recorrência cadastrada!");try{navigator.vibrate&&navigator.vibrate(12)}catch(_){}}else
p.recDis.push(x.key);saveData();el.dataset.h="";sug();window.ffRefRender?.()}}function all(){try{sug();var f=$("ffFlow");if(f)f.remove()}catch(e){console.warn(e)}}
if(window.__registerDashboardEnhancer)window.__registerDashboardEnhancer(all);document.addEventListener("DOMContentLoaded",all);setTimeout(all,700)})();;(function(){
"use strict";var $=function(i){return document.getElementById(i)},N=function(v){return Number(v)||0},$$=function(v){return typeof formatCurr==="function"?formatCurr(
v):"R$ "+v.toFixed(2)},E=function(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})},
cmp=function(v){try{return new Intl.NumberFormat("pt-BR",{notation:"compact",maximumFractionDigits:1}).format(v)}catch(e){return Math.round(v)}},MS=["Jan","Fev",
"Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"],MN=["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","No\
vembro","Dezembro"],WD=["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"],PAL=["#6C8CFF","#A78BFA","#F5B544","#34C3B0","#F27D96","#8FA3B8","#9CCB5B","#E8896B"],S={p:"\
m1",v:"ov",open:null},LB={m1:"Este mês",m3:"3 meses",m6:"6 meses",m12:"12 meses"},LN={m1:1,m3:3,m6:6,m12:12};var mk=function(d){return+d.slice(0,4)*12+(+d.slice(
5,7)-1)},col=function(n){var s=0;String(n).split("").forEach(function(c){s=s*31+c.charCodeAt(0)>>>0});return PAL[s%PAL.length]};window.ffCatColor=col;function range(){
var n=new Date,e=n.getFullYear()*12+n.getMonth(),l=LN[S.p];return{s:e-l+1,e,l}}function agg(s,e){var o={I:0,E:0,cat:{},inc:{},meth:{},wd:[0,0,0,0,0,0,0],wdn:[0,
0,0,0,0,0,0],days:{},mon:{},top:[],n:0};(appState.transactions||[]).forEach(function(t){if(!t.date||t.type!=="income"&&t.type!=="expense")return;var k=mk(t.date);
if(k<s||k>e)return;var a=N(t.amount),m=o.mon[k]=o.mon[k]||{i:0,e:0};if(t.type==="income"){o.I+=a;m.i+=a;var c=t.category||"Outros";o.inc[c]=(o.inc[c]||0)+a;return}
o.E+=a;m.e+=a;o.n++;var c2=t.category||"Outros";o.cat[c2]=o.cat[c2]||{v:0,tx:[]};o.cat[c2].v+=a;o.cat[c2].tx.push(t);var me=t.method||"Não informado";o.meth[me]=
(o.meth[me]||0)+a;var d=new Date(t.date+"T12:00:00").getDay();o.wd[d]+=a;o.wdn[d]++;o.days[t.date]=1;o.top.push(t)});o.top.sort(function(a,b){return N(b.amount)-
N(a.amount)});return o}function nstep(v){var q=Math.pow(10,Math.floor(Math.log10(v))),n=v/q;return(n<=1?1:n<=2?2:n<=2.5?2.5:n<=5?5:10)*q}function rows(map,total,fmt){
var ks=Object.keys(map).sort(function(a,b){return map[b]-map[a]});return ks.map(function(k,i){var v=map[k],pc=total>0?v/total*100:0;return'<div class="an-r" dat\
a-t="'+E(k+"\n"+$$(v)+" · "+pc.toFixed(0)+"%")+'"><span><b>'+E(k)+'</b></span><span class="t acc-val">'+$$(v)+" <small>"+pc.toFixed(0)+'%</small></span><div cl\
ass="br"><i style="width:'+pc+"%;background:"+(fmt?fmt(k,i):PAL[i%PAL.length])+'"></i></div></div>'}).join("")}function bars(W,mon,s,e,mode){var H=W<440?190:238,
L=48,R=6,T=10,B=22,pw=W-L-R,ph=H-T-B,n=e-s+1,gw=pw/n,vals=[],i;for(i=s;i<=e;i++){var m=mon[i]||{i:0,e:0};vals.push({k:i,i:m.i,e:m.e,r:m.i>0?(m.i-m.e)/m.i*100:null})}
var mx=mode==="r"?100:Math.max.apply(0,vals.map(function(v){return Math.max(v.i,v.e)}).concat(1)),mn=mode==="r"?Math.min(0,Math.min.apply(0,vals.map(function(v){
return v.r==null?0:v.r}))):0,st=nstep((mx-mn)/4),hi=mode==="r"?100:Math.ceil(mx/st)*st,lo=mode==="r"?Math.floor(mn/50)*50:0,Y=function(v){return T+ph-(v-lo)/(hi-
lo)*ph},g="";var ts=[];const tickStep=mode==="r"?Math.max(50,Math.ceil((hi-lo)/250)*50):st;for(let i2=0;i2<=6;i2++){const tick=mode==="r"?hi-i2*tickStep:lo+i2*tickStep;
if(tick>=lo&&tick<=hi+1e-6)ts.push(tick)}ts.forEach(function(t){var y=Math.round(Y(t))+.5;g+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+y+'" y2="'+y+'" stroke="rgb(\
var(--c-text))" opacity="'+(t===0?.25:.08)+'"/><text x="'+(L-6)+'" y="'+(y+3)+'" text-anchor="end" font-size="11" opacity=".78">'+(mode==="r"?cmp(t)+"%":cmp(t))+
"</text>"});var bw=Math.min(22,gw*(mode==="r"?.5:.32));vals.forEach(function(v,j){var cx=L+gw*j+gw/2,lab=MS[v.k%12],tip=lab+"/"+Math.floor(v.k/12)+"\n"+(mode===
"r"?"Poupança "+(v.r==null?"—":v.r.toFixed(0)+"%"):"Receitas "+$$(v.i)+"\nDespesas "+$$(v.e)+"\nEconomia "+$$(v.i-v.e));g+='<rect x="'+(cx-gw/2)+'" y="'+T+'"\
 width="'+gw+'" height="'+ph+'" fill="transparent" data-t="'+E(tip)+'"/>';if(mode==="r"){if(v.r==null)return;var r=v.r,y0=Y(0),y1=Y(r);g+='<rect x="'+(cx-bw/2)+
'" y="'+Math.min(y0,y1)+'" width="'+bw+'" height="'+Math.abs(y1-y0)+'" rx="4" fill="'+(r>=0?"rgb(var(--g5))":"var(--chart-out)")+'" pointer-events="none"/>'}else{
var yi=Y(v.i),ye=Y(v.e),y0b=Y(0);g+='<rect x="'+(cx-bw-1)+'" y="'+yi+'" width="'+bw+'" height="'+Math.max(0,y0b-yi)+'" rx="4" fill="var(--chart-in)" pointer-eve\
nts="none"/><rect x="'+(cx+1)+'" y="'+ye+'" width="'+bw+'" height="'+Math.max(0,y0b-ye)+'" rx="4" fill="var(--chart-out)" opacity=".9" pointer-events="none"/>'}
if(gw>=34||j%Math.ceil(32/gw)===(n-1)%Math.ceil(32/gw))g+='<text x="'+cx+'" y="'+(H-6)+'" text-anchor="middle" font-size="11" opacity=".78">'+lab+"</text>"});return'\
<svg viewBox="0 0 '+W+" "+H+'" height="'+H+'">'+g+"</svg>"}function wdChart(W,o){var H=150,L=8,R=8,T=8,B=22,pw=W-L-R,ph=H-T-B,mx=Math.max.apply(0,o.wd.concat(1)),
order=[1,2,3,4,5,6,0],gw=pw/7,bw=Math.min(30,gw*.55),g="",im=o.wd.indexOf(mx);order.forEach(function(d,j){var cx=L+gw*j+gw/2,h=o.wd[d]/mx*ph;g+='<rect x="'+(cx-
gw/2)+'" y="'+T+'" width="'+gw+'" height="'+ph+'" fill="transparent" data-t="'+E(WD[d]+"\n"+$$(o.wd[d])+"\n"+o.wdn[d]+" lançamentos")+'"/><rect x="'+(cx-bw/2)+
'" y="'+(T+ph-h)+'" width="'+bw+'" height="'+h+'" rx="5" fill="'+(d===im?"rgb(var(--g5))":"rgb(var(--c-text))")+'" opacity="'+(d===im?1:.22)+'" pointer-events="\
none"/><text x="'+cx+'" y="'+(H-6)+'" text-anchor="middle" font-size="11" opacity=".8">'+WD[d]+"</text>"});return'<svg viewBox="0 0 '+W+" "+H+'" height="'+H+'">'+
g+"</svg>"}function hl(o,pv,r){var L=[],f=function(t,k2){L.push([t,k2])},e12=agg(r.e-11,r.e),neg=0,mths=0;for(var k=r.e-11;k<=r.e;k++){var m=e12.mon[k];if(m&&(m.
i||m.e)){mths++;if(m.e>m.i)neg++}}var nw=new Date,dm=new Date(nw.getFullYear(),nw.getMonth()+1,0).getDate(),dd=nw.getDate(),pj=S.p==="m1"&&dd<dm&&dd>=3&&o.E>0?o.
E/dd*dm:0;if(pj){f("No ritmo atual (dia "+dd+" de "+dm+"), você fecha o mês gastando cerca de "+$$(pj)+(o.I>0?" e sobrando "+$$(Math.max(0,o.I-pj)):"")+".",o.
I>0&&pj>o.I?"bad":"neu")}if(pv.E>0){var eE=pj||o.E,d=(eE-pv.E)/pv.E*100;f("Gastos "+(pj?"devem ":"")+(d>=0?pj?"subir ":"subiram ":pj?"cair ":"caíram ")+Math.abs(
d).toFixed(0)+"% ("+$$(Math.abs(eE-pv.E))+") em relação ao período anterior.",d>5?"bad":d<-5?"good":"neu")}var ks=Object.keys(o.cat).sort(function(a,b){return o.
cat[b].v-o.cat[a].v});if(ks.length)f(ks[0]+" concentra "+(o.cat[ks[0]].v/o.E*100).toFixed(0)+"% dos seus gastos ("+$$(o.cat[ks[0]].v)+").","neu");var up=ks.map(
function(k2){var q=pv.cat[k2]?pv.cat[k2].v:0;return{k:k2,d:o.cat[k2].v-q,p:q>0?(o.cat[k2].v-q)/q*100:null}}).filter(function(x){return x.p!=null&&x.d>=50&&x.p>=
25}).sort(function(a,b){return b.d-a.d})[0];if(up)f(up.k+" subiu "+up.p.toFixed(0)+"% ("+$$(up.d)+" a mais) e merece atenção.","bad");if(mths>=3)f(neg?"Em "+neg+
" de "+mths+" meses recentes os gastos passaram das receitas.":"Nos últimos "+mths+" meses os gastos ficaram sempre abaixo das receitas.",neg?"bad":"good");return L.
slice(0,4)}function spark(o,r){var W=210,H=84,ks=[],k;for(k=r.e-5;k<=r.e;k++)ks.push(k);var mon=agg(r.e-5,r.e).mon,vs=ks.map(function(k2){var m=mon[k2]||{i:0,e:0};
return m.i-m.e}),mx=Math.max.apply(0,vs.map(Math.abs).concat(1)),mid=H/2-6,g="",bw=22,gw=W/6;vs.forEach(function(v,i){var hh=Math.max(3,Math.abs(v)/mx*(mid-4)),
x=gw*i+(gw-bw)/2,y=v>=0?mid-hh:mid;g+='<rect x="'+gw*i+'" y="0" width="'+gw+'" height="'+H+'" fill="transparent" data-t="'+E(MS[ks[i]%12]+"/"+Math.floor(ks[i]/12)+
"\nEconomia "+$$(v))+'"/><rect x="'+x+'" y="'+y+'" width="'+bw+'" height="'+hh+'" rx="6" fill="'+(v>=0?"rgb(var(--g5))":"var(--chart-out)")+'" opacity="'+(i===5?
1:.45)+'" pointer-events="none"/><text x="'+(x+bw/2)+'" y="'+(H-2)+'" text-anchor="middle" font-size="10.5" opacity=".76">'+MS[ks[i]%12]+"</text>"});return'<svg\
 viewBox="0 0 '+W+" "+H+'" width="'+W+'" height="'+H+'"><line x1="0" x2="'+W+'" y1="'+mid+'" y2="'+mid+'" stroke="rgb(var(--c-text))" opacity=".15"/>'+g+"</svg>"}
function hero(o,pv,r){var sv=o.I-o.E,ps=pv.I-pv.E,rate=o.I>0?sv/o.I*100:null,d=sv-ps,has=pv.I||pv.E;return'<div class="an-h"><div class="l"><small>Resultado · '+
LB[S.p].toLowerCase()+'</small><b class="acc-val '+(sv>=0?"pos":"neg")+'">'+$$(sv)+'</b><div class="cp">'+(rate==null?"":"<span>Poupança "+rate.toFixed(0)+"%</\
span>")+(has?'<span class="'+(d>=0?"up":"dn")+'">'+(d>=0?"▲ ":"▼ ")+$$(Math.abs(d))+" vs período anterior</span>":"")+'</div></div><div class="r an-chart">'+
spark(o,r)+"<small>Economia dos últimos 6 meses</small></div></div>"}function tiles(o,r){var rate=o.I>0?(o.I-o.E)/o.I*100:null,m=r.l;return'<div class="an-g3">\
<div class="ex-k"><small>Receitas</small><b class="acc-val">'+$$(o.I)+"</b>"+(m>1?'<em class="mu">média '+$$(o.I/m)+"/mês</em>":"")+'</div><div class="ex-k"><\
small>Despesas</small><b class="acc-val">'+$$(o.E)+"</b>"+(m>1?'<em class="mu">média '+$$(o.E/m)+"/mês</em>":"")+'</div><div class="ex-k"><small>Poupança</sma\
ll><b>'+(rate==null?"—":rate.toFixed(0)+"%")+'</b><div class="ex-bar"><i style="width:'+Math.max(0,Math.min(100,rate||0))+'%"></i></div></div></div>'}function view(){
var r=range(),o=agg(r.s,r.e),W=Math.max(260,$("ffAnBody")?$("ffAnBody").clientWidth:340),v=S.v,h="";var none=!o.I&&!o.E;if(none&&v!=="cmp"&&v!=="evo")return'<di\
v class="an-c an-em">Sem lançamentos em '+LB[S.p].toLowerCase()+".</div>";if(v==="ov"){var H=hl(o,agg(r.s-r.l,r.s-1),r);h='<div class="an-overview">'+hero(o,agg(
r.s-r.l,r.s-1),r)+tiles(o,r)+"</div>"+(H.length?'<div class="an-c an-highlights"><h3>Destaques</h3><div class="sb">O que mudou em '+LB[S.p].toLowerCase()+"</div\
>"+H.map(function(x){return'<div class="an-r"><i style="width:.55rem;height:.55rem;border-radius:50%;margin-top:0;background:'+(x[1]==="bad"?"var(--chart-out)":
x[1]==="good"?"rgb(var(--g5))":"rgb(var(--c-text)/.35)")+'"></i><span>'+E(x[0])+"</span></div>"}).join("")+"</div>":"")+'<div class="an-c" id="anFlow"></div><di\
v class="an-2"><div class="an-c"><h3>De onde vem o dinheiro</h3><div class="sb">Receitas por categoria</div>'+(o.I?rows(o.inc,o.I,function(k,i){return PAL[i%PAL.
length]}):'<div class="an-em">Sem receitas no período.</div>')+'</div><div class="an-c"><h3>Formas de pagamento</h3><div class="sb">Como você pagou seus gastos\
</div>'+(o.E?rows(o.meth,o.E):'<div class="an-em">Sem gastos no período.</div>')+"</div></div>"}else if(v==="cat"){var prev=agg(r.s-r.l,r.s-1),ks=Object.keys(o.
cat).sort(function(a,b){return o.cat[b].v-o.cat[a].v});h='<div class="an-c"><h3>Gastos por categoria</h3><div class="sb">'+LB[S.p]+" · variação contra o período\
 anterior de mesma duração. Toque para ver os maiores lançamentos.</div>"+(ks.length?ks.map(function(k,i){var c=o.cat[k],pv=prev.cat[k]?prev.cat[k].v:0,d=pv>
0?(c.v-pv)/pv*100:null,pc=o.E>0?c.v/o.E*100:0;return'<div class="an-r" data-k="'+E(k)+'" style="cursor:pointer"><span><b>'+E(k)+"</b> <small>"+c.tx.length+' lan\
ç.</small></span><span class="t acc-val">'+$$(c.v)+" <small>"+pc.toFixed(0)+"%</small> "+(d==null?"":'<small class="'+(d>0?"an-up":"an-dn")+'">'+(d>0?"▲":"▼")+
Math.abs(d).toFixed(0)+"%</small>")+'</span><div class="br"><i style="width:'+pc+"%;background:"+col(k,i)+'"></i></div>'+(S.open===k?'<div class="dt">'+c.tx.slice().
sort(function(a,b){return N(b.amount)-N(a.amount)}).slice(0,5).map(function(t){return'<div style="display:flex;justify-content:space-between;gap:.6rem;padding:.\
15rem 0"><span>'+E(t.desc)+" <small>"+t.date.split("-").reverse().join("/")+'</small></span><span class="acc-val">'+$$(N(t.amount))+"</span></div>"}).join("")+"\
</div>":"")+"</div>"}).join(""):'<div class="an-em">Sem gastos no período.</div>')+"</div>"}else if(v==="evo"){var e12=r.e,s12=e12-11,m12=agg(s12,e12);h='<div \
class="an-c an-chart"><h3>Receitas × despesas</h3><div class="sb">Últimos 12 meses</div>'+bars(W-40,m12.mon,s12,e12,"v")+'<div class="an-legend"><span style="\
color:var(--chart-in)">●</span> Receitas &nbsp; <span style="color:var(--chart-out)">●</span> Despesas</div></div><div class="an-c an-chart"><h3>Taxa de poupanç\
a</h3><div class="sb">Quanto da receita sobrou em cada mês</div>'+bars(W-40,m12.mon,s12,e12,"r")+"</div>"}else if(v==="pad"){var dias=r.l===1?new Date().getDate():
Math.round((r.e-r.s+1)*30.4),nd=Object.keys(o.days).length,mx=o.wd.indexOf(Math.max.apply(0,o.wd)),tp=o.top[0],tk=o.n?o.E/o.n:0;h='<div class="an-c an-chart"><h\
3>Gastos por dia da semana</h3><div class="sb">Em que dia você mais gasta · '+LB[S.p]+"</div>"+wdChart(W-40,o)+'</div><div class="an-c"><h3>Seu padrão de gast\
os</h3><div class="sb">Números do período</div><div class="an-st"><div><small>Dia mais caro</small><b>'+["Domingo","Segunda","Terça","Quarta","Quinta","Sexta",
"Sábado"][mx]+'</b></div><div><small>Ticket médio</small><b class="acc-val">'+$$(tk)+'</b></div><div><small>Gasto médio por dia</small><b class="acc-val">'+$$(
o.E/Math.max(1,dias))+"</b></div><div><small>Dias com gasto</small><b>"+nd+" de "+dias+'</b></div><div style="grid-column:1/-1"><small>Maior gasto</small><b>'+(tp?
E(tp.desc)+' · <span class="acc-val">'+$$(N(tp.amount))+"</span>":"—")+'</b></div></div></div><div class="an-c"><h3>Maiores gastos</h3><div class="sb">Os 5 m\
aiores lançamentos do período</div>'+o.top.slice(0,5).map(function(t,i){return'<div class="an-r"><span><b>'+E(t.desc)+"</b> <small>"+E(t.category||"")+" · "+
t.date.split("-").reverse().join("/")+'</small></span><span class="t acc-val">'+$$(N(t.amount))+"</span></div>"}).join("")+"</div>"}return h}function render(){var t=$(
"tab-analysis");if(!t||typeof appState==="undefined")return;var el=$("ffAn");if(!el){el=document.createElement("div");el.id="ffAn";chartEvents(el);t.insertBefore(
el,t.firstChild)}var VS=[["ov","Visão geral"],["cat","Categorias"],["evo","Evolução"],["pad","Padrões"],["cmp","Comparar"]];el.innerHTML='<div class="an-bar\
"><div class="an-seg" role="group" aria-label="Tipo de análise">'+VS.map(function(x){return'<button data-v="'+x[0]+'" class="'+(S.v===x[0]?"on":"")+'">'+x[1]+"\
</button>"}).join("")+"</div>"+(S.v==="cmp"||S.v==="evo"?"":'<div class="an-per" role="group" aria-label="Período da análise">'+Object.keys(LB).map(function(k){
return'<button data-p="'+k+'" class="'+(S.p===k?"on":"")+'">'+LB[k]+"</button>"}).join("")+"</div>")+'</div><div id="ffAnBody"></div><div class="an-tip" id="anT\
ip"></div>';for(const button of el.querySelectorAll(".an-bar button"))button.setAttribute("aria-pressed",String(button.classList.contains("on")));var nb=$("nb-a\
nalysis");if(nb)nb.style.display=S.v==="cmp"?"":"none";t.dataset.v=S.v;[$("pageSubtitle"),document.querySelector("#mobileHeader p")].forEach(function(s){if(s)s.
textContent="Para onde vai o dinheiro, tendências e padrões"});var b=$("ffAnBody");b.innerHTML=S.v==="cmp"?"":view();for(const plot of b.querySelectorAll(".an\
-chart svg")){const bars2=plot.querySelectorAll("rect[data-t]");if(!bars2.length)continue;plot.setAttribute("role","group");plot.setAttribute("aria-label",plot.
closest(".an-c")?.querySelector("h3")?.textContent||"Economia mensal");bars2.forEach((bar,i)=>{bar.setAttribute("role","img");bar.setAttribute("aria-label",bar.
dataset.t);bar.setAttribute("tabindex",i===0?"0":"-1")})}var f=$("anFlow");if(f&&window.ffSankey){var r=range(),o=agg(r.s,r.e),C={};Object.keys(o.cat).forEach(function(k){
C[k]=o.cat[k].v});window.ffSankey(f,o.I,C,LB[S.p].toLowerCase()==="este mês"?MN[new Date().getMonth()]:"últimos "+LB[S.p])}}document.addEventListener("click",
function(e){var a=e.target.closest("#ffAn");if(!a)return;var b=e.target.closest("[data-v],[data-p],[data-k]");if(!b)return;if(b.dataset.v){S.v=b.dataset.v;S.open=
null}else if(b.dataset.p)S.p=b.dataset.p;else S.open=S.open===b.dataset.k?null:b.dataset.k;const focused=b.matches(":focus-visible");render();const selected=b.dataset.
k?[...a.querySelectorAll("[data-k]")].find(x=>x.dataset.k===b.dataset.k):a.querySelector(b.dataset.p?".an-per .on":".an-seg .on");if(focused&&selected)selected.
focus({preventScroll:true});if(selected?.parentElement.scrollWidth>selected?.parentElement.clientWidth)selected.parentElement.scrollLeft=selected.offsetLeft-selected.
parentElement.clientWidth/2+selected.offsetWidth/2});function dismissTip(){const tip=$("anTip");if(tip)tip.style.opacity=0}function showTip(bar,x,y){const tip=$(
"anTip");if(!tip||!bar)return dismissTip();tip.textContent=bar.dataset.t;tip.style.opacity=1;tip.style.left=Math.max(8,Math.min(innerWidth-tip.offsetWidth-8,x-tip.
offsetWidth/2))+"px";tip.style.top=Math.max(8,y-tip.offsetHeight-12)+"px"}function chartEvents(el){const barFor=event=>event.target.closest("rect[data-t]");const pointer=event=>showTip(
barFor(event),event.clientX,event.clientY);el.addEventListener("pointermove",pointer);el.addEventListener("pointerdown",pointer);el.addEventListener("pointerlea\
ve",e=>{if(e.pointerType==="mouse")dismissTip()});el.addEventListener("focusin",e=>{const bar=barFor(e);if(!bar)return;const rect=bar.getBoundingClientRect();showTip(
bar,rect.left+rect.width/2,rect.top+rect.height/3)});el.addEventListener("focusout",dismissTip);el.addEventListener("keydown",e=>{if(e.key==="Escape")return dismissTip();
const bar=barFor(e);if(!bar||!["ArrowLeft","ArrowRight","Home","End"].includes(e.key))return;e.preventDefault();const bars2=[...bar.closest("svg").querySelectorAll(
"rect[data-t]")];const index=bars2.indexOf(bar);const next={ArrowLeft:index-1,ArrowRight:index+1,Home:0,End:bars2.length-1}[e.key];if(!bars2[next])return;bar.setAttribute(
"tabindex","-1");bars2[next].setAttribute("tabindex","0");bars2[next].focus({preventScroll:true})});document.querySelector("main").addEventListener("scroll",dismissTip,
{passive:true})}function sync(){var t=$("tab-analysis");if(t&&!t.classList.contains("hidden")&&!t.dataset.on){t.dataset.on=1;render()}else if(t&&t.classList.contains(
"hidden"))delete t.dataset.on}window.addEventListener("load",()=>{const section=$("tab-analysis");if(section)new MutationObserver(sync).observe(section,{attributes:true,
attributeFilter:["class"]});sync()},{once:true});function place(){var b=$("nav-analysis"),x=$("nav-history")||$("nav-expenses");if(b&&x&&x.parentNode)x.parentNode.
insertBefore(b,x.nextSibling)}place();window.addEventListener("load",function(){place();setTimeout(place,600);setTimeout(place,2e3)});var nv=document.getElementById(
"ng-0");if(nv)new MutationObserver(function(){var x=$("nav-history"),b=$("nav-analysis");if(b&&x&&b.previousSibling!==x)place()}).observe(nv,{childList:true});window.
addEventListener("load",function(){setTimeout(place,50)});var rz;window.addEventListener("resize",function(){clearTimeout(rz);rz=setTimeout(function(){var t=$("\
tab-analysis");if(t&&!t.classList.contains("hidden"))render()},150)})})();;(function(){"use strict";var $=function(i){return document.getElementById(i)},N=function(v){
return Number(v)||0},pad=function(n){return String(n).padStart(2,"0")},MS=["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"],E=function(s){
return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})},$$=function(v){return typeof formatCurr===
"function"?formatCurr(v):"R$ "+v.toFixed(2)},SV=function(p){return'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="r\
ound" stroke-linejoin="round">'+p+"</svg>"};var IC={s:SV('<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>'),b:SV('<path d="M6 8a6 6 0 0 1 12 0c0 7 3 \
9 3 9H3s3-2 3-9M10 21a2 2 0 0 0 4 0"/>'),g:SV('<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>'),u:SV('<path d="M7 17L17 7M8 7h9v9"/>'),d:SV('<path d="M17 7L7 17M16 17H7\
V8"/>'),c:SV('<path d="M7 10l5 5 5-5"/>'),p:SV('<path d="M12 5v14M5 12h14"/>')};var NAV=[["dashboard","Dashboard"],["incomes","Entradas"],["expenses","Gastos"],
["history","Histórico"],["analysis","Análises"],["accounts","Contas"],["piggybanks","Cofrinhos"]];var MORE=[["fxnw","Patrimônio","tab"],["fxcr","Cripto","tab"],
["settings","Configurações","tab"],["btnStatement","Importar extrato","btn"],["btnPdf","Gerar PDF","btn"],["nvBtn","Sincronização","btn"],["hideValsBtn","Oc\
ultar valores","btn"]];function cur(){var a=[].slice.call(document.querySelectorAll('main > [id^="tab-"]')).filter(function(e){return e.offsetParent!==null&&!e.
classList.contains("hidden")})[0];return a?a.id.slice(4):"dashboard"}let previousHeader;function top(){var el=$("ffTop");if(!el){el=document.createElement("head\
er");el.id="ffTop";document.body.insertBefore(el,document.body.firstChild)}var nm=typeof appState!=="undefined"&&appState.settings&&appState.settings.name||"Vis\
itante",ini=(nm.trim()[0]||"F").toUpperCase(),c=cur();const logo=$("brandLogo")?.innerHTML||"F";const key=JSON.stringify([nm,c,logo,appState.settings?.lang]);if(key===
previousHeader&&el.firstElementChild)return;previousHeader=key;el.innerHTML=`<button class="lo" onclick="switchTab('dashboard')"><i>`+logo+"</i>Nexus</button><n\
av>"+NAV.map(function(n){return'<button type="button" data-t="'+n[0]+'" aria-current="'+(n[0]===c?"page":"false")+'" class="'+(n[0]===c?"on":"")+'">'+n[1]+"</bu\
tton>"}).join("")+'</nav><div class="rt"><button type="button" class="nx-quick-wide" onclick="quickAdd()" aria-label="Novo lançamento">+</button><button class="\
ib" id="ffTs" aria-label="Buscar">'+IC.s+'</button><button class="ib nf-bell" id="ffTb" aria-label="Notificações">'+IC.b+'<span class="nf-badge"></span></butt\
on><div class="mo"><button class="pf" id="ffTp"><i>'+E(ini)+"</i><span>"+E(nm.split(" ")[0])+"</span>"+IC.c.replace("<svg",'<svg style="width:.9rem;height:.9rem\
"')+'</button><div class="mm" id="ffTm">'+MORE.map(function(m){return'<button type="button" data-m="'+m[0]+'" data-k="'+m[2]+'">'+m[1]+"</button>"}).join("")+"<\
/div></div></div>";window.refreshNotificationBadge?.();el.onclick=function(e){var b=e.target.closest("button");if(!b)return;var t=b.dataset.t,m=b.dataset.m;if(t){
switchTab(t);return}if(m){$("ffTm").classList.remove("on");if(b.dataset.k==="tab")switchTab(m);else{var x=$(m);if(x)x.click()}return}if(b.id==="ffTp"){$("ffTm").
classList.toggle("on");return}if(b.id==="ffTs"){var s=document.querySelector(".sk-sbtn");if(s)s.click();return}if(b.id==="ffTb"){window.ffNfToggle(b)}}}document.
addEventListener("click",function(e){var m=$("ffTm");if(m&&!e.target.closest("#ffTp,#ffTm"))m.classList.remove("on")});function ref(){var n=new Date,yv=$("filte\
rYear"),mv=$("filterMonth"),y=yv&&+yv.value||n.getFullYear(),m=mv&&mv.value;return{y,m:m===""||m==null||m==="all"?y===n.getFullYear()?n.getMonth():11:+m}}function col(n){
try{return window.ffCatColor?window.ffCatColor(n):"#8FA3B8"}catch(e){return"#8FA3B8"}}function nice(v){var q=Math.pow(10,Math.floor(Math.log10(v||1))),n=v/q;return(n<=
1?1:n<=2?2:n<=5?5:10)*q}function summarize(transactions,year,current,previous,today){const months=Array.from({length:12},()=>[0,0]);const cat=Object.create(null),
recent=[],flow=new Map,prior=[0,0];let net=0,annualNet=0;for(const t of transactions){if(!t.date||t.type!=="income"&&t.type!=="expense")continue;const value=N(t.
amount),index=t.type==="income"?0:1;const key=t.date.slice(0,7),m=Number(key.slice(5))-1;if(Number(key.slice(0,4))===year&&months[m]){months[m][index]+=value;annualNet+=
index?-value:value}if(key===previous)prior[index]+=value;if(key===current){net+=index?-value:value;if(index){const name=t.category||"Outros";cat[name]=(cat[name]||
0)+value}const pair=flow.get(t.account)||{income:0,expense:0};pair[t.type]+=value;flow.set(t.account,pair)}if(t.date<=today&&(recent.length<6||t.date>recent[5].
date)){let i=recent.length;while(i>0&&recent[i-1].date<t.date)i--;recent.splice(i,0,t);if(recent.length>6)recent.pop()}}return{months,cat,flow,prior,recent,net,
annualNet}}let flowMode="bars";function chart(months,selected){const max=Math.max(0,...months.flat());const limit=nice(max||1);const compact=new Intl.NumberFormat(
window.__locale?.()||"pt-BR",{notation:"compact",maximumFractionDigits:1});const labels=Array.from({length:5},(_,k)=>compact.format(limit*k/4));const gutter=Math.
max(38,Math.max(...labels.map(x=>x.length))*6.5+10);const money=months[selected];const bars=months.map((pair,m)=>`
 <div class="nx-month" data-index="${m}" data-active="${m===selected}">
   ${pair.map((v,i)=>`<i class="nx-point nx-series-${i}" style="bottom:${100*v/limit}%"></i>`).join("")}
   <div class="nx-columns" aria-hidden="true">${pair.map((v,i)=>`<i class="nx-series-${i}" style="height:${Math.max(0,100*v/limit)}%;animation-delay:${m*8}ms"><\
/i>`).join("")}</div>
   <span>${MS[m]}</span><small>${MS[m].slice(0,1)}</small>
 </div>`).join("");return`<section class="nx-annual" data-mode="${flowMode}" aria-label="Movimentação mensal">
  <div class="nx-caption"><strong>Fluxo mensal</strong>
   ${max?`<div class="nx-modes" role="group" aria-label="Visualização do fluxo">
   <button type="button" data-mode="bars" aria-label="Barras" title="Barras"><svg viewBox="0 0 24 24"><path d="M5 19V9m7 10V4m7 15v-7"/></svg></button>
   <button type="button" data-mode="lines" aria-label="Linhas" title="Linhas"><svg viewBox="0 0 24 24"><path d="m3 17 6-8 5 4 7-9"/></svg></button></div>`:""}<d\
iv class="nx-step">
   <button type="button" aria-label="Mês anterior do gráfico" data-step="-1">‹</button>
   <output>${MS[selected]}</output>
   <button type="button" aria-label="Próximo mês do gráfico" data-step="1">›</button>
  </div></div>
  <div class="nx-totals" aria-live="polite">${["Entradas","Gastos"].map((name,i)=>`<div><span><i class="nx-series-${i}"></i>${name}</span><b class="acc-val">${$$(
money[i])}</b></div>`).join("")}</div>
  ${max?`<div class="nx-plot" style="margin-inline-start:${gutter}px" tabindex="0" role="slider" aria-label="Mês do fluxo" aria-valuemin="1" aria-valuemax="12" \
aria-valuenow="${selected+1}" aria-valuetext="${MS[selected]}">
   <svg class="nx-lines" viewBox="0 0 1200 200" preserveAspectRatio="none" aria-hidden="true">
    ${[0,1].map(i=>`<polyline points="${months.map((pair,m)=>[(m+.5)*100,200-200*pair[i]/limit].join(",")).join(" ")}" vector-effect="non-scaling-stroke" stroke\
-width="3" fill="none" stroke-linejoin="round" stroke-linecap="round" stroke="${i?"var(--flow-out)":"var(--flow-in)"}"/>`).join("")}
   </svg>
   ${[0,1,2,3,4].map(k=>`<div class="nx-tick" aria-hidden="true" style="bottom:${k*25}%"><span>${labels[k]}</span></div>`).join("")}
   ${bars}</div>`:'<p class="nx-none">O gráfico aparece após o primeiro lançamento do ano.</p>'}
 </section>`}function wire(months,selected,year){const root=document.querySelector("#ffD .nx-annual");if(!root)return;const nodes=[...root.querySelectorAll(".nx\
-month")];const values=root.querySelectorAll(".nx-totals b");const output=root.querySelector("output");function choose(m){if(m===selected||!months[m])return;if(nodes.
length){nodes[selected].dataset.active="false";nodes[m].dataset.active="true"}selected=m;output.textContent=MS[m];plot?.setAttribute("aria-valuenow",m+1);plot?.
setAttribute("aria-valuetext",MS[m]);values.forEach((node,i)=>{node.textContent=$$(months[m][i])});if(!document.documentElement.hasAttribute("data-noanim")&&!matchMedia(
"(prefers-reduced-motion: reduce)").matches)root.querySelector(".nx-totals").animate?.([{opacity:.5,transform:"translateY(3px)"},{opacity:1,transform:"none"}],{
duration:160,easing:"ease-out"})}root.querySelectorAll("[data-step]").forEach(btn=>btn.onclick=()=>choose((selected+Number(btn.dataset.step)+12)%12));const plot=root.
querySelector(".nx-plot");if(!plot)return;const details=document.createElement("button");details.className="nx-inspect";details.type="button";details.setAttribute(
"aria-haspopup","dialog");details.textContent="Ver lançamentos do mês  →";details.onclick=()=>window.nexusMonth?.(year+"-"+pad(selected+1),appState.transactions.
filter(t=>t.date&&["income","expense"].includes(t.type)));root.append(details);const modes=root.querySelectorAll("button[data-mode]");function change(mode){root.
dataset.mode=flowMode=mode;modes.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.mode===mode)))}modes.forEach(b=>b.onclick=()=>change(b.dataset.mode));
change(flowMode);plot.onkeydown=e=>{const next={ArrowRight:selected+1,ArrowUp:selected+1,ArrowLeft:selected-1,ArrowDown:selected-1,Home:0,End:11};if(!Object.hasOwn(
next,e.key))return;e.preventDefault();choose(Math.max(0,Math.min(11,next[e.key])))};function inspect(e){const rect=plot.getBoundingClientRect();choose(Math.max(
0,Math.min(11,Math.floor((e.clientX-rect.left)*12/rect.width))))}plot.addEventListener("pointerdown",e=>{if(e.button===0)inspect(e)});plot.addEventListener("poi\
ntermove",e=>{if(e.buttons===1)inspect(e)})}function ico(c,t){var m;try{m=catMeta(c,t)}catch(e){m=null}return m&&m[1]?'<i class="fa-'+(m[0]||"solid")+" fa-"+m[1]+
'"></i>':E((c||"?")[0].toUpperCase())}function when(d){var t=new Date,k=t.getFullYear()+"-"+pad(t.getMonth()+1)+"-"+pad(t.getDate()),y=new Date(t.getTime()-864e5),
ky=y.getFullYear()+"-"+pad(y.getMonth()+1)+"-"+pad(y.getDate());return d===k?"Hoje":d===ky?"Ontem":d.slice(8,10)+"/"+d.slice(5,7)+"/"+d.slice(0,4)}function savingsPanel(goals){
const{totalPiggy,target,funded,goalsPct}=savingsOverview(goals);const highlights=[...goals].sort((a,b)=>N(b.amount)-N(a.amount)).slice(0,3);const rows=highlights.
map(p=>{const amount=N(p.amount);const limit=N(p.target);const pct=limit>0?Math.max(0,Math.min(100,Math.round(amount/limit*100))):null;const icon=/^fa-[a-z0-9-]+$/.
test(p.icon)?p.icon:"fa-piggy-bank";return`<li class="nx-goal">
        <span class="nx-goal-icon" aria-hidden="true"><i class="fa-solid ${icon}"></i></span>
        <div><div class="nx-goal-title"><strong>${E(p.name||"Cofrinho")}</strong>
        ${pct===null?"":`<b class="acc-val">${pct}%</b>`}</div>
        <small class="acc-val">${$$(amount)}${limit>0?" de "+$$(limit):""}</small>
        ${pct===null?"":`<div class="nx-track acc-val" aria-hidden="true"><i style="width:${pct}%"></i></div>`}</div>
      </li>`}).join("");return`<section class="cd nx-savings" aria-labelledby="nxSavingsTitle">
      <div class="tl"><h3 class="tt" id="nxSavingsTitle">Saldo em cofrinhos <span class="pill">${goals.length}</span></h3></div>
      <div class="nx-saved">
        <div class="nx-dial" style="--progress:${Math.max(0,goalsPct)}%">
          ${target>0?`<strong class="acc-val">${goalsPct}%</strong>`:'<i class="fa-solid fa-piggy-bank" aria-hidden="true"></i>'}
        </div>
        <div><small>Total guardado</small><b class="acc-val">${$$(totalPiggy)}</b>
        ${target>0?`<small class="acc-val">Metas · ${$$(funded)} de ${$$(target)}</small>`:""}</div>
      </div>
      ${rows?`<ul class="nx-goals">${rows}</ul>`:'<p class="nx-goal-empty">Crie um cofrinho para acompanhar sua primeira meta.</p>'}
      <button type="button" class="nx-open-goals" onclick="switchTab('piggybanks')">${goals.length?"Ver cofrinhos":"Abrir cofrinhos"} <span aria-hidden="true">→\
</span></button>
    </section>`}function stack(balances,total,flow,month){const all=appState.accounts||[];const ac=all.slice().sort((a,b)=>balances.get(b)-balances.get(a)).slice(
0,4);if(!ac.length)return'<div class="em"><div>Cadastre suas contas para vê-las aqui<br><button class="pill" style="margin-top:.7rem" onclick="acGo()">Cadastrar\
 contas</button></div></div>';const period=month.slice(5)+"/"+month.slice(0,4);let h='<div class="nx-wallet">';ac.forEach((a,i)=>{const totals=flow.get(a.id)||{
income:0,expense:0};const name=E(a.name||"Conta");const theme=/mercado pago/i.test(a.name)?"sea":/nubank/i.test(a.name)?i%2?"iris":"plum":["ink","sea","iris","p\
lum"][i%4];const logo=window.logoHTML?.(a,32)||name[0];const balanceText=$$(balances.get(a));h+='<div class="nx-account"><button type="button" class="nx-bank '+
theme+'" aria-pressed="false" title="Virar cartão para ver o movimento do mês" style="--order:'+i+'"><span class="nx-turn"><span class="nx-face"><span class="\
nx-id"><span class="nx-logo">'+logo+"</span><strong>"+name+'</strong></span><span class="nx-money acc-val'+(balanceText.length>13?" nx-long":"")+'">'+balanceText+
'</span><span class="nx-flip"><span>Movimento</span><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-li\
necap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 9a8 8 0 1 0 0 6M20 3v6h-6"/></svg></span></span><span class="nx-face nx-reverse" aria-hidd\
en="true"><span class="nx-id"><strong>'+name+"</strong><span>"+period+'</span></span><span class="nx-flows"><span>↙ Entradas<b class="acc-val">'+$$(totals.income)+
'</b></span><span>↗ Gastos<b class="acc-val">'+$$(totals.expense)+'</b></span></span></span></span></button><button type="button" class="nx-statement" data-ac\
count="'+E(a.id)+'" aria-label="Abrir extrato de '+name+'" title="Abrir extrato"><i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i></butt\
on></div>'});return h+`</div><button type="button" class="ctot" onclick="switchTab('accounts')"><span>`+(all.length>ac.length?"Ver todas as ":"Total em ")+all.length+
(all.length===1?" conta":" contas")+' →</span><b class="acc-val">'+$$(total)+"</b></button>"}let lastSignature,lastLogos=[];function render(){var tab=$("tab-d\
ashboard");if(!tab||typeof appState==="undefined")return;top();document.body.classList.toggle("ffd-on",cur()==="dashboard");var el=$("ffD");if(!el){el=document.
createElement("section");el.id="ffD";tab.insertBefore(el,tab.firstChild)}const r=ref(),mk=r.y+"-"+pad(r.m+1),pk=r.m?r.y+"-"+pad(r.m):r.y-1+"-12";const{months,cat,
flow,prior,recent:rec,net:nm,annualNet:yr}=summarize(appState.transactions||[],r.y,mk,pk,localToday());const balances=new Map((appState.accounts||[]).map(a=>[a,
N(accBalance(a))]));const b={has:balances.size>0,v:[...balances.values()].reduce((sum,n)=>sum+n,0)};var big=b.has?b.v:yr,prev=big-nm,pc=prev!==0?nm/Math.abs(prev)*
100:null;var ks=Object.keys(cat).sort(function(a,c){return cat[c]-cat[a]}),tot=ks.reduce(function(s2,k){return s2+cat[k]},0),nmU=(appState.settings&&appState.settings.
name||"Felipe").split(" ")[0],ci=months[r.m][0],ce=months[r.m][1],pi=prior[0],pe=prior[1],MNF=["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Ag\
osto","Setembro","Outubro","Novembro","Dezembro"],dl2=function(a,b2){return b2>0?(a-b2)/b2*100:null},dt2=function(v,inv){if(v==null)return'<em class="mu">sem ba\
se anterior</em>';var good=inv?v<=0:v>=0;return'<em class="'+(good?"up":"dn")+'">'+(v>=0?"▲ ":"▼ ")+Math.abs(v).toFixed(0)+"% vs mês ant.</em>"},sv=ci-ce,rate=ci>
0?sv/ci*100:null,goals=appState.piggybanks||[],sig=JSON.stringify([goals.map(p=>[p.id,p.name,p.icon,p.amount,p.target]),months,nmU,big,nm,ci,ce,pi,pe,pc,yr,ks.map(
function(k){return[k,cat[k]]}),rec.map(function(t){return[t.id,t.desc,t.amount,t.date,t.category,t.type]}),(appState.accounts||[]).map(function(a){return[a.id,a.
name,a.color,balances.get(a),flow.get(a.id)]}),r,appState.settings?.currency,appState.settings?.lang,document.documentElement.dataset.accent,document.documentElement.
dataset.theme,document.body.classList.contains("hide-vals")]);const logos=(appState.accounts||[]).map(a=>a.logo);if(lastSignature===sig&&el.firstElementChild&&logos.
every((logo,i)=>logo===lastLogos[i]))return;$("nxHomeHead").innerHTML='<div class="gr"><h2>Olá, '+E(nmU)+"!</h2><p>Visão geral · "+MNF[r.m]+" de "+r.y+'</p><\
/div><div class="nx-tools"><button class="sr" id="ffDs">'+IC.s+'Pesquisar<kbd>Ctrl K</kbd></button><button type="button" class="nx-add" onclick="quickAdd()" ari\
a-keyshortcuts="n">+ Novo lançamento <kbd>N</kbd></button></div>';var h='<div class="r1"><div class="cd or nx-balance"><div class="tl"><div class="tt">'+IC.g+(b.
has?"Saldo em contas":"Resultado do ano")+'</div><span class="pill">Ano '+r.y+'</span></div><div class="bal"><b class="acc-val">'+$$(big)+"</b>"+(pc==null?"":'<\
span class="pill">'+(pc>=0?"▲ +":"▼ −")+Math.abs(pc).toFixed(2).replace(".",",")+"% no mês</span>")+"</div>"+chart(months,r.m)+"</div>";h+='<div class="c\
d nx-accounts"><div class="tl"><div class="tt">Minhas contas <span class="pill">'+(appState.accounts||[]).length+'</span></div><button class="pill" onclick="acG\
o()">'+IC.p+" Adicionar</button></div>"+stack(balances,b.v,flow,mk)+`<div class="ba"><button onclick="switchTab('incomes')">`+IC.d+`Depositar</button><button on\
click="switchTab('expenses')">`+IC.u+"Sacar</button></div></div>"+savingsPanel(goals)+"</div>";h+='<div class="cd ex-card"><div class="ex-top"><div><small>Resum\
o do mês</small><span class="ex-big">'+MNF[r.m]+" de "+r.y+'</span></div><button type="button" class="ex-eye" aria-label="Ocultar valores" onclick="ffEye()"><i\
 class="fa-solid fa-eye"></i></button></div><div class="ex-kpis"><div class="ex-k"><small>Receitas</small><b class="acc-val">'+$$(ci)+"</b>"+dt2(dl2(ci,pi),false)+
'</div><div class="ex-k"><small>Despesas</small><b class="acc-val">'+$$(ce)+"</b>"+dt2(dl2(ce,pe),true)+'</div><div class="ex-k"><small>Economia</small><b class\
="acc-val">'+$$(sv)+'</b><em class="'+(sv>=0?"up":"dn")+'">'+(sv>=0?"Sobrou no mês":"Acima da receita")+'</em></div><div class="ex-k"><small>Poupança</small><b\
>'+(rate==null?"—":rate.toFixed(0)+"%")+'</b><div class="ex-bar"><i style="width:'+Math.max(0,Math.min(100,rate==null?0:rate))+'%"></i></div></div></div></div\
>';h+='<div class="r2'+(ks.length<=3&&rec.length>=4?" nx-aside":"")+`"><div class="cd"><div class="hd"><h3>Transações recentes</h3><button onclick="switchTab('h\
istory')">Ver todas</button></div>`+(rec.length?rec.map(function(t){var c=t.category||"Outros",inc=t.type==="income";return'<div class="tx"><span class="ic" sty\
le="background:'+col(c)+'">'+ico(c,t.type)+'</span><div class="m"><b>'+E(t.desc||c)+"</b><small>"+when(t.date)+'</small></div><span class="st">'+E(c)+'</span><s\
pan class="am acc-val '+(inc?"p":"n")+'">'+(inc?"+ ":"− ")+$$(N(t.amount))+"</span></div>"}).join(""):'<div class="no">Nenhum lançamento neste período.<br><bu\
tton class="nx-first" onclick="quickAdd()">Adicionar lançamento</button></div>')+"</div>";h+=`<div class="cd"><div class="hd"><h3>Despesas por categoria</h3><b\
utton onclick="switchTab('analysis')">Ver análises</button></div>`+(ks.length?'<div class="cg">'+ks.slice(0,6).map(function(k){return'<div class="ct" style="--\
share:'+Math.max(0,Math.min(100,tot?cat[k]/tot*100:0))+"%;--tone:"+col(k)+'"><span class="ic" style="background:'+col(k)+'">'+ico(k,"expense")+"</span><div><spa\
n>"+E(k)+'</span><b class="acc-val">'+$$(cat[k])+"</b><small>"+(tot?cat[k]/tot*100:0).toFixed(0)+"% do mês</small></div></div>"}).join("")+"</div>":'<div class\
="no">Sem despesas em '+MS[r.m].toLowerCase()+".</div>")+"</div></div>";const insights=$("ffIns");el.innerHTML=h;if(insights)el.querySelector(".r2").append(insights);
for(const button of el.querySelectorAll(".nx-statement")){button.onclick=()=>{const account=appState.accounts.find(a=>String(a.id)===button.dataset.account);if(!account)
return;window._accSel=account.id;switchTab("accounts")}}wire(months,r.m,r.y);lastSignature=sig;lastLogos=logos;var s=$("ffDs");if(s)s.onclick=function(){var q=document.
querySelector(".sk-sbtn");if(q)q.click()};[].forEach.call(document.querySelectorAll("#tab-dashboard .vd-side>*").length?document.querySelectorAll("#tab-dashboar\
d .vd-side>*"):[],function(c){if(/^\s*Minhas contas/i.test(c.textContent))c.classList.add("ffdup")});[].forEach.call(document.querySelectorAll("#tab-dashboard .\
vd-card,#tab-dashboard .vd-grid .bg-dark-card,#tab-dashboard .vd-grid section,#tab-dashboard .vd-grid>*>*"),function(c){var t=(c.querySelector("h3,h2")||{}).textContent||
"";if(/Últimas Movimenta|Gastos por Categoria|Minhas contas/i.test(t.trim())&&c!==el&&!c.querySelector("#ffD"))c.classList.add("ffdup")})}var _sw=window.switchTab;
window.switchTab=function(id){var r=_sw.apply(this,arguments);setTimeout(function(){top();document.body.classList.toggle("ffd-on",cur()==="dashboard")},30);return r};
window.ffRefRender=render;if(window.__registerDashboardEnhancer)window.__registerDashboardEnhancer(render);document.addEventListener("DOMContentLoaded",render,{
once:true});let frame=0;function schedule(){if(frame)return;frame=requestAnimationFrame(()=>{frame=0;render()})}new MutationObserver(schedule).observe(document.
documentElement,{attributes:true,attributeFilter:["data-theme","data-accent"]});let hidden=document.body.classList.contains("hide-vals");new MutationObserver(()=>{
const next=document.body.classList.contains("hide-vals");if(hidden!==next){hidden=next;schedule()}}).observe(document.body,{attributes:true,attributeFilter:["cl\
ass"]})})();;(function(){"use strict";var MAP={xmark:"Fechar",trash:"Excluir","trash-can":"Excluir",pen:"Editar","pen-to-square":"Editar",plus:"Adicionar",eye:"\
Mostrar ou ocultar valores","eye-slash":"Mostrar ou ocultar valores",bars:"Menu","chevron-left":"Anterior","chevron-right":"Próximo","rotate-left":"Desfazer",gear:"\
Configurações",copy:"Copiar",download:"Baixar",upload:"Enviar","arrow-left":"Voltar","arrow-right":"Avançar"};function rotular(){document.querySelectorAll("b\
utton:not([aria-label])").forEach(function(b){if((b.textContent||"").trim())return;var t=b.getAttribute("title"),i=b.querySelector('i[class*="fa-"]');if(!t&&i){
var m=(i.className.match(/fa-(?!solid|regular|brands|fw|lg|xs|sm)([\w-]+)/)||[])[1];t=MAP[m]}if(t)b.setAttribute("aria-label",t)})}var ARIA=[[/fa-(trash|trash-can)\b/,
"Excluir"],[/fa-(pen|pen-to-square|pencil|edit)\b/,"Editar"],[/fa-(xmark|times|circle-xmark)\b/,"Fechar"],[/fa-plus\b/,"Adicionar"],[/fa-bars\b/,"Abrir menu"],[
/fa-(eye|eye-slash)\b/,"Ocultar ou mostrar valores"],[/fa-(download|file-export)\b/,"Exportar"],[/fa-(upload|file-import)\b/,"Importar"],[/fa-(magnifying-glass|search)\b/,
"Buscar"],[/fa-bell\b/,"Notificações"],[/fa-gear\b/,"Configurações"],[/fa-copy\b/,"Copiar"],[/fa-(rotate|arrows-rotate|sync)\b/,"Atualizar"],[/fa-check\b/,"\
Confirmar"],[/fa-chevron-left\b/,"Anterior"],[/fa-chevron-right\b/,"Próximo"],[/fa-(share|share-nodes)\b/,"Compartilhar"],[/fa-ellipsis/,"Mais opções"],[/fa-clock-rotate-left\b/,
"Histórico"],[/fa-filter\b/,"Filtrar"],[/fa-file-pdf\b/,"Gerar PDF"]];function labelIconButtons(root){root.querySelectorAll("button,[role=button]").forEach(function(b){
if(b.textContent.replace(/\s+/g,"")!=="")return;var al=b.getAttribute("aria-label"),ti=b.getAttribute("title");if(!al&&ti)b.setAttribute("aria-label",ti);else if(al&&
!ti)b.setAttribute("title",al);else if(!al&&!ti){var ic=b.querySelector("i"),cls=ic?ic.className:"";for(var k=0;k<ARIA.length;k++)if(ARIA[k][0].test(cls)){b.setAttribute(
"aria-label",ARIA[k][1]);b.setAttribute("title",ARIA[k][1]);break}}})}var BTN2=[[/^(adicionar|novo|nova|criar)/i,"plus"],[/^(salvar|gravar)/i,"floppy-disk"],[/^(excluir|remover|apagar)/i,
"trash"],[/^editar/i,"pen"],[/exportar/i,"file-export"],[/importar/i,"file-import"],[/pdf/i,"file-pdf"],[/^filtrar/i,"filter"],[/^(buscar|pesquisar)/i,"magnifyi\
ng-glass"],[/^(cancelar|fechar)/i,"xmark"],[/^voltar/i,"arrow-left"],[/^(baixar|download)/i,"download"],[/^copiar/i,"copy"],[/^limpar/i,"eraser"],[/^restaurar/i,
"rotate-left"],[/^transferir/i,"right-left"],[/^depositar/i,"arrow-down"],[/^sacar/i,"arrow-up"],[/^(confirmar|aplicar)/i,"check"]];var LBL=[[/descri/i,"align-l\
eft"],[/valor|pre[cç]o|montante|quanto/i,"dollar-sign"],[/data|vencimento|^m[eê]s|^ano/i,"calendar"],[/categoria|origem/i,"tag"],[/conta|banco/i,"building-col\
umns"],[/^(nome|t[ií]tulo)/i,"pen"],[/obs|nota|anota/i,"note-sticky"],[/meta|alvo/i,"bullseye"],[/e-?mail/i,"envelope"],[/senha/i,"lock"],[/tipo/i,"layer-group"],
[/pagamento|cart[aã]o/i,"credit-card"]];function mk(name){var i=document.createElement("i");i.className="fa-solid fa-"+name+" cf-ic";i.setAttribute("aria-hidde\
n","true");return i}function addIcons(root){root.querySelectorAll("main button:not(.nb-tabs button):not(.mb-pill):not([role=tab]):not(.nb-in)").forEach(function(b){
if(b.querySelector("i,svg")||b.dataset.cfNo)return;var tx=b.textContent.trim();if(!tx||tx.length>40)return;for(var k=0;k<BTN2.length;k++)if(BTN2[k][0].test(tx)){
b.insertBefore(mk(BTN2[k][1]),b.firstChild);b.style.gap=b.style.gap||".5rem";return}});root.querySelectorAll("main form label,main label.block").forEach(function(l){
if(l.querySelector("i,svg,input[type=checkbox],input[type=radio]"))return;var tx=l.textContent.trim();if(!tx||tx.length>40)return;for(var k=0;k<LBL.length;k++)if(LBL[k][0].
test(tx)){l.insertBefore(mk(LBL[k][1]),l.firstChild);return}})}var pend=0;function pass(){pend=0;try{labelIconButtons(document);rotular();addIcons(document)}catch(e){}}
function schedule(){if(!pend)pend=setTimeout(pass,150)}new MutationObserver(function(ms){for(var i=0;i<ms.length;i++){var a=ms[i].addedNodes;for(var j=0;j<a.length;j++){
if(a[j].nodeType===1&&!(a[j].classList&&a[j].classList.contains("cf-ic"))){schedule();return}}}}).observe(document.body,{childList:true,subtree:true});schedule()})();
;(function(){"use strict";var N=function(v){return Number(v)||0},E=function(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"\
&lt;",">":"&gt;",'"':"&quot;"}[c]})},$$=function(v){return typeof formatCurr==="function"?formatCurr(v):"R$ "+v.toFixed(2)};function pig(){var g=document.querySelector(
"#nb-pig2");if(!g||typeof appState==="undefined")return;[].forEach.call(g.querySelectorAll(".pg-card"),function(c){if(c.dataset.cp)return;c.dataset.cp=1;var i=c.
querySelector(".nb-bar i"),p=i?parseFloat(i.style.width)||0:0,tp=c.querySelector(".pg-top");c.style.setProperty("--p",Math.min(100,p));var t=p>=100?["Concluído",
"ok"]:p>=75?["Quase lá",""]:p<25?["Começando",""]:["Em andamento",""];if(p>=100)c.classList.add("done");if(tp&&i){var s=document.createElement("span");s.className=
"pg-chip "+t[1];s.textContent=t[0];tp.appendChild(s)}});var h=g.querySelector(".pg-hero");if(h&&!h.querySelector(".pg-ch")){var L=(appState.piggybanks||[]).filter(
function(x){return N(x.target)>0||N(x.amount)>0});if(L.length){var big=L.slice().sort(function(a,b){return N(b.amount)-N(a.amount)})[0],near=L.filter(function(x){
return N(x.target)>0&&N(x.amount)<N(x.target)}).sort(function(a,b){return N(b.amount)/N(b.target)-N(a.amount)/N(a.target)})[0],miss=L.reduce(function(s,x){return s+
Math.max(0,N(x.target)-N(x.amount))},0),d=document.createElement("details");d.className="pg-ch";d.innerHTML="<summary>Destaques dos cofrinhos</summary><div><spa\
n>Maior saldo · <b>"+E(big.name)+"</b></span>"+(near?"<span>Mais perto da meta: <b>"+E(near.name)+"</b> ("+Math.round(N(near.amount)/N(near.target)*100)+"%)</s\
pan>":"")+(miss>0?'<span>Falta no total: <b class="acc-val">'+$$(miss)+"</b></span>":"")+"</div>";h.appendChild(d)}}}function acc(){var h=document.querySelector(
"#accBody .ac-hero");if(!h||h.querySelector(".ffhc")||typeof appState==="undefined")return;var A=appState.accounts||[];if(!A.length)return;const d=document.createElement(
"details");d.className="ffhc";const top=A.map(account=>({account,balance:N(accBalance(account))})).sort((a,b)=>b.balance-a.balance).slice(0,5);d.innerHTML="<sum\
mary>"+(A.length>5?"5 maiores saldos":"Saldos por conta")+"</summary>"+top.map(({account,balance})=>'<div><i style="--c:'+(/^#[0-9a-f]{6}$/i.test(account.color)?
account.color:"var(--brand)")+'"></i><span>'+E(account.name)+'</span><b class="acc-val">'+$$(balance)+"</b></div>").join("");h.appendChild(d)}var q=0;function run(){
if(q)return;q=requestAnimationFrame(function(){q=0;try{pig();acc()}catch(e){}})}new MutationObserver(run).observe(document.body,{childList:true,subtree:true});run()})();
;(function(){try{if(!matchMedia("(pointer:coarse)").matches)return;document.addEventListener("focusin",function(e){var t=e.target;if(!t||!/^(INPUT|SELECT|TEXTAREA)$/.
test(t.tagName))return;setTimeout(function(){if(document.activeElement!==t||matchMedia("(max-width:767px),(pointer:coarse)").matches&&t.closest(".nx-panel,.nv-c\
ard"))return;try{t.scrollIntoView({block:"center",behavior:"smooth"})}catch(_){}},320)})}catch(_){}})();;(function(){const v=window.visualViewport;if(!v)return;
function size(){if(v.scale!==1)return;document.documentElement.style.setProperty("--visible-height",v.height+"px");document.documentElement.style.setProperty("-\
-visible-top",v.offsetTop+"px")}size();v.addEventListener("resize",size);v.addEventListener("scroll",size)})();;document.addEventListener("keydown",e=>{if(e.target.
id==="nvEmail"&&e.key==="Enter"){e.preventDefault();document.getElementById("nvPass").focus()}});
