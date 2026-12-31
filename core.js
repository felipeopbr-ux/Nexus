let appState={transactions:[],piggybanks:[],piggyLogs:[]};const STORAGE_KEY=window.financeKey;function loadData(record){if(record){try{appState=record;appState.
transactions=appState.transactions||[];appState.piggybanks=appState.piggybanks||[];appState.piggyLogs=appState.piggyLogs||[];appState.transactions.forEach(t=>{t.
amount=Number(t.amount)||0});appState.piggybanks.forEach(p=>{p.amount=Number(p.amount)||0});(appState.goals||[]).forEach(g=>{if(!appState.piggybanks.some(p=>p.id===
"goal_"+g.id)){const migratedId="goal_"+g.id;const current=Number(g.current)||0;appState.piggybanks.push({id:migratedId,name:g.title||"Meta",amount:current,target:Number(
g.target)||0,deadline:g.deadline||"",desc:g.desc||"",icon:"fa-bullseye"});if(current>0)appState.piggyLogs.push({id:"migration_"+g.id,piggyId:migratedId,type:"de\
posit",amount:current,desc:"Saldo inicial migrado da meta",date:localToday()})}});const hadGoals=(appState.goals||[]).length>0;appState.goals=[];if(hadGoals)saveData()}catch(e){
console.error("Erro ao carregar dados",e);throw e}}else{appState={transactions:[],piggybanks:[],piggyLogs:[]};saveData()}}const stateEdits=new EventTarget;function afterEdit(callback,delay=0){
let timer;function notify(){if(!delay)return callback();clearTimeout(timer);timer=setTimeout(callback,delay)}stateEdits.addEventListener("edit",notify)}function saveData(){
if(!window.nexusReady)return;window.queueNexusSave();stateEdits.dispatchEvent(new Event("edit"))}window.addEventListener("load",function initializeFinanceApp(){
loadData();initYearFilter();document.getElementById("filterMonth").value=String(new Date().getMonth());initPiggyMonthFilter();setTodayDates();updateDashboard();
setupMobileMenu();initExtras();initPlan();initAccounts();initSmart()},{once:true});function setupMobileMenu(){const btn=document.getElementById("mobileMenuBtn");
const sidebar=document.getElementById("sidebar");const overlay=document.getElementById("sidebarOverlay");function closeMenu(){sidebar.classList.add("-translate-\
x-full");overlay.classList.add("hidden");btn.setAttribute("aria-expanded","false");btn.setAttribute("aria-label","Abrir menu")}function toggleMenu(){const opening=sidebar.
classList.contains("-translate-x-full");if(opening){sidebar.classList.remove("-translate-x-full");overlay.classList.remove("hidden");btn.setAttribute("aria-expa\
nded","true");btn.setAttribute("aria-label","Fechar menu")}else{closeMenu()}}btn.addEventListener("click",toggleMenu);overlay.addEventListener("click",closeMenu);
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&!sidebar.classList.contains("-translate-x-full")){closeMenu();btn.focus()}})}function initYearFilter(){
const select=document.getElementById("filterYear");const currentYear=new Date().getFullYear();select.innerHTML="";for(let y=currentYear-2;y<=currentYear+2;y++){
const opt=document.createElement("option");opt.value=y;opt.textContent=y;opt.className="bg-dark-card";if(y===currentYear)opt.selected=true;select.appendChild(opt)}}
function setTodayDates(){const today=localToday();document.getElementById("incDate").value=today;document.getElementById("expDate").value=today}function switchTab(tabId){
window.nxSyncPeriod?.(tabId);document.querySelectorAll(".tab-content").forEach(el=>el.classList.add("hidden"));document.getElementById(`tab-${tabId}`).classList.
remove("hidden");document.querySelectorAll(".nav-btn").forEach(btn=>{btn.className="nav-btn w-full flex items-center space-x-3 px-4 py-3 rounded-xl font-medium \
text-sm text-gray-400 hover:text-white hover:bg-dark-hover transition-all duration-200"});const activeNav=document.getElementById(`nav-${tabId}`);if(activeNav){
if(tabId==="incomes"){activeNav.className="nav-btn w-full flex items-center space-x-3 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 text-\
emerald-400 bg-emerald-500/10 border border-emerald-500/20"}else if(tabId==="expenses"){activeNav.className="nav-btn w-full flex items-center space-x-3 px-4 py-\
3 rounded-xl font-medium text-sm transition-all duration-200 text-rose-400 bg-rose-500/10 border border-rose-500/20"}else{activeNav.className="nav-btn w-full fl\
ex items-center space-x-3 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 text-gold-500 bg-gold-500/10 border border-gold-500/20"}}const headerConfig={
accounts:{title:"Minhas Contas",subtitle:"Saldo de cada banco e transferências entre contas",icon:'<i class="fa-solid fa-building-columns"></i>',style:"bg-blue\
-500/10 text-blue-400 border-blue-500/20"},dashboard:{title:"Dashboard",subtitle:"Visão geral do seu patrimônio e fluxo financeiro",icon:'<i class="fa-solid f\
a-table-cells-large"></i>',style:"bg-gold-500/10 text-gold-500 border-gold-500/20"},incomes:{title:"Entradas de Dinheiro",subtitle:"Gestão completa de recebimen\
tos, salários e ganhos extras",icon:'<i class="fa-solid fa-hand-holding-dollar"></i>',style:"bg-emerald-500/20 text-emerald-400 border-emerald-500/30"},expenses:{
title:"Lista de Gastos",subtitle:"Controle rigoroso de despesas e saídas operacionais",icon:'<i class="fa-solid fa-credit-card"></i>',style:"bg-rose-500/20 tex\
t-rose-400 border-rose-500/30"},piggybanks:{title:"Cofrinhos e Metas",subtitle:"Organize seus objetivos e acompanhe as movimentações por mês",icon:'<i class=\
"fa-solid fa-piggy-bank"></i>',style:"bg-blue-500/10 text-blue-400 border-blue-500/20"},history:{title:"Histórico Central",subtitle:"Auditoria completa e busca\
 de todas as movimentações",icon:'<i class="fa-solid fa-clock-rotate-left"></i>',style:"bg-gold-500/10 text-gold-500 border-gold-500/20"}};if(headerConfig[tabId]){
const cfg=headerConfig[tabId];document.getElementById("pageTitle").textContent=cfg.title;document.getElementById("pageSubtitle").textContent=cfg.subtitle;const headerLogo=document.
getElementById("pageHeaderLogo");headerLogo.className=`w-12 h-12 rounded-2xl border flex items-center justify-center text-xl shadow-lg ${cfg.style}`;headerLogo.
innerHTML=cfg.icon}if(tabId==="dashboard")updateDashboard();if(tabId==="incomes")renderIncomesTable();if(tabId==="expenses")renderExpensesTable();if(tabId==="pi\
ggybanks"){renderPiggybanks();renderPiggyMonthly()}if(tabId==="history")renderHistoryTable();if(tabId==="accounts")renderAccounts();document.getElementById("sid\
ebar").classList.add("-translate-x-full");document.getElementById("sidebarOverlay").classList.add("hidden")}function formatCurr(val){return window.fmtMoney?fmtMoney(
val||0):new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"}).format(val||0)}function formatDate(dateStr){if(!dateStr)return"";const parts=dateStr.split(
"-");if(parts.length===3)return window.fmtDate?fmtDate(parts):`${parts[2]}/${parts[1]}/${parts[0]}`;return dateStr}function piggyTypeLabel(type){return{deposit:"\
Depósito",withdraw:"Resgate",transfer_in:"Transferência recebida",transfer_out:"Transferência enviada"}[type]||type}function r2(v){return Math.round((Number(
v)+Number.EPSILON)*100)/100}function showToast(msg,type="success"){const toast=document.getElementById("toast");const content=document.getElementById("toastCont\
ent");const colorClass=type==="success"?"text-emerald-400 border-emerald-500/30":"text-rose-400 border-rose-500/30";const icon=type==="success"?"fa-check-circle":
"fa-exclamation-circle";content.className=`flex items-center space-x-3 px-4 py-3 rounded-xl shadow-2xl bg-dark-card border text-sm font-medium ${colorClass}`;content.
innerHTML=`<i class="fa-solid ${icon}"></i><span></span>`;content.lastElementChild.textContent=msg;toast.setAttribute("role","status");toast.classList.remove("h\
idden");clearTimeout(window._tt);window._tt=setTimeout(()=>toast.classList.add("hidden"),6e3)};function parseTags(value){return String(value||"").split(",").map(
tag=>tag.replace(/[<>"'&\\]/g,"").trim().replace(/^#/,"").slice(0,20)).filter(Boolean).slice(0,6)}function addIncome(event){submitMovement(event,"income","inc")}
function addExpense(event){submitMovement(event,"expense","exp")}function submitMovement(event,type,prefix){event.preventDefault();const field=name=>document.getElementById(
prefix+name);const desc=field("Desc").value.trim(),amount=r2(parseFloat(field("Amount").value));if(!Number.isFinite(amount)||amount<=0)return showToast("Informe\
 um valor maior que zero.","error");const date=field("Date").value;if(!desc||!date)return showToast("Informe descrição e data.","error");const record={id:uid(),
type,desc,amount,date,category:field("Category").value};if(type==="expense")record.method=field("Method").value;const account=field("Account")?.value;if(account)
record.account=account;const tags=parseTags(field("Tags")?.value);if(tags.length)record.tags=tags;appState.transactions.push(record);saveData();document.getElementById(
type+"Form").reset();setTodayDates();if(account)field("Account").value=account;if(type==="income")renderIncomesTable();else renderExpensesTable();updateDashboard();
showToast(type==="income"?"Entrada registrada com sucesso!":"Gasto registrado com sucesso!")}function deleteTransaction(id){const t=appState.transactions.find(x=>x.
id===id);if(!t)return;appState.transactions=appState.transactions.filter(x=>x.id!==id);window._undo=t;saveData();refreshAll();showToast('Registro removido. <but\
ton onclick="undoDelete()" class="underline font-bold ml-2">Desfazer</button>',"error")}const CAT_META={expense:{alimentacao:["solid","utensils","#FF9F0A"],mercado:[
"solid","basket-shopping","#FF9F0A"],transporte:["solid","car-side","#0A84FF"],combustivel:["solid","gas-pump","#0A84FF"],lazer:["solid","gamepad","#FF375F"],viagem:[
"solid","plane","#FF375F"],compras:["solid","bag-shopping","#BF5AF2"],"compras online":["solid","cart-shopping","#FF6B9D"],vestuario:["solid","shirt","#BF5AF2"],
assinaturas:["solid","tv","#64D2FF"],estudos:["solid","graduation-cap","#30D158"],saude:["solid","heart-pulse","#40C8E0"],familia:["solid","people-roof","#FF9F0\
A"],contas:["solid","file-invoice-dollar","#FF453A"],moradia:["solid","house","#30D158"],pets:["solid","paw","#FF9500"],beleza:["solid","scissors","#FF375F"],academia:[
"solid","dumbbell","#30D158"],cartao:["solid","credit-card","#8793ab"],impostos:["solid","landmark","#FF453A"],outros:["solid","ellipsis","#828ea6"]},income:{youtube:[
"brands","youtube","#FF453A"],salario:["solid","money-bill-wave","#30D158"],"servicos extras":["solid","briefcase","#0ea5e9"],freelance:["solid","laptop-code","\
#0ea5e9"],presentes:["solid","gift","#FF375F"],reembolsos:["solid","rotate-left","#BF5AF2"],investimentos:["solid","chart-line","#30D158"],rendimentos:["solid",
"coins","#FFD60A"],vendas:["solid","tags","#FF9F0A"],outros:["solid","wallet","#30D158"]}};function _catKey(c){return String(c||"Outros").trim().toLowerCase().normalize(
"NFD").replace(/[\u0300-\u036f]/g,"")}function catMeta(category,type){const t=type==="income"?"income":"expense";const k=_catKey(category);return CAT_META[t][k]||
(t==="income"?["solid","wallet","#30D158"]:["solid","tag","#8793ab"])}function catColor(category,type){return catMeta(category,type)[2]}function _hexA(hex,a){const n=parseInt(
hex.slice(1),16);return`rgba(${n>>16},${n>>8&255},${n&255},${a})`}function categoryIconHTML(category,type,size){const[pre,ic,col]=catMeta(category,type);const sz=size||
32;return`<span class="cat-ico" style="width:${sz}px;height:${sz}px;color:${col};background:linear-gradient(135deg,${_hexA(col,.22)},${_hexA(col,.08)});border-c\
olor:${_hexA(col,.35)}"><i class="fa-${pre} fa-${ic}"></i></span>`}function categoryChipHTML(category,type){const[pre,ic,col]=catMeta(category,type);return`<spa\
n class="cat-chip" style="color:${col};background:${_hexA(col,.12)};border-color:${_hexA(col,.3)}"><i class="fa-${pre} fa-${ic}"></i><span>${esc(category||"-")}\
</span></span>`}function renderIncomesTable(){const tbody=document.getElementById("incomeTableBody");if(!tbody)return;tbody.innerHTML="";const incomes=getFilteredTransactions().
filter(t=>t.type==="income").sort((a,b)=>new Date(b.date)-new Date(a.date));document.getElementById("incomeCountBadge").textContent=`${incomes.length} ${incomes.
length===1?"Registro":"Registros"}`;if(incomes.length===0){tbody.innerHTML=`<tr><td colspan="5" class="py-6 text-center text-gray-500">Nenhuma entrada neste per\
íodo.</td></tr>`;return}incomes.forEach(t=>{const tr=document.createElement("tr");tr.className="hover:bg-dark-hover transition";tr.innerHTML=`
<td class="p-3">
<div class="flex items-center space-x-2">
${categoryIconHTML(t.category,"income")}
<span class="font-medium text-gray-300">${esc(t.category)}</span>
</div>
</td>
<td class="p-3 font-semibold text-white">${esc(t.desc)}${tagsHTML(t)}</td>
<td class="p-3 text-gray-400">${formatDate(t.date)}</td>
<td class="p-3 text-right font-bold text-emerald-400">+ ${formatCurr(t.amount)}</td>
<td class="p-3 text-center">
<button aria-label="Editar" onclick="editTransaction('${t.id}')" class="text-gray-500 hover:text-gold-500 p-1 transition"><i class="fa-solid fa-pen"></i></butto\
n><button aria-label="Excluir" onclick="deleteTransaction('${t.id}')" class="text-gray-500 hover:text-rose-400 p-1 transition"><i class="fa-solid fa-trash"></i>\
</button>
</td>
`;tbody.appendChild(tr)})}function renderExpensesTable(){const tbody=document.getElementById("expenseTableBody");if(!tbody)return;tbody.innerHTML="";const expenses=getFilteredTransactions().
filter(t=>t.type==="expense").sort((a,b)=>new Date(b.date)-new Date(a.date));document.getElementById("expenseCountBadge").textContent=`${expenses.length} ${expenses.
length===1?"Registro":"Registros"}`;if(expenses.length===0){tbody.innerHTML=`<tr><td colspan="5" class="py-6 text-center text-gray-500">Nenhum gasto neste perío\
do.</td></tr>`;return}expenses.forEach(t=>{const tr=document.createElement("tr");tr.className="hover:bg-dark-hover transition";tr.innerHTML=`
<td class="p-3">
<div class="flex items-center space-x-2">
${categoryIconHTML(t.category,"expense")}
<span class="font-medium text-gray-300">${esc(t.category)}</span>
</div>
</td>
<td class="p-3 font-semibold text-white">${esc(t.desc)} <span class="text-[10px] text-gray-500 font-normal">(${esc(t.method||"Geral")})</span>${tagsHTML(t)}</td\
>
<td class="p-3 text-gray-400">${formatDate(t.date)}</td>
<td class="p-3 text-right font-bold text-rose-400">- ${formatCurr(t.amount)}</td>
<td class="p-3 text-center">
<button aria-label="Editar" onclick="editTransaction('${t.id}')" class="text-gray-500 hover:text-gold-500 p-1 transition"><i class="fa-solid fa-pen"></i></butto\
n><button aria-label="Excluir" onclick="deleteTransaction('${t.id}')" class="text-gray-500 hover:text-rose-400 p-1 transition"><i class="fa-solid fa-trash"></i>\
</button>
</td>
`;tbody.appendChild(tr)})};function getFilteredTransactions(){const m=document.getElementById("filterMonth").value;const y=document.getElementById("filterYear").
value;return appState.transactions.filter(t=>{if(!t.date)return true;const d=new Date(t.date+"T00:00:00");const matchYear=d.getFullYear().toString()===y.toString();
const matchMonth=m==="all"||d.getMonth().toString()===m.toString();return matchYear&&matchMonth})}function savingsOverview(goals){const totalPiggy=goals.reduce(
(sum,p)=>sum+(Number(p.amount)||0),0);const withTarget=goals.filter(p=>Number(p.target)>0);const target=withTarget.reduce((sum,p)=>sum+Number(p.target),0);const funded=withTarget.
reduce((sum,p)=>sum+Math.min(Number(p.amount)||0,Number(p.target)),0);const progress=target>0?funded/target*100:0;return{totalPiggy,target,funded,progress,goalsPct:Math.
round(progress)}}function updateDashboard(){try{renderIncomesTable();renderExpensesTable();renderHistoryTable()}catch(_){}const filtered=getFilteredTransactions();
const periodIncome=filtered.filter(t=>t.type==="income").reduce((a,b)=>a+b.amount,0);const periodExpense=filtered.filter(t=>t.type==="expense").reduce((a,b)=>a+
b.amount,0);const{totalPiggy,goalsPct}=savingsOverview(appState.piggybanks);const periodLiquidBalance=periodIncome-periodExpense;const selectedMonth=document.getElementById(
"filterMonth").value;const selectedYear=Number(document.getElementById("filterYear").value);const currentYear=new Date().getFullYear();const periodPiggy=selectedYear===
currentYear&&(selectedMonth==="all"||Number(selectedMonth)===new Date().getMonth())?totalPiggy:selectedMonth==="all"?getPiggyBalanceAtEndOfMonth(selectedYear,11):
getPiggyBalanceAtEndOfMonth(selectedYear,Number(selectedMonth));document.getElementById("dashTotalBalance").textContent=formatCurr(periodLiquidBalance);const allBal=appState.
transactions.reduce((a,t)=>a+(t.type==="income"?1:-1)*t.amount,0);let ac=document.getElementById("dashAccum");if(!ac){ac=document.createElement("p");ac.id="dash\
Accum";ac.className="text-[11px] text-gray-500 mt-1";document.getElementById("dashTotalBalance").insertAdjacentElement("afterend",ac)}ac.textContent="Acumulado \
geral: "+formatCurr(allBal);document.getElementById("dashIncome").textContent=formatCurr(periodIncome);document.getElementById("dashExpense").textContent=formatCurr(
periodExpense);document.getElementById("dashPiggyTotal").textContent=formatCurr(periodPiggy);document.getElementById("dashGoalsProgress").textContent=`${goalsPct}\
%`;document.getElementById("dashGoalsProgressBar").style.width=`${goalsPct}%`;renderRecentTable(filtered);renderPiggyEvolution(selectedYear);renderBarChart();renderDonutChart(
filtered)}function renderRecentTable(filteredList){const tbody=document.getElementById("dashRecentTable");tbody.innerHTML="";const sorted=[...filteredList].sort(
(a,b)=>new Date(b.date)-new Date(a.date)).slice(0,5);if(sorted.length===0){tbody.innerHTML=`<tr><td colspan="5" class="py-4 text-center text-gray-500">Nenhuma m\
ovimentação registrada no período.</td></tr>`;return}sorted.forEach(t=>{const isInc=t.type==="income";const tr=document.createElement("tr");tr.innerHTML=`
<td class="py-3">
${categoryIconHTML(t.category,isInc?"income":"expense",30)}
</td>
<td class="py-3 font-medium text-white">${esc(t.desc)}</td>
<td class="py-3">${categoryChipHTML(t.category,isInc?"income":"expense")}</td>
<td class="py-3 text-gray-400">${formatDate(t.date)}</td>
<td class="py-3 text-right font-semibold ${isInc?"text-emerald-400":"text-rose-400"}">
${isInc?"+":"-"} ${formatCurr(t.amount)}
</td>
`;tbody.appendChild(tr)})};function getPiggyBalanceAtEndOfMonth(year,monthIndex){const cutoff=`${year}-${String(monthIndex+1).padStart(2,"0")}-${new Date(year,monthIndex+
1,0).getDate()}`;return(appState.piggyLogs||[]).filter(l=>l.date&&l.date<=cutoff).reduce((sum,l)=>{if(l.type==="deposit"||l.type==="transfer_in")return sum+(Number(
l.amount)||0);if(l.type==="withdraw"||l.type==="transfer_out")return sum-(Number(l.amount)||0);return sum},0)}function renderPiggyEvolution(year){const body=document.
getElementById("piggyEvolutionBody");const label=document.getElementById("piggyEvolutionYearLabel");if(!body||!label)return;label.textContent=String(year);body.
innerHTML="";const months=["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];let hasAny=false;const evStart=appState.
settings&&appState.settings.evolStart!=null?Number(appState.settings.evolStart):8;for(let index=evStart;index<12;index++){const prefix=`${year}-${String(index+1).
padStart(2,"0")}`;const monthLogs=(appState.piggyLogs||[]).filter(l=>(l.date||"").startsWith(prefix));const deposits=monthLogs.filter(l=>l.type==="deposit"||l.type===
"transfer_in").reduce((sum,l)=>sum+(Number(l.amount)||0),0);const withdrawals=monthLogs.filter(l=>l.type==="withdraw"||l.type==="transfer_out").reduce((sum,l)=>sum+
(Number(l.amount)||0),0);const net=deposits-withdrawals;const piggyBalance=getPiggyBalanceAtEndOfMonth(year,index);const txs=(appState.transactions||[]).filter(
t=>t.date&&t.date.startsWith(prefix));const liquidBalance=txs.reduce((sum,t)=>sum+(t.type==="income"?Number(t.amount)||0:t.type==="expense"?-(Number(t.amount)||
0):0),0);if(monthLogs.length||txs.length)hasAny=true;const tr=document.createElement("tr");tr.innerHTML=`<td class="py-2">${months[index]}</td><td class="py-2 t\
ext-right font-semibold ${net>=0?"text-emerald-400":"text-rose-400"}">${net>=0?"+":"-"} ${formatCurr(Math.abs(net))}</td><td class="py-2 text-right font-bold te\
xt-blue-400">${formatCurr(piggyBalance)}</td><td class="py-2 text-right font-bold text-gold-500">${formatCurr(liquidBalance)}</td>`;body.appendChild(tr)}if(!hasAny)
body.innerHTML='<tr><td colspan="4" class="py-4 text-center text-gray-500">Ainda não há movimentações registradas neste período.</td></tr>'}function initPiggyMonthFilter(){
const now=new Date;document.getElementById("piggyMonthFilter").value=String(now.getMonth());const yearSelect=document.getElementById("piggyYearFilter");yearSelect.
innerHTML="";for(let y=now.getFullYear()-5;y<=now.getFullYear()+1;y++){const opt=document.createElement("option");opt.value=String(y);opt.textContent=String(y);
if(y===now.getFullYear())opt.selected=true;yearSelect.appendChild(opt)}}function renderPiggyMonthly(){const monthEl=document.getElementById("piggyMonthFilter");
const yearEl=document.getElementById("piggyYearFilter");if(!monthEl||!yearEl)return;const month=Number(monthEl.value),year=Number(yearEl.value);const prefix=`${year}\
-${String(month+1).padStart(2,"0")}`;const logs=(appState.piggyLogs||[]).filter(l=>(l.date||"").startsWith(prefix)).sort((a,b)=>new Date(b.date)-new Date(a.date));
const deposits=logs.filter(l=>l.type==="deposit"||l.type==="transfer_in").reduce((sum,l)=>sum+(Number(l.amount)||0),0);const withdrawals=logs.filter(l=>l.type===
"withdraw"||l.type==="transfer_out").reduce((sum,l)=>sum+(Number(l.amount)||0),0);const isCurrent=new Date().getFullYear()===year&&new Date().getMonth()===month;
document.getElementById("piggyMonthlySummary").innerHTML=`
<div class="rounded-xl bg-dark-bg border border-dark-border p-3"><div class="text-xs text-gray-400">Entradas nos cofrinhos</div><div class="text-lg font-bold te\
xt-emerald-400 mt-1">${formatCurr(deposits)}</div></div>
<div class="rounded-xl bg-dark-bg border border-dark-border p-3"><div class="text-xs text-gray-400">Saídas dos cofrinhos</div><div class="text-lg font-bold text\
-rose-400 mt-1">${formatCurr(withdrawals)}</div></div>
<div class="rounded-xl bg-dark-bg border border-dark-border p-3"><div class="text-xs text-gray-400">Status do mês</div><div class="text-sm font-bold ${isCurrent?
"text-gold-500":"text-gray-400"} mt-2">${isCurrent?"Mês atual • aberto":"Mês fechado • somente consulta"}</div></div>`;const body=document.getElementById(
"piggyMonthlyBody");body.innerHTML="";if(!logs.length){body.innerHTML='<tr><td colspan="4" class="py-4 text-center text-gray-500">Nenhuma movimentação neste mês\
.</td></tr>';return}logs.forEach(l=>{const piggy=appState.piggybanks.find(p=>p.id===l.piggyId);const plus=l.type==="deposit"||l.type==="transfer_in";const tr=document.
createElement("tr");tr.innerHTML=`<td class="py-2">${esc(piggy?piggy.name:"Cofrinho removido")}</td><td class="py-2">${esc(l.desc||l.type)}</td><td class="py-2 \
text-gray-400">${formatDate(l.date)}</td><td class="py-2 text-right font-semibold ${plus?"text-emerald-400":"text-rose-400"}">${plus?"+":"-"} ${formatCurr(l.amount)}\
</td>`;body.appendChild(tr)})}function renderPiggybanks(){const grid=document.getElementById("piggyGrid");grid.innerHTML="";if(appState.piggybanks.length===0){grid.
innerHTML=`
<div class="col-span-full text-center py-12 bg-dark-card border border-dark-border rounded-2xl text-gray-500">
<i class="fa-solid fa-piggy-bank text-4xl mb-3 text-gray-600"></i>
<p>Nenhum cofrinho criado. Guarde dinheiro com segurança.</p>
</div>
`;return}appState.piggybanks.forEach(p=>{const card=document.createElement("div");card.className="piggy-refined bg-dark-card border border-dark-border rounded-2\
xl p-6 relative flex flex-col justify-between hover:border-gold-500/30 transition";const own=/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p.coverImage||
"")?p.coverImage:"";const photo=own||(/emer/i.test(p.name)?"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA0MD\
AgMTcwIiBwcmVzZXJ2ZUFzcGVjdFJhdGlvPSJ4TWlkWU1pZCBzbGljZSI+PGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJnIiB4Mj0iMSIgeTI9IjEiPjxzdG9wIHN0b3AtY29sb3I9IiMxZTZmZDkiLz48c3RvcC\
BvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiMwZTlmNmUiLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjE3MCIgZmlsbD0idXJsKCNnKSIvPjxwYXRoIGQ9Ik0zMDAgMj\
JsNTggMjB2NDJjMCAzOC0yNiA2Mi01OCA3NC0zMi0xMi01OC0zNi01OC03NFY0MnoiIGZpbGw9IiNmZmYiIG9wYWNpdHk9Ii44NSIvPjxwYXRoIGQ9Ik0yOTAgNjJoMjB2MThoMTh2MjBoLTE4djE4aC0yMHYtMT\
hoLTE4VjgwaDE4eiIgZmlsbD0iI2U1NDg0ZCIvPjwvc3ZnPg==":/sal[aá]ri/i.test(p.name)?"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIH\
ZpZXdCb3g9IjAgMCA0MDAgMTcwIiBwcmVzZXJ2ZUFzcGVjdFJhdGlvPSJ4TWlkWU1pZCBzbGljZSI+PGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJnIiB4Mj0iMSIgeTI9IjEiPjxzdG9wIHN0b3AtY29sb3I9Ii\
MwYjZiNGYiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiMxNDU1ZjUiLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjE3MCIgZmlsbD0idXJsKCNnKSIvPj\
xlbGxpcHNlIGN4PSIyMzUiIGN5PSIxNTAiIHJ4PSIzMCIgcnk9IjEwIiBmaWxsPSIjZmFjYzE1IiBzdHJva2U9IiNhMTYyMDciIHN0cm9rZS13aWR0aD0iMyIvPjxlbGxpcHNlIGN4PSIyMzUiIGN5PSIxMzQiIH\
J4PSIzMCIgcnk9IjEwIiBmaWxsPSIjZmFjYzE1IiBzdHJva2U9IiNhMTYyMDciIHN0cm9rZS13aWR0aD0iMyIvPjxlbGxpcHNlIGN4PSIyMzUiIGN5PSIxMTgiIHJ4PSIzMCIgcnk9IjEwIiBmaWxsPSIjZmFjYz\
E1IiBzdHJva2U9IiNhMTYyMDciIHN0cm9rZS13aWR0aD0iMyIvPjxlbGxpcHNlIGN4PSIzMDAiIGN5PSIxNTAiIHJ4PSIzMCIgcnk9IjEwIiBmaWxsPSIjZmFjYzE1IiBzdHJva2U9IiNhMTYyMDciIHN0cm9rZS\
13aWR0aD0iMyIvPjxlbGxpcHNlIGN4PSIzMDAiIGN5PSIxMzQiIHJ4PSIzMCIgcnk9IjEwIiBmaWxsPSIjZmFjYzE1IiBzdHJva2U9IiNhMTYyMDciIHN0cm9rZS13aWR0aD0iMyIvPjxlbGxpcHNlIGN4PSIzMD\
AiIGN5PSIxMTgiIHJ4PSIzMCIgcnk9IjEwIiBmaWxsPSIjZmFjYzE1IiBzdHJva2U9IiNhMTYyMDciIHN0cm9rZS13aWR0aD0iMyIvPjxlbGxpcHNlIGN4PSIzMDAiIGN5PSIxMDIiIHJ4PSIzMCIgcnk9IjEwIi\
BmaWxsPSIjZmFjYzE1IiBzdHJva2U9IiNhMTYyMDciIHN0cm9rZS13aWR0aD0iMyIvPjxlbGxpcHNlIGN4PSIzMDAiIGN5PSI4NiIgcng9IjMwIiByeT0iMTAiIGZpbGw9IiNmYWNjMTUiIHN0cm9rZT0iI2ExNj\
IwNyIgc3Ryb2tlLXdpZHRoPSIzIi8+PGVsbGlwc2UgY3g9IjM2NSIgY3k9IjE1MCIgcng9IjMwIiByeT0iMTAiIGZpbGw9IiNmYWNjMTUiIHN0cm9rZT0iI2ExNjIwNyIgc3Ryb2tlLXdpZHRoPSIzIi8+PGVsbG\
lwc2UgY3g9IjM2NSIgY3k9IjEzNCIgcng9IjMwIiByeT0iMTAiIGZpbGw9IiNmYWNjMTUiIHN0cm9rZT0iI2ExNjIwNyIgc3Ryb2tlLXdpZHRoPSIzIi8+PGVsbGlwc2UgY3g9IjM2NSIgY3k9IjExOCIgcng9Ij\
MwIiByeT0iMTAiIGZpbGw9IiNmYWNjMTUiIHN0cm9rZT0iI2ExNjIwNyIgc3Ryb2tlLXdpZHRoPSIzIi8+PGVsbGlwc2UgY3g9IjM2NSIgY3k9IjEwMiIgcng9IjMwIiByeT0iMTAiIGZpbGw9IiNmYWNjMTUiIH\
N0cm9rZT0iI2ExNjIwNyIgc3Ryb2tlLXdpZHRoPSIzIi8+PGVsbGlwc2UgY3g9IjM2NSIgY3k9Ijg2IiByeD0iMzAiIHJ5PSIxMCIgZmlsbD0iI2ZhY2MxNSIgc3Ryb2tlPSIjYTE2MjA3IiBzdHJva2Utd2lkdG\
g9IjMiLz48ZWxsaXBzZSBjeD0iMzY1IiBjeT0iNzAiIHJ4PSIzMCIgcnk9IjEwIiBmaWxsPSIjZmFjYzE1IiBzdHJva2U9IiNhMTYyMDciIHN0cm9rZS13aWR0aD0iMyIvPjxlbGxpcHNlIGN4PSIzNjUiIGN5PS\
I1NCIgcng9IjMwIiByeT0iMTAiIGZpbGw9IiNmYWNjMTUiIHN0cm9rZT0iI2ExNjIwNyIgc3Ryb2tlLXdpZHRoPSIzIi8+PC9zdmc+":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3d\
y53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA0MDAgMTcwIiBwcmVzZXJ2ZUFzcGVjdFJhdGlvPSJ4TWlkWU1pZCBzbGljZSI+PGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJnIiB4Mj0iMSIgeTI9IjEiP\
jxzdG9wIHN0b3AtY29sb3I9IiM0MzM4Y2EiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiMwYjdmZDAiLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjE3M\
CIgZmlsbD0idXJsKCNnKSIvPjxnIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLXdpZHRoPSIxMiIgb3BhY2l0eT0iLjgiPjxjaXJjbGUgY3g9IjMwNSIgY3k9Ijg1IiByPSI2MiIvPjxjaXJjbGUgY\
3g9IjMwNSIgY3k9Ijg1IiByPSIzNCIvPjwvZz48Y2lyY2xlIGN4PSIzMDUiIGN5PSI4NSIgcj0iMTAiIGZpbGw9IiNiZWYyNjQiLz48L3N2Zz4=");card.innerHTML=`
<div class="piggy-content">
<div class="piggy-cover ${photo?"has-photo":""}">${photo?`<img src="${photo}" alt="" class="piggy-cover-image">`:""}
<div class="flex justify-between items-start mb-4">
<div class="w-12 h-12 rounded-xl bg-gold-500/10 text-gold-500 flex items-center justify-center text-2xl">
<i class="fa-solid ${p.icon||"fa-piggy-bank"}"></i>
</div>
<div class="flex space-x-1">
<button onclick="editPiggy('${p.id}')" class="text-gray-500 hover:text-white p-1 text-xs"><i class="fa-solid fa-pen"></i></button>
<button onclick="deletePiggy('${p.id}')" class="text-gray-500 hover:text-rose-400 p-1 text-xs"><i class="fa-solid fa-trash"></i></button>
</div>
</div>
<h4 class="text-base font-bold text-white mb-1">${esc(p.name)}</h4>
${p.desc?`<p class="text-xs text-gray-400 mb-2">${esc(p.desc)}</p>`:""}
<div class="text-2xl font-bold text-gold-500 tracking-tight mb-3">${formatCurr(p.amount)}</div>
</div><div class="piggy-details">
${Number(p.target)>0?`<div class="flex justify-between text-xs mb-1"><span class="text-gray-400">Progresso da meta</span><span class="text-emerald-400 font-semi\
bold">${Math.min(100,Math.round(Number(p.amount||0)/Number(p.target)*100))}%</span></div><div class="w-full bg-dark-border h-2 rounded-full overflow-hidden mb-2\
"><div class="bg-emerald-500 h-full" style="width:${Math.min(100,Number(p.amount||0)/Number(p.target)*100)}%"></div></div><div class="text-xs text-gray-400 mb-2\
"><div class="piggy-metrics"><div><small>Meta</small><strong>${formatCurr(p.target)}</strong></div><div><small>Falta</small><strong>${formatCurr(Math.max(0,Number(
p.target)-Number(p.amount||0)))}</strong></div></div></div>`:'<p class="text-xs text-gray-500 mb-2">Sem valor-alvo definido</p>'}
${p.deadline?`<p class="text-[11px] text-gray-500 mb-2">Prazo: ${formatDate(p.deadline)}</p>`:""}
</div></div>
<div class="space-y-2 pt-4 border-t border-dark-border/50">
<button onclick="openPiggyTxModal('${p.id}')" class="w-full bg-gold-500 hover:bg-gold-600 text-black font-semibold py-2 rounded-xl text-xs transition">
Movimentar / Transferir
</button>
<button onclick="openPiggyHistModal('${p.id}')" class="w-full bg-dark-bg hover:bg-dark-border text-gray-300 py-1.5 rounded-xl text-xs transition">
Ver Histórico
</button>
</div>
`;grid.appendChild(card)});renderPiggyMonthly()}function openPiggyModal(id=null){document.getElementById("piggyForm").reset();resetPiggyPhoto(id);document.getElementById(
"piggyId").value=id||"";document.getElementById("piggyModalTitle").textContent=id?"Editar Cofrinho / Meta":"Novo Cofrinho / Meta";const initialLabel=document.getElementById(
"piggyInitialLabel");if(initialLabel)initialLabel.textContent=id?"Saldo Atual (R$)":"Saldo Inicial (R$)";if(id){const p=appState.piggybanks.find(x=>x.id===id);if(p){
document.getElementById("piggyName").value=p.name;document.getElementById("piggyInitial").value=p.amount;document.getElementById("piggyTarget").value=p.target||
"";document.getElementById("piggyDeadline").value=p.deadline||"";document.getElementById("piggyDesc").value=p.desc||"";document.getElementById("piggyIcon").value=
p.icon}}document.getElementById("piggyModal").classList.remove("hidden")}function closePiggyModal(){document.getElementById("piggyModal").classList.add("hidden")}
function savePiggybank(e){e.preventDefault();if(piggyPhotoBusy)return;const id=document.getElementById("piggyId").value;const name=document.getElementById("pigg\
yName").value;const initial=parseFloat(document.getElementById("piggyInitial").value)||0;const target=parseFloat(document.getElementById("piggyTarget").value)||
0;const deadline=document.getElementById("piggyDeadline").value;const desc=document.getElementById("piggyDesc").value.trim();const icon=document.getElementById(
"piggyIcon").value;if(id){const p=appState.piggybanks.find(x=>x.id===id);if(p){const previousAmount=Number(p.amount)||0;const delta=initial-previousAmount;p.name=
name;p.amount=initial;p.target=target;p.deadline=deadline;p.desc=desc;p.icon=icon;p.coverImage=piggyPhotoDraft;if(Math.abs(delta)>.009){appState.piggyLogs=appState.
piggyLogs||[];appState.piggyLogs.push({id:"pl_"+uid(),piggyId:id,type:delta>0?"deposit":"withdraw",amount:Math.abs(delta),desc:"Ajuste de saldo do cofrinho",date:localToday()})}}}else{
const newId="p_"+uid();appState.piggybanks.push({id:newId,name,amount:initial,target,deadline,desc,icon,coverImage:piggyPhotoDraft});appState.piggyLogs=appState.
piggyLogs||[];appState.piggyLogs.push({id:"pl_"+uid(),piggyId:newId,type:"deposit",amount:initial,desc:"Aporte Inicial",date:localToday()})}saveData();closePiggyModal();
renderPiggybanks();updateDashboard();showToast("Cofrinho salvo com sucesso!")}function editPiggy(id){openPiggyModal(id)}async function deletePiggy(id){if(await ffAsk(
"Deseja excluir este cofrinho? O valor guardado nele será apagado e NÃO volta para o saldo.")){appState.piggybanks=appState.piggybanks.filter(p=>p.id!==id);appState.
piggyLogs=appState.piggyLogs.filter(l=>l.piggyId!==id);saveData();renderPiggybanks();updateDashboard();showToast("Cofrinho excluído.","error")}}function openPiggyTxModal(piggyId){
document.getElementById("piggyTxForm").reset();document.getElementById("piggyTxSourceId").value=piggyId;const targetSelect=document.getElementById("piggyTxTarge\
tId");targetSelect.innerHTML="";appState.piggybanks.filter(p=>p.id!==piggyId).forEach(p=>{targetSelect.innerHTML+=`<option value="${p.id}">${esc(p.name)} (${formatCurr(
p.amount)})</option>`});togglePiggyTxFields();document.getElementById("piggyTxModal").classList.remove("hidden")}function closePiggyTxModal(){document.getElementById(
"piggyTxModal").classList.add("hidden")}function togglePiggyTxFields(){const type=document.getElementById("piggyTxType").value;const targetGroup=document.getElementById(
"targetPiggyGroup");if(type==="transfer"){targetGroup.classList.remove("hidden")}else{targetGroup.classList.add("hidden")}}function savePiggyTransaction(e){e.preventDefault();
const sourceId=document.getElementById("piggyTxSourceId").value;const type=document.getElementById("piggyTxType").value;const amount=r2(parseFloat(document.getElementById(
"piggyTxAmount").value));if(!(amount>0)){showToast("Informe um valor maior que zero.","error");return}const desc=document.getElementById("piggyTxDesc").value||"\
Movimentação";const selectedMonth=document.getElementById("piggyMonthFilter");const selectedYear=document.getElementById("piggyYearFilter");const now=new Date;
const chosenMonth=selectedMonth?Number(selectedMonth.value):now.getMonth();const chosenYear=selectedYear?Number(selectedYear.value):now.getFullYear();const chosenDay=Math.
min(now.getDate(),new Date(chosenYear,chosenMonth+1,0).getDate());const today=`${chosenYear}-${String(chosenMonth+1).padStart(2,"0")}-${String(chosenDay).padStart(
2,"0")}`;const source=appState.piggybanks.find(p=>p.id===sourceId);if(!source)return;if(type==="deposit"){source.amount=r2(source.amount+amount);appState.piggyLogs.
push({id:uid(),piggyId:sourceId,type:"deposit",amount,desc,date:today})}else if(type==="withdraw"){if(source.amount<amount){showToast("Saldo insuficiente neste \
cofrinho!","error");return}source.amount=r2(source.amount-amount);appState.piggyLogs.push({id:uid(),piggyId:sourceId,type:"withdraw",amount,desc,date:today})}else if(type===
"transfer"){const targetId=document.getElementById("piggyTxTargetId").value;const target=appState.piggybanks.find(p=>p.id===targetId);if(!target||target.id===source.
id){showToast(target?"Escolha um cofrinho de destino diferente.":"Selecione um cofrinho de destino.","error");return}if(source.amount<amount){showToast("Saldo i\
nsuficiente para transferir!","error");return}source.amount=r2(source.amount-amount);target.amount=r2(target.amount+amount);appState.piggyLogs.push({id:uid(),piggyId:sourceId,
type:"transfer_out",amount,desc:`Transf. para ${target.name}`,date:today});appState.piggyLogs.push({id:uid(),piggyId:targetId,type:"transfer_in",amount,desc:`Tr\
ansf. de ${source.name}`,date:today})}saveData();closePiggyTxModal();renderPiggybanks();updateDashboard();showToast("Movimentação concluída!")}function openPiggyHistModal(piggyId){
const p=appState.piggybanks.find(x=>x.id===piggyId);if(!p)return;document.getElementById("piggyHistTitle").textContent=`Histórico - ${p.name}`;const tbody=document.
getElementById("piggyHistBody");tbody.innerHTML="";const logs=appState.piggyLogs.filter(l=>l.piggyId===piggyId).sort((a,b)=>new Date(b.date)-new Date(a.date));if(logs.
length===0){tbody.innerHTML=`<tr><td colspan="4" class="py-4 text-center text-gray-500">Nenhum histórico registrado.</td></tr>`}else{logs.forEach(l=>{const isPlus=l.
type==="deposit"||l.type==="transfer_in";tbody.innerHTML+=`
<tr>
<td class="py-2 text-gray-400">${formatDate(l.date)}</td>
<td class="py-2 uppercase text-[10px] font-bold ${isPlus?"text-emerald-400":"text-rose-400"}">${esc(piggyTypeLabel(l.type))}</td>
<td class="py-2 text-gray-200">${esc(l.desc)}</td>
<td class="py-2 text-right font-semibold ${isPlus?"text-emerald-400":"text-rose-400"}">
${isPlus?"+":"-"} ${formatCurr(l.amount)}
</td>
</tr>
`})}document.getElementById("piggyHistModal").classList.remove("hidden")}function closePiggyHistModal(){document.getElementById("piggyHistModal").classList.add(
"hidden")};function renderHistoryTable(){const tbody=document.getElementById("historyTableBody");if(!tbody)return;tbody.innerHTML="";const search=document.getElementById(
"histSearch").value.toLowerCase();const filterType=document.getElementById("histTypeFilter").value;const catSel=document.getElementById("histCatFilter");const cats=[
...new Set(appState.transactions.map(t=>t.category).filter(Boolean))].sort();const prevCat=catSel.value;catSel.innerHTML='<option value="all">Categorias</option\
>'+cats.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join("");catSel.value=cats.includes(prevCat)?prevCat:"all";const catF=catSel.value;let items=[];appState.
transactions.forEach(t=>{items.push({id:t.id,source:"tx",catRaw:t.category,type:t.type,desc:t.desc,category:t.category+(t.method?` (${t.method})`:""),date:t.date,
amount:t.amount})});if(filterType==="all"||filterType==="piggy"){appState.piggyLogs.forEach(l=>{const piggy=appState.piggybanks.find(p=>p.id===l.piggyId);items.
push({id:l.id,source:"piggy",type:"piggy",desc:`${l.desc} [${piggy?piggy.name:"Cofrinho"}]`,category:`Cofrinho (${piggyTypeLabel(l.type)})`,date:l.date,amount:l.
amount})})}const fM=document.getElementById("filterMonth").value,fY=document.getElementById("filterYear").value;items=items.filter(i=>{if(i.date){const d=new Date(
i.date+"T00:00:00");if(d.getFullYear().toString()!==fY.toString())return false;if(fM!=="all"&&d.getMonth().toString()!==fM.toString())return false}const matchSearch=i.
desc.toLowerCase().includes(search)||i.category.toLowerCase().includes(search);const matchType=filterType==="all"||i.type===filterType;return matchSearch&&matchType&&
(catF==="all"||i.catRaw===catF)});items.sort((a,b)=>new Date(b.date)-new Date(a.date));if(items.length===0){tbody.innerHTML=`<tr><td colspan="6" class="p-4 text\
-center text-gray-500">Nenhum registro neste período.</td></tr>`;return}items.forEach(i=>{const tr=document.createElement("tr");tr.className="hover:bg-dark-hov\
er transition";let badge="";let amountClass="";let prefix="";if(i.type==="income"){badge=`<span class="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-\
full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"><i class="fa-solid fa-arrow-down text-[9px]"></i><span>Entrada</\
span></span>`;amountClass="text-emerald-400";prefix="+ "}else if(i.type==="expense"){badge=`<span class="inline-flex items-center space-x-1 px-2.5 py-0.5 rounde\
d-full text-[10px] font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20"><i class="fa-solid fa-arrow-up text-[9px]"></i><span>Gasto</span></span\
>`;amountClass="text-rose-400";prefix="- "}else{badge=`<span class="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-b\
lue-500/10 text-blue-400 border border-blue-500/20"><i class="fa-solid fa-piggy-bank text-[9px]"></i><span>Cofrinho</span></span>`;amountClass="text-blue-400";prefix=
"• "}tr.innerHTML=`
<td class="p-3">${badge}</td>
<td class="p-3 font-medium text-white">${esc(i.desc)}${tagsHTML(i)}</td>
<td class="p-3 text-gray-400">${i.type==="income"||i.type==="expense"?categoryChipHTML(i.category,i.type):esc(i.category)}</td>
<td class="p-3 text-gray-400">${formatDate(i.date)}</td>
<td class="p-3 text-right font-semibold ${amountClass}">${prefix}${formatCurr(i.amount)}</td>
<td class="p-3 text-center">
${i.source==="tx"?`<button aria-label="Editar" onclick="editTransaction('${i.id}')" class="text-gray-500 hover:text-gold-500 p-1 transition"><i class="fa-solid \
fa-pen"></i></button><button aria-label="Excluir" onclick="deleteTransaction('${i.id}')" class="text-gray-500 hover:text-rose-400 p-1"><i class="fa-solid fa-tra\
sh"></i></button>`:'<span class="text-gray-600">-</span>'}
</td>
`;tbody.appendChild(tr)})}function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c])}function uid(){
return crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2)}function localToday(){const d=new Date;return`${d.getFullYear()}\
-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`}function refreshAll(){renderIncomesTable();renderExpensesTable();renderHistoryTable();
renderPiggybanks();updateDashboard()};function sanitizeState(src){const id=v=>String(v??uid()).replace(/[^\w-]/g,"_");const pid=v=>/^pg:[\w-]+$/.test(String(v))?
String(v):id(v);const num=v=>{const n=Number(v);return isFinite(n)?n:NaN};function validDate(value){if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))
return false;const d=new Date(value+"T00:00:00Z");return Number.isFinite(+d)&&d.toISOString().slice(0,10)===value}const transactions=(src.transactions||[]).filter(
t=>t&&["income","expense"].includes(t.type)&&num(t.amount)>0&&validDate(t.date)).map(t=>({...t,id:id(t.id),desc:String(t.desc||t.description||"Sem descrição"),
amount:num(t.amount),category:String(t.category||"Outros")}));const piggybanks=(src.piggybanks||[]).filter(p=>p&&p.name).map(p=>({...p,id:id(p.id),name:String(p.
name),amount:num(p.amount)||0,target:num(p.target)||0,icon:/^fa-[\w-]+$/.test(p.icon||"")?p.icon:"fa-piggy-bank"}));const ids=new Set(piggybanks.map(p=>p.id));const piggyLogs=(src.
piggyLogs||[]).filter(l=>l&&ids.has(id(l.piggyId))&&num(l.amount)>=0).map(l=>({...l,id:id(l.id),piggyId:id(l.piggyId),amount:num(l.amount)}));const accounts=(Array.
isArray(src.accounts)?src.accounts:[]).filter(a=>a&&a.name).map(a=>({id:id(a.id),name:String(a.name),initial:num(a.initial)||0,color:/^#[0-9a-f]{6}$/i.test(a.color||
"")?a.color:"#0A84FF",logo:typeof a.logo==="string"&&/^data:image\/(png|jpeg|webp);base64,/.test(a.logo)&&a.logo.length<8e4?a.logo:void 0}));const transfers=(Array.
isArray(src.transfers)?src.transfers:[]).filter(f=>f&&num(f.amount)>0).map(f=>({...f,id:id(f.id),from:pid(f.from),to:pid(f.to),amount:num(f.amount),date:String(
f.date||localToday())}));const templates=(Array.isArray(src.templates)?src.templates:[]).filter(t=>t&&t.label&&num(t.amount)>0).map(t=>({...t,amount:num(t.amount),
label:String(t.label)}));const st=src.settings&&typeof src.settings==="object"?src.settings:{};const pick=(v,list,d)=>list.includes(Number(v))?Number(v):d;const settings={
name:String(st.name||"").slice(0,40),hideVals:!!st.hideVals,lockMin:pick(st.lockMin,[0,1,5,15,30],5),backupDays:pick(st.backupDays,[0,7,14,30],7),evolStart:pick(
st.evolStart,[0,1,2,3,4,5,6,7,8,9,10,11],8),fontPct:pick(st.fontPct,[90,100,110,125],100),theme:["light","dark","system"].includes(st.theme)?st.theme:"dark",accent:[
"blue","green","purple","pink","orange","mint","neon","mono","graphite","laranja"].includes(st.accent)?st.accent:"blue",lang:["pt","en","es"].includes(st.lang)?
st.lang:"pt",currency:["BRL","USD","EUR","GBP"].includes(st.currency)?st.currency:"BRL",dateFmt:["dmy","mdy","ymd"].includes(st.dateFmt)?st.dateFmt:"dmy",compact:!!st.
compact,noAnim:!!st.noAnim,startTab:["dashboard","incomes","expenses","piggybanks","history","accounts","analysis"].includes(st.startTab)?st.startTab:"dashboard",
startPeriod:st.startPeriod==="all"?"all":"month"};return{transactions,piggybanks,piggyLogs,accounts,transfers,templates,settings,skipped:(src.transactions||[]).
length-transactions.length}};function closeTxEdit(){const m=document.getElementById("txEditModal");if(m)m.remove()}function editTransaction(id){const t=appState.
transactions.find(x=>x.id===id);if(!t)return;closeTxEdit();const m=document.createElement("div");m.id="txEditModal";m.setAttribute("role","dialog");m.setAttribute(
"aria-modal","true");m.className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm";const c="w-full bg-dark-bg border border\
-dark-border rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-gold-500";m.innerHTML=`<form class="bg-dark-card border border-dark-border \
rounded-2xl p-6 w-full max-w-md space-y-3">
<h3 class="font-bold text-white">Editar ${t.type==="income"?"entrada":"gasto"}</h3>
<input id="teDesc" required class="${c}" placeholder="Descrição" value="${esc(t.desc)}">
<input id="teAmount" type="number" step="0.01" min="0.01" required class="${c}" value="${t.amount}">
<input id="teDate" type="date" required class="${c}" value="${esc(t.date)}">
<input id="teCat" required class="${c}" placeholder="Categoria" value="${esc(t.category)}">
<input id="teTags" maxlength="60" placeholder="Etiquetas (separe por vírgula)" class="${c}" value="${esc((t.tags||[]).join(", "))}">
<select id="teAcc"  class="${c}">${accOpts(t.account)}</select>
${t.type==="expense"?`<input id="teMethod" class="${c}" placeholder="Forma de pagamento" value="${esc(t.method||"")}">`:""}
<div class="flex justify-end gap-2"><button type="button" onclick="closeTxEdit()" class="px-4 py-2 text-xs rounded-xl bg-dark-border text-gray-300">Cancelar</bu\
tton><button class="px-4 py-2 text-xs rounded-xl bg-gold-500 text-black font-bold">Salvar</button></div></form>`;m.querySelector("form").onsubmit=ev=>{ev.preventDefault();
const amt=parseFloat(document.getElementById("teAmount").value);if(!(amt>0)){showToast("Informe um valor maior que zero.","error");return}const description=document.
getElementById("teDesc").value.trim();if(!description)return showToast("Informe a descrição.","error");t.tags=parseTags(document.getElementById("teTags").value);
t.desc=description;t.amount=amt;t.date=document.getElementById("teDate").value;t.category=document.getElementById("teCat").value;if(t.type==="expense")t.method=
document.getElementById("teMethod").value;t.account=document.getElementById("teAcc").value||void 0;saveData();closeTxEdit();refreshAll();showToast("Registro atu\
alizado!")};document.body.appendChild(m);document.getElementById("teDesc").focus()}function initExtras(){document.addEventListener("keydown",e=>{if(e.key!=="Esc\
ape")return;closeTxEdit();[closePiggyModal,closePiggyTxModal,closePiggyHistModal].forEach(f=>{try{f()}catch(_){}})})}const CATS=["Alimentação","Transporte","L\
azer","Compras","Compras Online","Assinaturas","Estudos","Saúde","Família","Contas","Outros"];const IN="w-full bg-dark-bg border border-dark-border rounded-xl\
 px-3 py-2 text-xs text-white focus:outline-none focus:border-gold-500";const BTN="px-4 py-2 text-xs rounded-xl bg-gold-500 text-black font-bold";const catOpts=sel=>CATS.
map(c=>`<option ${c===sel?"selected":""}>${c}</option>`).join("");const mk=(y,m)=>`${y}-${String(m).padStart(2,"0")}`;function quickAdd(){closeTxEdit();const T=appState.
templates,P=appState.prefs||{};const m=document.createElement("div");m.id="txEditModal";m.setAttribute("role","dialog");m.className="fixed inset-0 bg-black/80 z\
-50 flex items-center justify-center p-4 backdrop-blur-sm overflow-y-auto";const chips=T.map((t,i)=>`<span class="inline-flex items-center rounded-full bg-dark-\
bg border border-dark-border text-xs"><button onclick="useTemplate(${i})" class="px-3 py-1.5 text-gray-200">${esc(t.label)}</button><button aria-label="Remover \
modelo" onclick="delTemplate(${i})" class="pr-2 text-gray-500 hover:text-rose-400">×</button></span>`).join("");m.innerHTML=`<div class="bg-dark-card border bo\
rder-dark-border rounded-2xl p-6 w-full max-w-sm space-y-3"><h3 class="font-bold text-white">Lançamento rápido</h3>${chips?`<div class="flex flex-wrap gap-2">${chips}\
</div>`:""}<textarea id="qPaste" rows="2" placeholder="Cole aqui a mensagem do banco (opcional)" oninput="parsePaste(this.value)" class="${IN}"></textarea><sele\
ct id="qType" class="${IN}"><option value="expense">Gasto</option><option value="income">Entrada</option></select><input id="qAmt" type="number" step="0.01" min\
="0.01" inputmode="decimal" placeholder="Valor (R$)" class="${IN}"><input id="qDesc" placeholder="Descrição" onchange="const c=suggestCat(this.value,document.ge\
tElementById('qType').value); if(c) document.getElementById('qCat').value=c" class="${IN}"><select id="qCat" class="${IN}">${catOpts(P.cat)}</select><select id=\
"qAcc" class="${IN}">${accOpts(P.acc)}</select><div class="grid grid-cols-2 gap-2"><input id="qDate" type="date" value="${localToday()}" class="${IN}" aria-labe\
l="Data"><select id="qMeth" class="${IN}" aria-label="Forma de pagamento">${[...document.getElementById("expMethod").options].map(o=>`<option>${esc(o.value)}</o\
ption>`).join("")}</select></div><label class="flex items-center gap-2 text-xs text-gray-400"><input id="qTpl" type="checkbox"> Salvar como modelo de um toque</\
label><div class="flex justify-end gap-2"><button onclick="closeTxEdit()" class="px-4 py-2 text-xs rounded-xl bg-dark-border text-gray-300">Cancelar</button><bu\
tton id="qSave" class="${BTN}">Salvar</button></div></div>`;document.body.appendChild(m);document.getElementById("qAmt").focus();const valueField=m.querySelector(
"#qAmt"),description=m.querySelector("#qDesc");const feedback=document.createElement("div");feedback.id="quickError";feedback.setAttribute("role","alert");function clearFeedback(){
const field=m.querySelector('[aria-describedby="quickError"]');field?.removeAttribute("aria-invalid");field?.removeAttribute("aria-describedby");feedback.remove()}
function showFieldError(field,message){field.after(feedback);feedback.textContent=message;field.setAttribute("aria-invalid","true");field.setAttribute("aria-des\
cribedby",feedback.id);field.focus()}for(const field of[valueField,description]){field.setAttribute("aria-required","true");field.addEventListener("input",()=>{
if(field.hasAttribute("aria-invalid"))clearFeedback()})}valueField.enterKeyHint="next";valueField.addEventListener("keydown",event=>{if(event.key==="Enter"&&!event.
isComposing){event.preventDefault();if(Number.isFinite(quickAmount(valueField.value)))description.focus();else showFieldError(valueField,"Use um valor positivo,\
 como 12,50.")}});document.getElementById("qSave").onclick=()=>{clearFeedback();const amount=quickAmount(valueField.value),desc=description.value.trim();if(!Number.
isFinite(amount))return showFieldError(valueField,"Use um valor positivo, como 12,50.");if(!desc)return showFieldError(description,"Descreva o lançamento. Exemp\
lo: Mercado.");const type=document.getElementById("qType").value,category=document.getElementById("qCat").value,account=document.getElementById("qAcc").value||void 0;
appState.transactions.push({id:uid(),type,desc,amount,category,date:document.getElementById("qDate").value||localToday(),account,...type==="expense"?{method:document.
getElementById("qMeth").value||"Pix"}:{}});appState.prefs={cat:category,acc:account||""};if(document.getElementById("qTpl").checked&&T.length<12)T.push({label:`${desc}\
 ${formatCurr(amount)}`,type,amount,desc,category,account});saveData();closeTxEdit();refreshAll()}}function quickAmount(input){const value=input.trim().replace(
/^R\$\s*/i,"").replace(/[x×]/gi,"*").replace(/÷/g,"/");if(!value||value.length>150||/\d\s+\d/.test(value))return NaN;const text=value.replace(/\s/g,"");let i=0;
function term(){if(text[i]==="-"){i++;return-term()}if(text[i]==="("){i++;const n=sum();if(text[i++]!==")")return NaN;return n}const part=text.slice(i).match(/^(?:[1-9]\d{0,2}(?:\.\d{3})+(?:,\d{1,2})|\d*[.,]\d{1,2}|\d+)/);
if(!part)return NaN;i+=part[0].length;const raw=part[0];return Number((/\.\d{3}/.test(raw)?raw.replace(/\./g,""):raw).replace(",","."))}function product(){let n=term();
while(text[i]==="*"||text[i]==="/"){const op=text[i++],next=term();n=op==="*"?n*next:n/next}return n}function sum(){let n=product();while(text[i]==="+"||text[i]===
"-"){const op=text[i++],next=product();n=op==="+"?n+next:n-next}return n}const result=sum();const cents=Math.round((result+Number.EPSILON*result)*100);return i===
text.length&&Number.isSafeInteger(cents)&&cents>0?cents/100:NaN}function initPlan(){document.body.insertAdjacentHTML("beforeend",`<div class="fixed bottom-5 rig\
ht-5 z-40 flex flex-col gap-2"><button aria-label="Ocultar valores" onclick="document.body.classList.toggle('hide-vals')" class="w-10 h-10 rounded-full bg-dark-\
card border border-dark-border text-gray-300 shadow-lg"><i class="fa-solid fa-eye-slash"></i></button><button aria-label="Lançamento rápido" onclick="quickAdd()\
" class="w-12 h-12 rounded-full bg-gold-500 text-black text-xl shadow-lg"><i class="fa-solid fa-plus"></i></button></div>`);refreshAll()}const BANKS={Nubank:"#8\
a05be",Itaú:"#ec7000",Bradesco:"#cc092f",Caixa:"#0070af","Banco do Brasil":"#f8d117",Santander:"#ec0000",Inter:"#ff7a00","C6 Bank":"#919db5","Mercado Pago":"#0\
0b1ea",PicPay:"#21c25e","Dinheiro (carteira)":"#30D158"};;function accOpts(sel){return'<option value="">Sem conta</option>'+(appState.accounts||[]).map(a=>`<opt\
ion value="${esc(a.id)}" ${a.id===sel?"selected":""}>${esc(a.name)}</option>`).join("")}function accBalance(a){let b=Number(a.initial)||0;appState.transactions.
forEach(t=>{if(t.account===a.id)b+=t.type==="income"?t.amount:-t.amount});(appState.transfers||[]).forEach(f=>{if(f.to===a.id)b+=f.amount;if(f.from===a.id)b-=f.
amount});return r2(b)}function fillAccSelects(){["incAccount","expAccount","piggyTxAccount"].forEach(i=>{const e=document.getElementById(i);if(e){const v=e.value;
e.innerHTML=accOpts(v);e.value=v}})}function addAccount(){const name=document.getElementById("acName").value.trim();if(!name)return showToast("Informe o nome do\
 banco.","error");appState.accounts.push({id:uid(),name,initial:parseBR(document.getElementById("acInit").value)||0,color:document.getElementById("acColor").value});
saveData();fillAccSelects();renderAccounts();showToast("Conta adicionada!")}function parseBR(v){let t=String(v??"").replace(/[R$\s]/g,"");if(!t)return NaN;const neg=t.
startsWith("-")||/^\(.*\)$/.test(t);t=t.replace(/[-()]/g,"");if(t.includes(","))t=t.replace(/\./g,"").replace(",",".");else if(/^\d{1,3}(\.\d{3})+$/.test(t))t=t.
replace(/\./g,"");const n=Number(t);return isFinite(n)?neg?-n:n:NaN}function adjustAccount(i){const a=appState.accounts[i];closeTxEdit();const m=document.createElement(
"div");m.id="txEditModal";m.setAttribute("role","dialog");m.setAttribute("aria-modal","true");m.className="fixed inset-0 bg-black/80 z-50 flex items-center just\
ify-center p-4 backdrop-blur-sm";m.innerHTML=`<div class="bg-dark-card border border-dark-border rounded-2xl p-6 w-full max-w-sm space-y-3"><div class="flex ite\
ms-center gap-3">${logoHTML(a)}<h3 class="font-bold text-white">Ajustar saldo: ${esc(a.name)}</h3></div><p class="text-xs text-gray-400">Informe o saldo que apa\
rece hoje no app do banco. O app calcula a diferença e corrige.</p><input id="adjVal" inputmode="decimal" placeholder="Ex: 1.234,56" value="${accBalance(a).toFixed(
2).replace(".",",")}" class="${IN}"><p id="adjHint" class="text-[11px] text-gray-500">Saldo atual no app: ${formatCurr(accBalance(a))}</p><div class="flex justi\
fy-end gap-2"><button onclick="closeTxEdit()" class="px-4 py-2 text-xs rounded-xl bg-dark-border text-gray-300">Cancelar</button><button id="adjOk" class="${BTN}\
">Salvar saldo</button></div></div>`;document.body.appendChild(m);const inp=document.getElementById("adjVal");inp.focus();inp.select();inp.oninput=()=>{const n=parseBR(
inp.value);document.getElementById("adjHint").textContent=isFinite(n)?"Ficará: "+formatCurr(n):"Valor inválido"};const save=()=>{const n=parseBR(inp.value);if(!isFinite(
n))return showToast("Valor inválido.","error");a.initial=(Number(a.initial)||0)+(n-accBalance(a));saveData();closeTxEdit();renderAccounts();updateDashboard();showToast(
"Saldo ajustado!")};document.getElementById("adjOk").onclick=save;inp.onkeydown=e=>{if(e.key==="Enter")save()}}async function delAccount(i){const a=appState.accounts[i];
if(!await ffAsk(`Excluir "${a.name}"? Os lançamentos ficam, mas sem conta.`))return;appState.transactions.forEach(t=>{if(t.account===a.id)delete t.account});appState.
transfers=appState.transfers.filter(f=>f.from!==a.id&&f.to!==a.id);appState.accounts.splice(i,1);saveData();fillAccSelects();renderAccounts()}function assignAll(){
const id=document.getElementById("asgAcc").value;if(!id)return;const a=appState.accounts.find(x=>x.id===id);let net=0,n=0;appState.transactions.forEach(t=>{if(!t.
account){t.account=id;net+=t.type==="income"?t.amount:-t.amount;n++}});if(a)a.initial=(Number(a.initial)||0)-net;saveData();renderAccounts();updateDashboard();showToast(
`${n} lançamentos atribuídos. O saldo da conta não mudou.`)}function initAccounts(){appState.accounts=appState.accounts||[];appState.transfers=appState.transfers||
[];document.querySelector("nav").insertAdjacentHTML("beforeend",`<button onclick="switchTab('accounts')" id="nav-accounts" class="nav-btn w-full flex items-cent\
er space-x-3 px-4 py-3 rounded-xl font-medium text-sm text-gray-400 hover:text-white hover:bg-dark-hover transition-all duration-200"><i class="fa-solid fa-buil\
ding-columns w-5 text-center"></i><span>Minhas Contas</span></button>`);document.querySelector("main").insertAdjacentHTML("beforeend",'<section id="tab-accounts\
" class="tab-content hidden space-y-6"><div id="accBody" class="space-y-6"></div></section>');const lab=t=>`<label class="block text-xs text-gray-400 mb-1.5">${t}\
</label>`;[["incCategory","incAccount"],["expMethod","expAccount"]].forEach(([ref,id])=>document.getElementById(ref).closest("div").insertAdjacentHTML("afterend",
`<div>${lab("Conta")}<select id="${id}" aria-label="Conta" class="w-full bg-dark-bg border border-dark-border rounded-xl px-3 py-2.5 text-xs text-white focus:ou\
tline-none">${accOpts()}</select></div>`))};function suggestCat(desc,type){const k=String(desc).trim().toLowerCase();if(k.length<3)return null;const vote=f=>{const c={};
appState.transactions.forEach(t=>{if(t.type===type&&t.desc.length>=3&&f(t.desc.toLowerCase()))c[t.category]=(c[t.category]||0)+1});return Object.entries(c).sort(
(a,b)=>b[1]-a[1])[0]};const best=vote(d=>d===k)||vote(d=>d.includes(k)||k.includes(d));return best?best[0]:null}function parsePaste(txt){const mt=txt.match(/R\$\s*([\d.]+,\d{2})/i);
if(!mt)return;document.getElementById("qAmt").value=mt[1].replace(/\./g,"").replace(",",".");document.getElementById("qType").value=/recebeu|recebid|dep[óo]sito|cr[ée]dito em|estorno/i.
test(txt)?"income":"expense";const d=txt.replace(mt[0],"").replace(/\s+/g," ").trim().slice(0,40);const de=document.getElementById("qDesc");if(!de.value)de.value=
d}function useTemplate(i){const t=appState.templates[i];if(!t)return;appState.transactions.push({id:uid(),type:t.type,desc:t.desc,amount:t.amount,category:t.category,
date:localToday(),account:t.account,...t.type==="expense"?{method:"Dinheiro/Pix"}:{}});saveData();closeTxEdit();refreshAll();showToast(`${t.label} lançado!`)}function delTemplate(i){
appState.templates.splice(i,1);saveData();quickAdd()}function initSmart(){appState.templates=appState.templates||[];[["incDesc","incCategory","income"],["expDes\
c","expCategory","expense"]].forEach(([d,c,t])=>document.getElementById(d).addEventListener("change",()=>{const v=suggestCat(document.getElementById(d).value,t),
sel=document.getElementById(c);if(v&&[...sel.options].some(o=>o.value===v))sel.value=v}));updateDashboard()}const BANK_INI={"Banco do Brasil":"BB","Mercado Pago":"\
MP","Dinheiro (carteira)":"$","C6 Bank":"C6",Itaú:"It",Nubank:"Nu",Caixa:"CX",Bradesco:"Br",Santander:"St",Inter:"In",PicPay:"Pp"};function logoHTML(a,size=40){
const dim=Math.max(16,Math.min(96,Number(size)||40));if(a.logo&&/^data:image\/(png|jpeg|webp);base64,/.test(a.logo))return`<img src="${esc(a.logo)}" alt="" styl\
e="width:${dim}px;height:${dim}px" class="nx-bank-mark rounded-xl object-cover">`;const name=String(a.name||"Conta").trim();const key=name.toLowerCase();const initials=/nubank/.
test(key)?"Nu":/mercado pago/.test(key)?"MP":BANK_INI[name]||name.split(/\s+/).slice(0,2).map(w=>w[0]||"").join("").toUpperCase();const color=/^#[0-9a-f]{6}$/i.
test(a.color||"")?a.color:"#315a9c";const symbol=/mercado pago/.test(key)?'<path d="M7 16l5-4 4 2 4-2 5 4-7 6-5-2-3 1z" fill="none" stroke="white" stroke-width=\
"1.5" stroke-linejoin="round"/>':/nubank/.test(key)?'<path d="M8 23V13l5 3 5-5 6 3v9" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-\
linejoin="round"/>':"";return`<span class="nx-bank-mark" aria-hidden="true" style="width:${dim}px;height:${dim}px;--mark:${color}"><svg viewBox="0 0 32 32" widt\
h="100%" height="100%" focusable="false">${symbol||'<text x="16" y="21" text-anchor="middle" fill="white" font-size="13" font-weight="750" font-family="system-u\
i,sans-serif">'+esc(initials)+"</text>"}</svg></span>`}function pickLogo(i){const inp=document.createElement("input");inp.type="file";inp.accept="image/png,imag\
e/jpeg,image/webp,image/svg+xml";inp.onchange=()=>{const f=inp.files[0];if(!f)return;const url=URL.createObjectURL(f),img=new Image;img.onload=()=>{const c=document.
createElement("canvas");c.width=c.height=96;const x=c.getContext("2d"),r=Math.max(96/img.width,96/img.height);x.fillStyle="#fff";x.fillRect(0,0,96,96);x.drawImage(
img,(96-img.width*r)/2,(96-img.height*r)/2,img.width*r,img.height*r);appState.accounts[i].logo=c.toDataURL("image/png");URL.revokeObjectURL(url);saveData();renderAccounts();
showToast("Logo atualizado!")};img.onerror=()=>showToast("Não consegui ler essa imagem.","error");img.src=url};inp.click()}function rmLogo(i){delete appState.accounts[i].
logo;saveData();renderAccounts()}function undoDelete(){const t=window._undo;if(!t)return;appState.transactions.push(t);window._undo=null;saveData();refreshAll();
document.getElementById("toast").classList.add("hidden");showToast("Registro restaurado!")};(function(){const EXP_CATS=["Alimentação","Transporte","Lazer","Co\
mpras","Compras Online","Assinaturas","Estudos","Saúde","Família","Contas","Outros"];const INC_CATS=["Salário","YouTube","Serviços Extras","Presentes","Reem\
bolsos","Outros"];const KW={Alimentação:/ifood|restaurante|lanchonete|lanche|padaria|mercado|supermerc|a[çc]ougue|pizza|burger|rappi|a[çc]a[ií]|caf[ée]|sorvete/i,
Transporte:/uber|99 ?app|99pop|posto |combust|estacionamento|sem parar|ped[áa]gio|metr[ôo]|[ôo]nibus|bilhete/i,Assinaturas:/netflix|spotify|youtube ?premium|prime ?video|disney|hbo|apple\.com|google ?(one|play)|icloud|assinatura/i,
Lazer:/cinema|ingresso|steam|playstation|xbox|teatro|show /i,Compras:/loja/i,Estudos:/curso|udemy|alura|faculdade|escola|livro/i,Saúde:/farm[áa]cia|farma|drog|rem[ée]dio|m[ée]dic|consulta|cl[ií]nica|dentista|hospital|exame|laborat[óo]rio|plano de sa/i,
Família:/\bm[ãa]e\b|\bpai\b|irm[ãa]o?|filh[oa]|fam[ií]lia|mesada/i,Contas:/energia|cpfl|enel|[áa]gua|sabesp|internet|vivo|claro|aluguel|condom[íi]nio|boleto|fatura|seguro|iptu|ipva/i};
const ONLINE=/shopee|shopp?e\b|tik ?tok ?shop|tiktok|mercado ?livre|mercadolivre|aliexpress|ali ?express|alibaba|shein|temu|amazon(?! ?prime)|magalu|magazine ?luiza|americanas|submarino|casas ?bahia|kabum|netshoes|zattini|dafiti|enjoei|olx|shopify|\bwish\b|\bmeli\b|\bnuvem ?shop|bytedance|shpp brasil|marketplace vendas|epague|ips brazil|bass pago|confipag|paguefy|cn pay|jim\.com/i;
window.__ONLINE_RE=ONLINE;const INC_KW={Salário:/sal[áa]rio|folha|proventos/i,YouTube:/youtube|adsense/i,Reembolsos:/estorno|reembolso|devolu/i};const pad=n=>String(
n).padStart(2,"0");let S={rows:[],flip:false,acc:"",file:""};function guessCat(desc,type){if(type!=="income"&&ONLINE.test(desc)&&!/prime ?video|amazon ?prime|kindle ?unl/i.
test(desc))return"Compras Online";try{const c=suggestCat(desc,type);if(c)return c}catch(_){}const map=type==="income"?INC_KW:KW;for(const k in map)if(map[k].test(
desc))return k;return"Outros"}function pDate(s){s=String(s||"").trim();let m;if(m=s.match(/^(\d{4})-(\d{2})-(\d{2})/))return chk(m[1],m[2],m[3]);if(m=s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/))
return chk(m[3].length===2?"20"+m[3]:m[3],m[2],m[1]);return null}function chk(y,mo,d){const iso=String(y)+"-"+pad(+mo)+"-"+pad(+d);const date=new Date(iso+"T00:\
00:00Z");return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===iso?iso:null}function parseOFX(text){const rows=[],tag=(b,t)=>{const m=b.match(
new RegExp("<"+t+">([^<\\r\\n]*)","i"));return m?m[1].trim():""};(text.match(/<STMTTRN>[\s\S]*?(?=<\/STMTTRN>|<STMTTRN>|<\/BANKTRANLIST>|$)/gi)||[]).forEach(b=>{
const raw=tag(b,"DTPOSTED"),date=raw?chk(raw.slice(0,4),raw.slice(4,6),raw.slice(6,8)):null;const a=Number(tag(b,"TRNAMT").replace(",","."));if(!date||!isFinite(
a)||a===0)return;rows.push({date,desc:tag(b,"MEMO")||tag(b,"NAME")||"Sem descrição",a,id:tag(b,"FITID")})});return rows}function splitCSV(text){const first=text.
split(/\r?\n/).find(l=>l.trim())||"";const cnt=c=>(first.match(new RegExp(c==="	"?"\\t":"\\"+c,"g"))||[]).length;const d=[";","	",","].sort((a,b)=>cnt(b)-cnt(a))[0];
const out=[];let row=[],cur="",q=false;for(let i=0;i<text.length;i++){const ch=text[i];if(q){if(ch==='"'){if(text[i+1]==='"'){cur+='"';i++}else q=false}else cur+=
ch}else if(ch==='"')q=true;else if(ch===d){row.push(cur);cur=""}else if(ch==="\n"||ch==="\r"){if(ch==="\r"&&text[i+1]==="\n")i++;row.push(cur);cur="";if(row.some(
c=>c.trim()))out.push(row);row=[]}else cur+=ch}row.push(cur);if(row.some(c=>c.trim()))out.push(row);return out}function parseCSV(text){const T=splitCSV(text.replace(
/^\ufeff/,""));let hi=-1,map={};for(let i=0;i<Math.min(T.length,20);i++){const m={desc:[]};T[i].forEach((c,j)=>{const h=c.trim().toLowerCase();if(/^data/.test(h)&&
m.date===void 0)m.date=j;else if(h==="tipo")m.kind=j;else if(/saldo/.test(h)){}else if(/d[ée]bito|sa[ií]da/.test(h))m.debit=j;else if(/cr[ée]dito|entrada/.test(
h))m.credit=j;else if(/^(valor|amount|montante)/.test(h))m.amount=j;else if(/descri|hist[óo]rico|lan[çc]amento|estabelecimento|t[íi]tulo|detalhe|memo|nome/.test(
h))m.desc.push(j)});if(m.date!==void 0&&(m.amount!==void 0||m.debit!==void 0||m.credit!==void 0)){hi=i;map=m;break}}if(hi<0){const s=T.find(r=>r.some(c=>pDate(c)));
if(!s)return[];map={date:s.findIndex(c=>pDate(c)),desc:[],amount:-1};s.forEach((c,j)=>{if(j!==map.date&&map.amount<0&&/^[-R$\s().\d]+,\d{2}$|^-?\d+\.\d{2}$/.test(
c.trim()))map.amount=j});const l=s.map((c,j)=>[c.length,j]).filter(([,j])=>j!==map.date&&j!==map.amount).sort((a,b)=>b[0]-a[0])[0];if(map.amount<0||!l)return[];
map.desc=[l[1]]}const rows=[];T.slice(hi+1).forEach(r=>{const date=pDate(r[map.date]);if(!date)return;let a;if(map.amount!==void 0&&map.amount>=0)a=parseBR(r[map.
amount]);else{const cr=map.credit!==void 0?Math.abs(parseBR(r[map.credit]))||0:0,db=map.debit!==void 0?Math.abs(parseBR(r[map.debit]))||0:0;a=cr-db}if(!isFinite(
a)||a===0)return;const direction=r[map.kind]?.trim().toLowerCase();if(direction==="gasto"||direction==="saída")a=-Math.abs(a);if(direction==="entrada")a=Math.abs(
a);const desc=[...new Set(map.desc.map(j=>(r[j]||"").trim()).filter(Boolean))].join(" - ")||"Sem descrição";if(/^saldo\b/i.test(desc))return;rows.push({date,desc:desc.
slice(0,80),a,id:""})});return rows}const MONTHS={jan:1,fev:2,mar:3,abr:4,mai:5,jun:6,jul:7,ago:8,set:9,out:10,nov:11,dez:12};async function pdfLines(buf){const lib=await import("./assets/pdf-6.5.438.mjs");
lib.GlobalWorkerOptions.workerSrc=new URL("./assets/pdf-worker-6.5.438.mjs",document.baseURI).href;const task=lib.getDocument({data:buf,isEvalSupported:false,useWorkerFetch:false,
useWasm:false});try{const pdf=await task.promise,lines=[];for(let p=1;p<=pdf.numPages;p++){const items=(await(await pdf.getPage(p)).getTextContent()).items.filter(
i=>i.str&&i.str.trim());const groups=[];items.forEach(i=>{const y=i.transform[5],g=groups.find(g2=>Math.abs(g2.y-y)<3);if(g)g.it.push(i);else groups.push({y,it:[
i]})});groups.sort((a,b)=>b.y-a.y).forEach(g=>lines.push(g.it.sort((a,b)=>a.transform[4]-b.transform[4]).map(i=>i.str.trim()).join(" ").replace(/\s+/g," ")))}return lines}finally{
await task.destroy()}}function parsePdfLines(lines){const all=lines.join(" "),ym=all.match(/\b(20\d{2})\b/),docYear=ym?+ym[1]:new Date().getFullYear(),nowM=new Date().
getMonth()+1;const MONEY=/-?\s?(?:R\$\s*)?-?\s?(?:\d{1,3}(?:\.\d{3})+|\d+),\d{2}(?:\s?[CD]\b)?/g;const yearFor=(mo,y)=>y?y.length===2?2e3+ +y:+y:mo>nowM+1?docYear-
1:docYear;const rows=[];let cur=null;lines.forEach(line=>{if(/\b\d{1,2}\s+de\s+[a-zç]+\s+de\s+\d{4}\s+a\s+\d{1,2}\s+de\s/i.test(line)||/extrato gerado|valores em r\$|^\s*p[áa]gina\s+\d/i.
test(line))return;let m,date=null,rest=line;if(m=line.match(/^(\d{1,2})[\/.-](\d{2})(?:[\/.-](\d{2,4}))?\s+(.*)$/)){date=chk(yearFor(+m[2],m[3]),m[2],m[1]);rest=
m[4];if(!date){cur=null;return}}else if(m=line.match(/^(\d{1,2})\s+(?:de\s+)?(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)[a-zç]*\.?(?:\s+(?:de\s+)?(\d{4}))?/i)){
cur=chk(yearFor(MONTHS[m[2].toLowerCase()],m[3]),MONTHS[m[2].toLowerCase()],m[1]);rest=line.slice(m[0].length);if(!cur||!rest.match(MONEY))return}if(!date)date=
cur;else cur=date;if(!date)return;const toks=rest.match(MONEY);if(!toks)return;const tok=toks[0],num=parseBR(tok.replace(/\s?[CD]$/,""));if(!isFinite(num)||num===
0)return;let desc=rest.replace(MONEY," ").replace(/\s+/g," ").replace(/^[-–·\s]+|[-–·\s]+$/g,"").slice(0,80);if(!desc||/saldo|total d|limite|vencimento|\brdb\b/i.
test(desc))return;let a;if(!/[CD]$/.test(tok)&&/recebid[ao]|\breceb\./i.test(desc))a=Math.abs(num);else if(!/[CD]$/.test(tok)&&/enviad[ao]|compra no (d[ée]bito|cr[ée]dito)|pagamento de boleto|saque/i.
test(desc))a=-Math.abs(num);else if(/-/.test(tok.replace(/^R\$\s*/,""))||/\sD$|\dD$/.test(tok))a=-Math.abs(num);else if(/\sC$|\dC$/.test(tok))a=Math.abs(num);else if(/recebid|receb\.|dep[óo]sito|cr[ée]dito|sal[áa]rio|estorno|rendimento|reembolso|devolu/i.
test(desc))a=Math.abs(num);else a=-Math.abs(num);rows.push({date,desc,a,id:"",guess:!/-/.test(tok)&&!/[CD]$/.test(tok)})});return rows}const typeOf=r=>r.a>=0!==
S.flip!==!!r.o?"income":"expense";const normDesc=v=>String(v||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim().
replace(/\s+/g," ");const dayNumber=v=>{const m=String(v||"").slice(0,10).match(/^(\d{4})-(\d{2})-(\d{2})$/);return m?Math.floor(Date.UTC(+m[1],+m[2]-1,+m[3])/864e5):
NaN};const sameCents=(a,b)=>Math.round((Number(a)||0)*100)===Math.round((Number(b)||0)*100);const compatibleAccount=account=>!account||!S.acc||String(account)===
String(S.acc);const descriptionSimilarity=(a,b)=>{const x=normDesc(a),y=normDesc(b);if(!x||!y||x==="sem descricao"||y==="sem descricao")return 0;if(x===y)return 1;
const ignore=new Set(["pix","compra","pagamento","transferencia","ted","doc","debito","credito","cartao","saque","tarifa","lancamento"]);const words=s=>new Set(
s.split(" ").filter(w=>w.length>1&&!/^\d+$/.test(w)&&!ignore.has(w)));const X=words(x),Y=words(y);if(!X.size||!Y.size)return 0;let common=0;X.forEach(w=>{if(Y.has(
w))common++});return 2*common/(X.size+Y.size)};const sameMovement=(a,b)=>{const ta=a.type||typeOf(a),tb=b.type||typeOf(b);const aa=a.a!==void 0?Math.abs(Number(
a.a)||0):Math.abs(Number(a.amount)||0);const ab=b.a!==void 0?Math.abs(Number(b.a)||0):Math.abs(Number(b.amount)||0);const da=normDesc(a.desc),db=normDesc(b.desc);
return String(a.date||"").slice(0,10)===String(b.date||"").slice(0,10)&&ta===tb&&sameCents(aa,ab)&&!!da&&da!=="sem descricao"&&da===db};const similarMovement=(a,b,account)=>{
if(!compatibleAccount(account))return false;const ta=a.type||typeOf(a),tb=b.type||typeOf(b);const aa=a.a!==void 0?Math.abs(Number(a.a)||0):Math.abs(Number(a.amount)||
0);const ab=b.a!==void 0?Math.abs(Number(b.a)||0):Math.abs(Number(b.amount)||0);const da=dayNumber(a.date),db=dayNumber(b.date),delta=Math.abs(da-db);if(ta!==tb||
!sameCents(aa,ab)||!isFinite(delta)||delta>3)return false;const na=normDesc(a.desc),nb=normDesc(b.desc);if(!na||!nb||na==="sem descricao"||nb==="sem descricao")
return delta===0;return descriptionSimilarity(na,nb)>=.55};function classify(){const buckets=new Map,ids=new Set;function key(t){return(t.type||typeOf(t))+"|"+Math.
round(Math.abs(t.a??t.amount)*100)+"|"}function add(t,id){if(id)ids.add(String(id));const k=key(t)+dayNumber(t.date);if(!buckets.has(k))buckets.set(k,[]);buckets.
get(k).push(t)}for(const t of appState.transactions)if(compatibleAccount(t.account))add(t,t.bankId);for(const row of S.rows){const prefix=key(row),day=dayNumber(
row.date);const duplicate=row.id&&ids.has(String(row.id))||buckets.get(prefix+day)?.some(t=>sameMovement(t,row));let similar=false;for(let delta=-3;!duplicate&&
!similar&&delta<=3;delta++){similar=buckets.get(prefix+(day+delta))?.some(t=>similarMovement(t,row,S.acc))}row.kind=duplicate?"dup":similar?"sim":"new";row.sel=
row.kind==="new";add(row,row.id)}}const kind=r=>r.kind;function close(){document.getElementById("stmtModal")?.remove();S={rows:[],file:"",acc:"",flip:false}}window.
openStatement=function(){const inp=document.createElement("input");inp.type="file";inp.accept=".pdf,.csv,.ofx,.qfx,.txt,application/pdf,text/csv";inp.onchange=async()=>{
const f=inp.files[0];if(!f)return;let buf;try{buf=await f.arrayBuffer()}catch{return showToast("Não foi possível abrir o arquivo.","error")}let rows=[];if(/\.pdf$/i.
test(f.name)||f.type==="application/pdf"){showToast("Lendo o PDF...");try{rows=parsePdfLines(await pdfLines(buf))}catch(e){return showToast("Não consegui ler o \
PDF (PDF com senha precisa ser desbloqueado antes).","error")}if(!rows.length)return showToast("Não encontrei lançamentos. O PDF pode ser escaneado (imagem), se\
m texto.","error");S={rows,flip:false,acc:appState.prefs&&appState.prefs.acc||"",file:f.name};classify();return build()}let text=new TextDecoder("utf-8").decode(
buf);if(text.includes("�"))text=new TextDecoder("windows-1252").decode(buf);try{rows=/<OFX|<STMTTRN/i.test(text)?parseOFX(text):parseCSV(text)}catch(e){console.
error(e)}if(!rows.length)return showToast("Não encontrei lançamentos. Use um extrato em PDF, CSV ou OFX.","error");S={rows,flip:false,acc:appState.prefs&&appState.
prefs.acc||"",file:f.name};classify();build()};inp.click()};function build(){const modal=document.createElement("dialog");modal.id="stmtModal";modal.className="\
nx-detail";modal.setAttribute("aria-labelledby","stmtTitle");modal.innerHTML=`<header><div><h2 id="stmtTitle">Revisar extrato</h2><small></small></div><button a\
ria-label="Fechar">×</button></header>
 <div class="statement-options"><label>Conta<select id="stAcc">${accOpts(S.acc)}</select></label>
 <label><input type="checkbox" id="stFlip"> Inverter sinais</label></div>
 <div class="grid grid-cols-3 gap-2" id="stSum" aria-live="polite"></div>
 <div class="statement-list"><table><thead><tr><th><input id="stAll" aria-label="Marcar todos os registros exibidos" type="checkbox"></th><th>Data</th><th>Descr\
ição</th><th>Categoria</th><th>Valor</th></tr></thead><tbody id="stBody"></tbody></table></div>
 <footer><button id="stSave">Importar selecionados</button></footer>`;modal.querySelector("small").textContent=S.file;modal.querySelector("header button").onclick=
close;modal.oncancel=close;modal.querySelector("#stSave").onclick=save;modal.onchange=e=>{const el=e.target,r=S.rows[el.dataset.i];if(el.id==="stAcc"||el.id==="\
stFlip"){S.acc=modal.querySelector("#stAcc").value;S.flip=modal.querySelector("#stFlip").checked;classify();draw()}else if(el.id==="stAll"){for(const item of S.
rows)if(visible(item))item.sel=el.checked;draw()}else if(r&&el.tagName==="SELECT")r.cat=el.value;else if(r){r.sel=el.checked;el.closest("tr").classList.toggle("\
opacity-50",!r.sel);sum()}};modal.querySelector("#stBody").onclick=e=>{const button=e.target.closest("[data-t]");if(!button)return;const row=S.rows[button.dataset.
t];const previous=S.rows.map(t=>[t.kind,t.sel]);row.o=!row.o;row.cat=null;classify();S.rows.forEach((t,i)=>{if(t.kind===previous[i][0])t.sel=previous[i][1]});draw()};
document.body.append(modal);draw();modal.showModal()}function visible(r){return!S.view||S.view==="all"||S.view===r.kind}function syncAllSelection(){const all=document.
getElementById("stAll");if(!all)return;const filtered=S.rows.filter(visible);const selected=filtered.filter(r=>r.sel).length;all.checked=filtered.length>0&&selected===
filtered.length;all.indeterminate=selected>0&&selected<filtered.length}function sum(){syncAllSelection();let inc=0,exp=0,n=0;S.rows.forEach(r=>{if(!r.sel)return;
n++;if(typeOf(r)==="income")inc+=Math.abs(r.a);else exp+=Math.abs(r.a)});const box=(l,v,c)=>`<div class="rounded-xl bg-dark-bg border border-dark-border p-2.5">\
<div class="text-gray-400">${l}</div><div class="font-bold ${c}">${v}</div></div>`;document.getElementById("stSum").innerHTML=box("Selecionados",n+" de "+S.rows.
length,"text-white")+box("Entradas",formatCurr(inc),"text-emerald-400")+box("Gastos",formatCurr(exp),"text-rose-400");const cnt={new:0,sim:0,dup:0};S.rows.forEach(
(r,i)=>cnt[kind(r,i)]++);const fb=(k,l,c)=>`<button type="button" data-v="${k}" class="px-2.5 py-1 rounded-lg border ${(S.view||"all")===k?"border-gold-500 text\
-gold-500":"border-dark-border text-gray-400"}">${l}${c==null?"":" · "+c}</button>`;document.getElementById("stSum").insertAdjacentHTML("beforeend",`<div class\
="col-span-3 flex flex-wrap items-center gap-2" id="stConc">${fb("all","Todos",S.rows.length)}${fb("new","Novos",cnt.new)}${fb("sim","Parecidos",cnt.sim)}${fb("\
dup","Já existem",cnt.dup)}<button type="button" data-only="1" class="px-2.5 py-1 rounded-lg bg-dark-border text-gray-300 ml-auto">Marcar só novos</button></di\
v>`);document.getElementById("stConc").onclick=e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.only)S.classify();else S.view=b.dataset.v;draw()};
document.getElementById("stSave").disabled=!n}function draw(){const body=document.getElementById("stBody");body.innerHTML=S.rows.map((r,i)=>{const t=typeOf(r),inc=t===
"income",cats=inc?INC_CATS:EXP_CATS,cat=r.cat&&cats.includes(r.cat)?r.cat:guessCat(r.desc,t);r.cat=cats.includes(cat)?cat:"Outros";const dupe=r.kind==="dup";const kd=kind(
r,i);if((S.view||"all")!=="all"&&S.view!==kd)return"";return`<tr class="${r.sel?"":"opacity-50"}"><td class="p-2"><input type="checkbox" aria-label="Selecionar \
linha ${i+1}" data-i="${i}" ${r.sel?"checked":""}></td><td class="p-2 text-gray-400 whitespace-nowrap">${formatDate(r.date)}</td><td class="p-2 text-white">${esc(
r.desc)}${dupe?' <span class="ml-1 px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 text-[10px]">já existe</span>':kd==="sim"?' <span class="ml-1 px-1.5 py\
-0.5 rounded bg-blue-500/10 text-blue-400 text-[10px]">parecido (±3 dias)</span>':' <span class="ml-1 px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 \
text-[10px]">novo</span>'}</td><td class="p-2"><select aria-label="Categoria da linha ${i+1}" data-i="${i}" class="bg-dark-bg border border-dark-border rounded-\
lg px-1.5 py-1 text-white">${cats.map(c=>`<option ${c===r.cat?"selected":""}>${c}</option>`).join("")}</select></td><td class="p-2 text-right font-semibold whit\
espace-nowrap ${inc?"text-emerald-400":"text-rose-400"}">${inc?"+":"-"} ${formatCurr(Math.abs(r.a))} <button type="button" data-t="${i}" title="Trocar entre ent\
rada e gasto" aria-label="Trocar tipo" class="ml-1 text-gray-500 hover:text-gold-500"><i class="fa-solid fa-right-left"></i></button></td></tr>`}).join("");sum()}
function save(){const picked=S.rows.filter(r=>r.sel);if(!picked.length)return;picked.forEach(r=>{const type=typeOf(r),t={id:uid(),type,desc:r.desc,amount:Math.abs(
r.a),date:r.date,category:r.cat||"Outros"};if(type==="expense")t.method="Extrato";if(S.acc)t.account=S.acc;if(r.id)t.bankId=r.id;appState.transactions.push(t)});
saveData();close();refreshAll();try{renderAccounts()}catch(_){}showToast(`${picked.length} lançamentos importados!`)}})();;(function(){const DEF={name:"",hideVals:false,
lockMin:5,backupDays:7,evolStart:8,fontPct:100,theme:"dark",accent:"blue",compact:false,noAnim:false,lang:"pt",currency:"BRL",dateFmt:"dmy",startTab:"dashboard",
startPeriod:"month"};const BOOL=["hideVals","compact","noAnim"];const NEW=["theme","accent","compact","noAnim"];const NUM=["lockMin","backupDays","evolStart","f\
ontPct"];function getS(){appState.settings=Object.assign({},DEF,appState.settings||{});return appState.settings}window.applySettings=function(initial){const S=getS(),
n=S.name.trim()||"Visitante";document.title="Nexus | Finanças Pessoais";document.querySelectorAll("h1.font-bold").forEach(h=>{h.textContent=n});const ini=n.split(
/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join("").toUpperCase()||"FF";document.querySelectorAll(".bg-gradient-to-tr").forEach(el=>{if(el.id!=="brandLogo"&&
el.id!=="brandLogoM"&&el.children.length===0&&el.textContent.trim().length<=3)el.textContent=ini});const foot=document.querySelector('#sidebar [class*="text-[10\
px]"]');if(foot)foot.textContent=n+" v4.0";document.documentElement.style.fontSize=S.fontPct===100?"":S.fontPct+"%";if(initial&&S.hideVals)document.body.classList.
add("hide-vals")};window.setPref=function(k,v){const S=getS();S[k]=NUM.includes(k)?Number(v):BOOL.includes(k)?v===true||v==="1"||v==="true":String(v).slice(0,40);
saveData();if(k==="hideVals")document.body.classList.toggle("hide-vals",S.hideVals);applySettings(false);if(k==="lockMin"&&window.pinResetIdle)window.pinResetIdle();
if(k==="evolStart"||k==="fontPct")setTimeout(()=>{try{updateDashboard()}catch(_){}},50);if(NEW.includes(k)){window.__applyTheme(S);try{updateDashboard()}catch(_){}
renderSettings()}if(k!=="name")showToast("Configuração atualizada.")};function ensureArrays(){["transactions","piggybanks","piggyLogs","accounts","transfers",
"templates"].forEach(k=>{appState[k]=Array.isArray(appState[k])?appState[k]:[]})}window.restorePrevious=async function(){const raw=volatileUI.getItem(STORAGE_KEY+
"_prev");if(!raw)return showToast("Não há cópia anterior.","error");if(!await ffAsk("Restaurar a cópia anterior? Os dados atuais serão trocados por ela (e gu\
ardados no lugar, para você poder voltar)."))return;try{const prev=JSON.parse(raw),cur=JSON.stringify(appState);appState=prev;ensureArrays();volatileUI.setItem(
STORAGE_KEY+"_prev",cur);saveData();applySettings();fillAccSelects();refreshAll();renderAccounts();renderSettings();showToast("Cópia anterior restaurada!")}catch(e){
showToast("A cópia anterior está ilegível.","error")}};window.wipeAll=async function(){if(!await ffAsk("Apagar TODOS os dados (lançamentos, cofrinhos, contas\
)? Uma cópia fica guardada para restaurar, mas faça um backup JSON antes."))return;if(!await ffAsk("Tem certeza? Esta ação limpa o app inteiro."))return;try{
volatileUI.setItem(STORAGE_KEY+"_prev",JSON.stringify(appState))}catch(_){}const keep=getS();appState={transactions:[],piggybanks:[],piggyLogs:[],accounts:[],transfers:[],
templates:[],settings:keep};saveData();fillAccSelects();refreshAll();renderAccounts();renderSettings();showToast('Todos os dados foram apagados. Use "Restaurar \
cópia anterior" para voltar.',"error")};const TAB_KEY="ff_set_tab";window.ffSetTab=function(t){try{volatileUI.setItem(TAB_KEY,t)}catch(_){}renderSettings()};window.
renderSettingsIfOpen=function(){const t=document.getElementById("tab-settings");if(t&&!t.classList.contains("hidden"))renderSettings()};window.onPinChange=renderSettingsIfOpen;
window.addEventListener("load",function(){document.querySelector("nav").insertAdjacentHTML("beforeend",`<button onclick="switchTab('settings')" id="nav-settings\
" class="nav-btn w-full flex items-center space-x-3 px-4 py-3 rounded-xl font-medium text-sm text-gray-400 hover:text-white hover:bg-dark-hover transition-all d\
uration-200"><i class="fa-solid fa-gear w-5 text-center"></i><span>Configurações</span></button>`);document.querySelector("main").insertAdjacentHTML("beforeen\
d",'<section id="tab-settings" class="tab-content hidden"><div id="nxPreferences"></div></section>');const orig=window.switchTab;window.switchTab=function(id){orig(
id);if(id==="settings"){document.getElementById("pageTitle").textContent="Configurações";document.getElementById("pageSubtitle").textContent="Personalize o ap\
p, a segurança e os dados";const h=document.getElementById("pageHeaderLogo");h.className="w-12 h-12 rounded-2xl border flex items-center justify-center text-xl\
 shadow-lg bg-gold-500/10 text-gold-500 border-gold-500/20";h.innerHTML='<i class="fa-solid fa-gear"></i>';renderSettings()}};getS();applySettings(true);if(window.
pinResetIdle)window.pinResetIdle()})})();;(function(){const D={Dashboard:["Dashboard","Panel"],Entradas:["Income","Ingresos"],Gastos:["Expenses","Gastos"],Cofrinhos:[
"Piggy Banks","Alcancías"],"Histórico Central":["Central History","Historial Central"],"Minhas Contas":["My Accounts","Mis Cuentas"],Configurações:["Setting\
s","Configuración"],"Finanças Pessoais":["Personal Finance","Finanzas Personales"],Ferramentas:["Tools","Herramientas"],"Gerar PDF":["Generate PDF","Generar P\
DF"],Sincronização:["Sync","Sincronización"],"Exportar JSON":["Export JSON","Exportar JSON"],"Exportar CSV":["Export CSV","Exportar CSV"],"Importar JSON":["I\
mport JSON","Importar JSON"],"Importar extrato":["Import statement","Importar extracto"],"PIN de acesso":["Access PIN","PIN de acceso"],"Abrir menu":["Open menu",
"Abrir menú"],"Visão geral do seu patrimônio e fluxo financeiro":["Overview of your net worth and cash flow","Resumen de tu patrimonio y flujo de dinero"],"S\
aldo Líquido":["Net Balance","Saldo Neto"],"Saldo líquido do mês":["Net balance for the month","Saldo neto del mes"],"Saldo em cofrinhos":["Balance in piggy \
banks","Saldo en alcancías"],"Em Cofrinhos":["In Piggy Banks","En Alcancías"],"Clique para gerenciar entradas →":["Click to manage income →","Haz clic par\
a gestionar ingresos →"],"Clique para gerenciar gastos →":["Click to manage expenses →","Haz clic para gestionar gastos →"],"Comparativo de Fluxo de Cai\
xa":["Cash Flow Comparison","Comparativo de Flujo de Caja"],"Entradas vs Gastos por Mês":["Income vs Expenses by Month","Ingresos vs Gastos por Mes"],"Gastos p\
or Categoria":["Expenses by Category","Gastos por Categoría"],"Distribuição no período":["Distribution in the period","Distribución en el período"],"Últim\
as Movimentações":["Latest Transactions","Últimos Movimientos"],"Ver Histórico Completo →":["View Full History →","Ver Historial Completo →"],"Todos o\
s Meses":["All Months","Todos los Meses"],"Nova Entrada":["New Income","Nuevo Ingreso"],"Cadastrar Ganho / Receita":["Register Earnings / Revenue","Registrar Ga\
nancia / Ingreso"],Descrição:["Description","Descripción"],"Descrição (opcional)":["Description (optional)","Descripción (opcional)"],"Ex: Salário, Projet\
o Extra, YouTube...":["E.g.: Salary, Side Project, YouTube...","Ej.: Salario, Proyecto Extra, YouTube..."],"Valor (R$)":["Amount (R$)","Importe (R$)"],Valor:["A\
mount","Importe"],"Data de Recebimento":["Date Received","Fecha de Recepción"],Data:["Date","Fecha"],"Categoria de Origem":["Source Category","Categoría de Ori\
gen"],"Categoria / Origem":["Category / Source","Categoría / Origen"],Categoria:["Category","Categoría"],"Categoria / Detalhes":["Category / Details","Categor\
ía / Detalles"],"Registrar Entrada":["Register Income","Registrar Ingreso"],"Registrar Gasto":["Register Expense","Registrar Gasto"],"Lista de Entradas Cadastr\
adas":["List of Registered Income","Lista de Ingresos Registrados"],"Lista de Gastos Cadastrados":["List of Registered Expenses","Lista de Gastos Registrados"],
"Logo / Origem":["Logo / Source","Logo / Origen"],"Logo / Categoria":["Logo / Category","Logo / Categoría"],Ações:["Actions","Acciones"],"Cadastrar Despesa /\
 Saída":["Register Expense / Outflow","Registrar Gasto / Salida"],"Novo Gasto":["New Expense","Nuevo Gasto"],"Forma Pagamento":["Payment Method","Forma de Pago"],
"Forma de pagamento":["Payment method","Forma de pago"],"Cartão Débito":["Debit Card","Tarjeta de Débito"],Boleto:["Bank Slip","Boleto"],Dinheiro:["Cash","Ef\
ectivo"],"Ex: Supermercado, Uber, Curso...":["E.g.: Groceries, Uber, Course...","Ej.: Supermercado, Uber, Curso..."],Alimentação:["Food","Alimentación"],Transporte:[
"Transport","Transporte"],Lazer:["Leisure","Ocio"],Compras:["Shopping","Compras"],Assinaturas:["Subscriptions","Suscripciones"],Estudos:["Studies","Estudios"],Contas:[
"Bills","Cuentas"],Outros:["Other","Otros"],Saúde:["Health","Salud"],Salário:["Salary","Salario"],"Serviços Extras":["Extra Services","Servicios Extra"],Presentes:[
"Gifts","Regalos"],Reembolsos:["Refunds","Reembolsos"],Janeiro:["January","Enero"],Fevereiro:["February","Febrero"],Março:["March","Marzo"],Abril:["April","Abr\
il"],Maio:["May","Mayo"],Junho:["June","Junio"],Julho:["July","Julio"],Agosto:["August","Agosto"],Setembro:["September","Septiembre"],Outubro:["October","Octubr\
e"],Novembro:["November","Noviembre"],Dezembro:["December","Diciembre"],Mês:["Month","Mes"],"Organização mensal":["Monthly organization","Organización mensua\
l"],"Acompanhe os cofrinhos e o resultado mensal (entradas menos gastos). O saldo líquido zera a cada mês. O mês inicial pode ser mudado em Configurações.":[
"Track your piggy banks and the monthly result (income minus expenses). The net balance resets every month. The starting month can be changed in Settings.","Sig\
ue tus alcancías y el resultado mensual (ingresos menos gastos). El saldo neto se reinicia cada mes. El mes inicial se puede cambiar en Configuración."],"Cons\
ulte as movimentações de cada mês. O histórico fica registrado e o saldo acumulado segue para os meses seguintes.":["Check each month's transactions. The hi\
story is kept and the accumulated balance carries over to the following months.","Consulta los movimientos de cada mes. El historial queda registrado y el saldo\
 acumulado pasa a los meses siguientes."],"Evolução financeira por mês":["Monthly financial evolution","Evolución financiera por mes"],"Ajuste os valores gu\
ardados":["Adjust the saved amounts","Ajusta los valores guardados"],"Cada cofrinho já é uma meta: defina o valor que quer alcançar e acompanhe o progresso.":[
"Every piggy bank is already a goal: set the amount you want to reach and track your progress.","Cada alcancía ya es una meta: define el valor que quieres alcan\
zar y sigue el progreso."],"Cofrinhos e metas":["Piggy banks and goals","Alcancías y metas"],"Cofrinhos e Metas":["Piggy Banks and Goals","Alcancías y Metas"],
"Progresso Metas":["Goals Progress","Progreso de Metas"],"Disponível livre":["Free available","Disponible libre"],"Guardado / Reservado":["Saved / Reserved","A\
horrado / Reservado"],"Entradas líquidas nos cofrinhos":["Net deposits into piggy banks","Ingresos netos en alcancías"],"Novo Cofrinho":["New Piggy Bank","Nue\
va Alcancía"],"Criar Cofrinho":["Create Piggy Bank","Crear Alcancía"],"Nome do Cofrinho":["Piggy Bank Name","Nombre de la Alcancía"],"Ex: Viagem, Reserva de \
Emergência":["E.g.: Trip, Emergency Fund","Ej.: Viaje, Fondo de Emergencia"],"Ícone / Categoria":["Icon / Category","Ícono / Categoría"],"Saldo Inicial (R$)":[
"Initial Balance (R$)","Saldo Inicial (R$)"],"Saldo Atual (R$)":["Current Balance (R$)","Saldo Actual (R$)"],"Meta a alcançar (R$)":["Target amount (R$)","Meta\
 a alcanzar (R$)"],"Ex: 15000":["E.g.: 15000","Ej.: 15000"],"Data limite (opcional)":["Deadline (optional)","Fecha límite (opcional)"],"Movimentar Cofrinho":["\
Move Piggy Bank Funds","Mover Alcancía"],"Tipo de Operação":["Operation Type","Tipo de Operación"],"Guardar (Adicionar do Saldo Líquido)":["Deposit (Add fr\
om Net Balance)","Guardar (Añadir del Saldo Neto)"],"Resgatar (Retirar para o Saldo Líquido)":["Withdraw (Return to Net Balance)","Retirar (Devolver al Saldo \
Neto)"],"Transferir para outro Cofrinho":["Transfer to another Piggy Bank","Transferir a otra Alcancía"],"Cofrinho de Destino":["Destination Piggy Bank","Alcan\
cía de Destino"],"Ex: Aporte mensal":["E.g.: Monthly contribution","Ej.: Aporte mensual"],"Observação / Descrição":["Note / Description","Observación / Des\
cripción"],"Histórico do Cofrinho":["Piggy Bank History","Historial de la Alcancía"],"Histórico de Transações":["Transaction History","Historial de Transa\
cciones"],Movimentação:["Transaction","Movimiento"],Tipo:["Type","Tipo"],"Todos os Tipos":["All Types","Todos los Tipos"],"Apenas Entradas":["Income Only","So\
lo Ingresos"],"Apenas Gastos":["Expenses Only","Solo Gastos"],Categorias:["Categories","Categorías"],Etiquetas:["Tags","Etiquetas"],"Todas as Categorias":["All\
 Categories","Todas las Categorías"],"Buscar por descrição...":["Search by description...","Buscar por descripción..."],"Auditoria completa e busca de todas\
 as movimentações":["Full audit and search of all transactions","Auditoría completa y búsqueda de todos los movimientos"],Cancelar:["Cancel","Cancelar"],Confirmar:[
"Confirm","Confirmar"],Salvar:["Save","Guardar"],Cofrinho:["Piggy Bank","Alcancía"],Entrada:["Income","Ingreso"],Gasto:["Expense","Gasto"],"Entradas de Dinheir\
o":["Money Income","Ingresos de Dinero"],"Gestão completa de recebimentos, salários e ganhos extras":["Complete management of receipts, salaries and extra ear\
nings","Gestión completa de cobros, salarios y ganancias extra"],"Lista de Gastos":["Expense List","Lista de Gastos"],"Controle rigoroso de despesas e saídas o\
peracionais":["Strict control of expenses and operating outflows","Control riguroso de gastos y salidas operativas"],"Organize seus objetivos e acompanhe as mov\
imentações por mês":["Organize your goals and track transactions by month","Organiza tus objetivos y sigue los movimientos por mes"],"Saldo de cada banco e t\
ransferências entre contas":["Balance of each bank and transfers between accounts","Saldo de cada banco y transferencias entre cuentas"],"Personalize o app, a \
segurança e os dados":["Customize the app, security and data","Personaliza la app, la seguridad y los datos"],"Nenhuma entrada neste período.":["No income in \
this period.","Ningún ingreso en este período."],"Nenhum gasto neste período.":["No expenses in this period.","Ningún gasto en este período."],"Nenhum regi\
stro neste período.":["No records in this period.","Ningún registro en este período."],"Nenhum registro encontrado.":["No records found.","No se encontraron \
registros."],"Nenhum cofrinho criado. Guarde dinheiro com segurança.":["No piggy banks yet. Save money safely.","Aún no hay alcancías. Guarda dinero con seguri\
dad."],"Nenhum histórico registrado.":["No history recorded.","Sin historial registrado."],"Nenhuma movimentação neste mês.":["No transactions this month.",
"Ningún movimiento este mes."],"Nenhuma movimentação registrada no período.":["No transactions recorded in the period.","Ningún movimiento registrado en el \
período."],"Ainda não há movimentações registradas neste período.":["There are no transactions recorded in this period yet.","Aún no hay movimientos regis\
trados en este período."],"Sem gastos":["No expenses","Sin gastos"],"Sem descrição":["No description","Sin descripción"],"Sem conta":["No account","Sin cuen\
ta"],"Sem valor-alvo definido":["No target set","Sin meta definida"],"Mês atual • aberto":["Current month • open","Mes actual • abierto"],"Mês fechado • \
somente consulta":["Closed month • view only","Mes cerrado • solo consulta"],"Status do mês":["Month status","Estado del mes"],"Entradas nos cofrinhos":["D\
eposits into piggy banks","Ingresos en alcancías"],"Saídas dos cofrinhos":["Withdrawals from piggy banks","Salidas de alcancías"],"Progresso da meta":["Goal \
progress","Progreso de la meta"],"Aporte Inicial":["Initial Deposit","Aporte Inicial"],"Ajuste de saldo do cofrinho":["Piggy bank balance adjustment","Ajuste de\
 saldo de la alcancía"],"Resgate de Cofrinho":["Piggy Bank Withdrawal","Retiro de Alcancía"],"Editar Cofrinho / Meta":["Edit Piggy Bank / Goal","Editar Alcanc\
ía / Meta"],"Novo Cofrinho / Meta":["New Piggy Bank / Goal","Nueva Alcancía / Meta"],"Backup JSON exportado com sucesso!":["JSON backup exported successfully!",
"¡Copia JSON exportada con éxito!"],"CSV exportado!":["CSV exported!","¡CSV exportado!"],"Cadastre ao menos duas contas.":["Register at least two accounts.",
"Registra al menos dos cuentas."],"Cofrinho excluído.":["Piggy bank deleted.","Alcancía eliminada."],"Cofrinho removido":["Piggy bank removed","Alcancía elimi\
nada"],"Cofrinho salvo com sucesso!":["Piggy bank saved successfully!","¡Alcancía guardada con éxito!"],"Configuração salva!":["Setting saved!","¡Configura\
ción guardada!"],"Conta adicionada!":["Account added!","¡Cuenta añadida!"],"Cópia anterior restaurada!":["Previous copy restored!","¡Copia anterior restaura\
da!"],"A cópia anterior está ilegível.":["The previous copy is unreadable.","La copia anterior es ilegible."],"Dados importados com sucesso!":["Data imported\
 successfully!","¡Datos importados con éxito!"],"Erro ao ler o arquivo JSON.":["Error reading the JSON file.","Error al leer el archivo JSON."],"Escolha duas \
contas diferentes e um valor.":["Choose two different accounts and an amount.","Elige dos cuentas diferentes y un valor."],"Entrada registrada com sucesso!":["I\
ncome registered successfully!","¡Ingreso registrado con éxito!"],"Gasto registrado com sucesso!":["Expense registered successfully!","¡Gasto registrado con é\
xito!"],"Formato de arquivo JSON inválido.":["Invalid JSON file format.","Formato de archivo JSON no válido."],"Informe o nome do banco.":["Enter the bank nam\
e.","Introduce el nombre del banco."],"Informe um valor maior que zero.":["Enter an amount greater than zero.","Introduce un valor mayor que cero."],"Informe va\
lor e descrição.":["Enter amount and description.","Introduce valor y descripción."],"Lançamento salvo!":["Transaction saved!","¡Movimiento guardado!"],"Lo\
go atualizado!":["Logo updated!","¡Logo actualizado!"],"Movimentação concluída!":["Transaction completed!","¡Movimiento completado!"],"Muitas tentativas. A\
guarde 30s.":["Too many attempts. Wait 30s.","Demasiados intentos. Espera 30 s."],"Não consegui ler essa imagem.":["I couldn't read that image.","No pude leer \
esa imagen."],"Não encontrei lançamentos. Use um extrato em PDF, CSV ou OFX.":["No transactions found. Use a PDF, CSV or OFX statement.","No encontré movimien\
tos. Usa un extracto en PDF, CSV u OFX."],"Não foi possível salvar o PIN.":["Could not save the PIN.","No se pudo guardar el PIN."],"Não foi possível salvar! \
Exporte um backup.":["Could not save! Export a backup.","¡No se pudo guardar! Exporta una copia."],"Não há cópia anterior.":["There is no previous copy.","N\
o hay copia anterior."],"O PIN precisa ter de 4 a 8 números.":["The PIN must have 4 to 8 digits.","El PIN debe tener de 4 a 8 números."],"PIN alterado!":["PIN\
 changed!","¡PIN cambiado!"],"PIN atual":["Current PIN","PIN actual"],"PIN atual incorreto.":["Current PIN is incorrect.","El PIN actual es incorrecto."],"PIN \
incorreto.":["Incorrect PIN.","PIN incorrecto."],"PIN removido.":["PIN removed.","PIN eliminado."],"Repita o novo PIN":["Repeat the new PIN","Repite el nuevo PI\
N"],"Remover PIN":["Remove PIN","Eliminar PIN"],"Alterar PIN":["Change PIN","Cambiar PIN"],"Criar PIN":["Create PIN","Crear PIN"],"Bloquear agora":["Lock now","\
Bloquear ahora"],Desbloquear:["Unlock","Desbloquear"],"Finanças bloqueadas":["Finances locked","Finanzas bloqueadas"],"Registro atualizado!":["Record updated!",
"¡Registro actualizado!"],"Registro restaurado!":["Record restored!","¡Registro restaurado!"],"Registro removido.":["Record removed.","Registro eliminado."],Desfazer:[
"Undo","Deshacer"],"Saldo ajustado!":["Balance adjusted!","¡Saldo ajustado!"],"Saldo insuficiente neste cofrinho!":["Insufficient balance in this piggy bank!",
"¡Saldo insuficiente en esta alcancía!"],"Saldo insuficiente para transferir!":["Insufficient balance to transfer!","¡Saldo insuficiente para transferir!"],"\
Selecione um cofrinho de destino.":["Select a destination piggy bank.","Selecciona una alcancía de destino."],"Transferência registrada!":["Transfer registere\
d!","¡Transferencia registrada!"],"Valor inválido":["Invalid amount","Valor no válido"],"Valor inválido.":["Invalid amount.","Valor no válido."],"Lendo o P\
DF...":["Reading PDF...","Leyendo el PDF..."],'Todos os dados foram apagados. Use "Restaurar cópia anterior" para voltar.':['All data was erased. Use "Restore \
previous copy" to go back.','Todos los datos fueron borrados. Usa "Restaurar copia anterior" para volver.'],"Nenhum registro válido encontrado no arquivo.":["N\
o valid records found in the file.","No se encontraron registros válidos en el archivo."],Adicionar:["Add","Añadir"],"Adicionar banco ou carteira":["Add bank \
or wallet","Añadir banco o cartera"],"Adicione seus bancos abaixo para ver o saldo de cada um.":["Add your banks below to see each one's balance.","Añade tus b\
ancos abajo para ver el saldo de cada uno."],"Ajustar saldo":["Adjust balance","Ajustar saldo"],"Atribuir não muda o saldo que você definiu em cada conta.":["\
Assigning doesn't change the balance you set on each account.","Asignar no cambia el saldo que definiste en cada cuenta."],"Atribuir todos":["Assign all","Asign\
ar todos"],"Conta:":["Account:","Cuenta:"],"Excluir conta":["Delete account","Eliminar cuenta"],"Informe o saldo que aparece hoje no app do banco. O app calcula\
 a diferença e corrige.":["Enter the balance shown today in your bank app. The app calculates the difference and corrects it.","Introduce el saldo que aparece \
hoy en la app del banco. La app calcula la diferencia y corrige."],"Total nas contas":["Total in accounts","Total en cuentas"],Transferir:["Transfer","Transferi\
r"],"Transferir entre contas":["Transfer between accounts","Transferir entre cuentas"],"Trocar logo":["Change logo","Cambiar logo"],"Remover logo":["Remove logo",
"Quitar logo"],"Salvar saldo":["Save balance","Guardar saldo"],"Lançamento rápido":["Quick entry","Movimiento rápido"],Lançamentos:["Transactions","Movimien\
tos"],"Salvar como modelo de um toque":["Save as one-tap template","Guardar como plantilla de un toque"],"Remover modelo":["Remove template","Quitar plantilla"],
"Importar selecionados":["Import selected","Importar seleccionados"],"Marcar todos":["Select all","Marcar todos"],"possível duplicado":["possible duplicate","p\
osible duplicado"],Fechar:["Close","Cerrar"],"Ocultar valores":["Hide values","Ocultar valores"],Excluir:["Delete","Eliminar"],Editar:["Edit","Editar"],Perfil:[
"Profile","Perfil"],"Nome exibido":["Display name","Nombre mostrado"],"Aparece no menu e na aba do navegador":["Shown in the menu and browser tab","Se muestra e\
n el menú y en la pestaña del navegador"],Aparência:["Appearance","Apariencia"],"Tamanho do texto":["Text size","Tamaño del texto"],"Pequeno (90%)":["Small \
(90%)","Pequeño (90%)"],"Normal (100%)":["Normal (100%)","Normal (100%)"],"Grande (110%)":["Large (110%)","Grande (110%)"],"Maior (125%)":["Larger (125%)","May\
or (125%)"],"Ocultar valores ao abrir":["Hide values on open","Ocultar valores al abrir"],"Borra os números do Dashboard (o olho ainda alterna)":["Blurs the Da\
shboard numbers (the eye still toggles)","Difumina los números del Panel (el ojo aún alterna)"],Segurança:["Security","Seguridad"],Ativo:["Active","Activo"],
Desativado:["Disabled","Desactivado"],Gerenciar:["Manage","Gestionar"],"Bloquear após inatividade":["Lock after inactivity","Bloquear tras inactividad"],Nunca:[
"Never","Nunca"],"1 minuto":["1 minute","1 minuto"],"5 minutos":["5 minutes","5 minutos"],"15 minutos":["15 minutes","15 minutos"],"30 minutos":["30 minutes","3\
0 minutos"],"Só vale com o PIN ativo":["Only applies with the PIN enabled","Solo vale con el PIN activo"],"Ative o PIN para usar":["Enable the PIN to use","Act\
iva el PIN para usar"],Finanças:["Finance","Finanzas"],"Evolução mensal começa em":["Monthly evolution starts in","La evolución mensual empieza en"],"Tabel\
a de evolução na aba Cofrinhos":["Evolution table in the Piggy Banks tab","Tabla de evolución en la pestaña Alcancías"],Backup:["Backup","Copia de segurida\
d"],"Último backup":["Last backup","Última copia"],"Lembrar de fazer backup":["Remind me to back up","Recordar hacer copia"],"A cada 7 dias":["Every 7 days","\
Cada 7 días"],"A cada 14 dias":["Every 14 days","Cada 14 días"],"A cada 30 dias":["Every 30 days","Cada 30 días"],Dados:["Data","Datos"],"Cofrinhos / Contas":[
"Piggy banks / Accounts","Alcancías / Cuentas"],"Espaço usado no navegador":["Space used in browser","Espacio usado en el navegador"],"O limite costuma ser ce\
rca de 5 MB":["The limit is usually about 5 MB","El límite suele ser de unos 5 MB"],"Restaurar cópia anterior":["Restore previous copy","Restaurar copia anter\
ior"],"Apagar todos os dados":["Delete all data","Borrar todos los datos"],"Seus dados ficam só neste navegador, sem servidor. As configurações entram no backup\
 JSON; o PIN não.":["Your data stays only in this browser, with no server. Settings are included in the JSON backup; the PIN is not.","Tus datos se quedan solo\
 en este navegador, sin servidor. La configuración entra en la copia JSON; el PIN no."],Tema:["Theme","Tema"],"Automático segue o tema do aparelho":["Automati\
c follows your device theme","Automático sigue el tema del dispositivo"],Escuro:["Dark","Oscuro"],Claro:["Light","Claro"],Automático:["Automatic","Automático"],
"Cor de destaque":["Accent color","Color de énfasis"],Dourado:["Gold","Dorado"],Azul:["Blue","Azul"],Verde:["Green","Verde"],Roxo:["Purple","Morado"],Rosa:["Pi\
nk","Rosa"],Laranja:["Orange","Naranja"],Densidade:["Density","Densidad"],Confortável:["Comfortable","Cómoda"],Compacta:["Compact","Compacta"],"Reduzir animaç\
ões":["Reduce animations","Reducir animaciones"],"Idioma e região":["Language and region","Idioma y región"],Idioma:["Language","Idioma"],Moeda:["Currency","\
Moneda"],"Real brasileiro (BRL)":["Brazilian real (BRL)","Real brasileño (BRL)"],"Dólar americano (USD)":["US dollar (USD)","Dólar estadounidense (USD)"],"Eu\
ro (EUR)":["Euro (EUR)","Euro (EUR)"],"Libra esterlina (GBP)":["Pound sterling (GBP)","Libra esterlina (GBP)"],"Muda só o símbolo e o formato; os valores não sã\
o convertidos":["Only changes the symbol and format; amounts are not converted","Solo cambia el símbolo y el formato; los valores no se convierten"],"Formato d\
a data":["Date format","Formato de fecha"],"DD/MM/AAAA":["DD/MM/YYYY","DD/MM/AAAA"],"MM/DD/AAAA":["MM/DD/YYYY","MM/DD/AAAA"],"AAAA-MM-DD":["YYYY-MM-DD","AAAA-MM\
-DD"],"Tela inicial":["Home screen","Pantalla de inicio"],"Aba aberta ao entrar no app":["Tab opened when entering the app","Pestaña que se abre al entrar en la\
 app"]};const RULES=[[/^(\d+) Registros$/,"$1 Records","$1 Registros"],[/^(\d+) lançamentos de setembro e outubro importados!$/,"$1 transactions from September\
 and October imported!","¡$1 movimientos de septiembre y octubre importados!"],[/^(\d+) lançamentos importados!$/,"$1 transactions imported!","¡$1 movimientos\
 importados!"],[/^Acumulado geral: (.*)$/,"Overall total: $1","Acumulado general: $1"],[/^Ficará: (.*)$/,"Will be: $1","Quedará: $1"]];const LOCALES={pt:"pt-B\
R",en:"en-US",es:"es-ES"};const CUR={BRL:"pt-BR",USD:"en-US",EUR:"de-DE",GBP:"en-GB"};const SHORT={pt:["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Ou\
t","Nov","Dez"],en:["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],es:["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","No\
v","Dic"]};const ATTRS=["placeholder","title","aria-label"];let L="pt",C="BRL",sym="R$",busy=false,lastKey="";const cfg=()=>typeof appState!=="undefined"&&appState.
settings||{};const symbolOf=c=>{try{return new Intl.NumberFormat(CUR[c],{style:"currency",currency:c}).formatToParts(0).find(p=>p.type==="currency").value}catch(_){
return"R$"}};function view(str){if(str==null||str==="")return str;let out=String(str);if(L!=="pt"){const k=out.trim();if(k){const hit=D[k];if(hit){const r=hit[L===
"en"?0:1];out=out.replace(k,()=>r)}else{for(const[re,en,es]of RULES){if(re.test(k)){const r=k.replace(re,L==="en"?en:es);out=out.replace(k,()=>r);break}}}}}if(C!==
"BRL"&&out.indexOf("(R$)")!==-1)out=out.split("(R$)").join("("+sym+")");return out}window.__t=view;window.__locale=()=>LOCALES[cfg().lang]||"pt-BR";window.i18nMonthsShort=
()=>SHORT[cfg().lang]||SHORT.pt;const fmtCache={};window.fmtMoney=function(v){const c=CUR[cfg().currency]?cfg().currency:"BRL";const f=fmtCache[c]||(fmtCache[c]=
new Intl.NumberFormat(CUR[c],{style:"currency",currency:c}));return f.format(v||0)};window.fmtDate=function(p){const f=cfg().dateFmt;if(f==="mdy")return`${p[1]}\
/${p[2]}/${p[0]}`;if(f==="ymd")return`${p[0]}-${p[1]}-${p[2]}`;return`${p[2]}/${p[1]}/${p[0]}`};const store=new WeakMap;const SKIP={SCRIPT:1,STYLE:1,TEXTAREA:1,
NOSCRIPT:1};function refreshNode(n){const p=n.parentNode;if(!p||SKIP[p.nodeName])return;const st=store.get(n);const base=st&&n.data===st.out?st.pt:n.data;const out=view(
base);store.set(n,{pt:base,out});if(out!==n.data)n.data=out}function refreshAttr(el,a){if(!el.hasAttribute||!el.hasAttribute(a))return;const m=el.__tr||(el.__tr=
{}),cur=el.getAttribute(a),st=m[a];const base=st&&cur===st.out?st.pt:cur;const out=view(base);m[a]={pt:base,out};if(out!==cur)el.setAttribute(a,out)}function scan(root){
if(root.nodeType===3){refreshNode(root);return}if(root.nodeType!==1)return;const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);const nodes=[];let n;while(n=
w.nextNode())nodes.push(n);nodes.forEach(refreshNode);const els=[root,...root.querySelectorAll("[placeholder],[title],[aria-label]")];els.forEach(el=>ATTRS.forEach(
a=>refreshAttr(el,a)))}const mo=new MutationObserver(muts=>{if(busy)return;busy=true;try{muts.forEach(m=>{if(m.type==="characterData")refreshNode(m.target);else if(m.
type==="attributes")refreshAttr(m.target,m.attributeName);else m.addedNodes.forEach(scan)})}finally{mo.takeRecords();busy=false}});function fixTitle(){const parts=document.
title.split(" | ");if(parts.length>1)document.title=parts.slice(0,-1).join(" | ")+" | "+view("Finanças Pessoais")}window.i18nApply=function(){const S=cfg();L=[
"pt","en","es"].includes(S.lang)?S.lang:"pt";C=CUR[S.currency]?S.currency:"BRL";sym=symbolOf(C);lastKey=L+C;document.documentElement.lang={pt:"pt-BR",en:"en",es:"\
es"}[L];busy=true;try{scan(document.body);fixTitle()}finally{mo.takeRecords();busy=false}if(L!=="pt"||C!=="BRL")mo.observe(document.body,{childList:true,subtree:true,
characterData:true,attributes:true,attributeFilter:ATTRS});else mo.disconnect()};["confirm","alert"].forEach(fn=>{const o=window[fn];window[fn]=function(m){return o.
call(window,view(m))}});const asOrig=window.applySettings;if(asOrig)window.applySettings=function(initial){asOrig(initial);window.__applyTheme(cfg());if(initial!==
true&&(cfg().lang||"pt")+(cfg().currency||"BRL")!==lastKey)window.i18nApply();else fixTitle()};window.addEventListener("load",()=>{window.__applyTheme(cfg());window.
i18nApply();try{updateDashboard()}catch(_){}})})();;(function(){"use strict";const MN=["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","S\
etembro","Outubro","Novembro","Dezembro"];const num=v=>Number(v)||0;const pad2=n=>String(n).padStart(2,"0");const isFlow=t=>t.type==="income"||t.type==="expense";
const sumOf=(l,ty)=>l.reduce((a,t)=>t.type===ty?a+num(t.amount):a,0);const colorOf=(k,ty)=>k==="Demais"?"#919db5":catColor(k,ty);function groupBy(list,ty){const o={};
list.forEach(t=>{if(t.type===ty){const k=t.category||"Outros";o[k]=(o[k]||0)+num(t.amount)}});return Object.entries(o).sort((a,b)=>b[1]-a[1])}function topRows(rows,max){
if(rows.length<=max)return rows;return rows.slice(0,max-1).concat([["Demais",rows.slice(max-1).reduce((s,r)=>s+r[1],0)]])}function periodList(y,m,shiftBack){let yy=y,
mm=m;if(shiftBack){if(m==="all")yy=y-1;else if(m===0){mm=11;yy=y-1}else mm=m-1}const prefix=mm==="all"?String(yy):yy+"-"+pad2(mm+1);return{prefix,y:yy,m:mm,list:appState.
transactions.filter(t=>isFlow(t)&&String(t.date).startsWith(prefix))}}function elapsedDays(y,m){const now=new Date,a=m==="all"?new Date(y,0,1):new Date(y,m,1),b=m===
"all"?new Date(y,11,31):new Date(y,m+1,0);if(now<a)return 1;return Math.max(1,Math.round(((now<b?now:b)-a)/864e5)+1)}window.__pdfLabel=(m,y)=>m==="all"?"Ano de "+
y:MN[m]+" de "+y;window.__pdfHtml=function(op,m,y){const money=formatCurr,per=window.__pdfLabel(m,y);const cur=periodList(y,m,false),prv=periodList(y,m,true),list=cur.
list;const inc=sumOf(list,"income"),exp=sumOf(list,"expense"),res=inc-exp;const pInc=sumOf(prv.list,"income"),pExp=sumOf(prv.list,"expense");const pper=m==="all"?
String(prv.y):MN[prv.m].slice(0,3).toLowerCase()+"/"+prv.y;const rate=inc>0?Math.round(res/inc*100)+"%":"—";const signed=v=>(v<0?"− ":"")+money(Math.abs(v));
const dot=c=>`<span class="dot" style="background:${esc(c)}"></span>`;const tg=t=>(t.tags||[]).length?' <span class="mut sm">'+t.tags.map(g=>"#"+esc(g)).join(" ")+
"</span>":"";const delta=(c,p,badUp)=>{if(!(p>0))return'<span class="mut">sem base de comparação</span>';const d=(c-p)/p*100,up=d>=0;return`<span class="${(badUp?
up:!up)?"neg":"pos"}">${up?"▲":"▼"} ${Math.abs(Math.round(d))}%</span> <span class="mut">vs ${esc(pper)}</span>`};const st=appState.settings||{},ex=st.ext||
{},nome=st.name||"Visitante",sub=ex.sub||"Finanças Pessoais";const logo=ex.logo&&String(ex.logo).startsWith("data:image/")?`<img src="${esc(ex.logo)}" alt="" s\
tyle="width:100%;height:100%;object-fit:cover">`:ex.logo?esc(ex.logo):`<img src="${window.APP_LOGO_URI}" alt="" style="width:100%;height:100%;object-fit:cover">`;
const cats=groupBy(list,"expense"),expRows=topRows(cats,7),incRows=topRows(groupBy(list,"income"),5);const insight=[list.length+" lançamento"+(list.length===1?
"":"s"),exp>0?"gasto médio de "+money(exp/elapsedDays(y,m))+" por dia":"",cats[0]&&exp>0?"maior categoria: "+esc(cats[0][0])+" ("+Math.round(cats[0][1]/exp*100)+
"%)":""].filter(Boolean).join(" · ");const series=[];if(m==="all")for(let k=0;k<12;k++){const L=list.filter(t=>String(t.date).startsWith(y+"-"+pad2(k+1)));series.
push({l:MN[k].slice(0,3),i:sumOf(L,"income"),e:sumOf(L,"expense")})}else for(let k=1,nd=new Date(y,m+1,0).getDate();k<=nd;k++){const d=y+"-"+pad2(m+1)+"-"+pad2(
k),L=list.filter(t=>t.date===d);series.push({l:String(k),i:sumOf(L,"income"),e:sumOf(L,"expense")})}const flow=()=>{const W=700,H=110,mx=Math.max(1,...series.flatMap(
q=>[q.i,q.e])),bw=W/series.length,w=Math.max(2,bw*.32),skip=series.length>20;const grid=[0,.5,1].map(f=>`<line x1="0" x2="${W}" y1="${H-H*f}" y2="${H-H*f}" stro\
ke="${f?"#eff2f7":"#d0d6de"}"/>`).join("");const bars2=series.map((q,k)=>{const x=k*bw+bw*.16,hi=q.i/mx*H,he=q.e/mx*H;return`<rect x="${x}" y="${H-hi}" width="${w}\
" height="${hi}" fill="#34C759" rx="1.5"/><rect x="${x+w+1}" y="${H-he}" width="${w}" height="${he}" fill="#FF3B30" rx="1.5"/><text x="${k*bw+bw/2}" y="${H+12}"\
 font-size="8" fill="#919db5" text-anchor="middle">${skip&&k%2?"":q.l}</text>`}).join("");return`<svg viewBox="0 0 ${W} ${H+16}" width="100%">${grid}${bars2}</s\
vg>`};const bars=(rows2,tot,ty)=>rows2.length?rows2.map(([k,v])=>{const p=tot>0?v/tot*100:0;return`<div class="bar"><div class="bl"><span>${dot(colorOf(k,ty))}${esc(
k)}</span><span><b>${money(v)}</b> <em>${Math.round(p)}%</em></span></div><div class="bt"><i style="width:${p.toFixed(1)}%;background:${esc(colorOf(k,ty))}"></i\
></div></div>`}).join(""):'<p class="mut sm">Sem registros no período.</p>';const secFlow=op.g?`<section><h2>${m==="all"?"Fluxo de caixa por mês":"Movimento p\
or dia"}<span class="legend"><i style="background:#34C759"></i>entradas<i style="background:#FF3B30"></i>gastos</span></h2>${flow()}</section>`:"";const secCats=`\
<section><h2>Categorias</h2><div class="grid2"><div><h3>Despesas</h3>${bars(expRows,exp,"expense")}</div><div><h3>Receitas</h3>${bars(incRows,inc,"income")}</di\
v></div></section>`;const top=list.filter(t=>t.type==="expense").sort((a,b)=>num(b.amount)-num(a.amount)).slice(0,5);const secTop=top.length?`<section><h2>Maior\
es gastos</h2><table class="t">${top.map(t=>`<tr><td>${esc(t.desc)}${tg(t)}</td><td>${dot(catColor(t.category,"expense"))}${esc(t.category||"-")}</td><td class=\
"mut">${formatDate(t.date)}</td><td class="r b">${money(t.amount)}</td></tr>`).join("")}</table></section>`:"";const accs=appState.accounts||[],pigs=appState.piggybanks||
[];const accTot=accs.reduce((s,a)=>s+accBalance(a),0),pigTot=pigs.reduce((s,q)=>s+num(q.amount),0);const accTable=(rowsHtml,total,empty)=>rowsHtml?`<table class\
="t">${rowsHtml}<tr class="tot"><td>Total</td><td class="r b">${money(total)}</td></tr></table>`:`<p class="mut sm">${empty}</p>`;const secAcc=op.a&&(accs.length||
pigs.length)?`<section><h2>Contas e cofrinhos</h2><div class="grid2"><div><h3>Contas</h3>${accTable(accs.map(a=>{const b=accBalance(a);return`<tr><td>${dot(a.color||
"#0A84FF")}${esc(a.name)}</td><td class="r b ${b<0?"neg":""}">${money(b)}</td></tr>`}).join(""),accTot,"Nenhuma conta cadastrada.")}</div><div><h3>Cofrinhos</h3\
>${accTable(pigs.map(q=>{const g=num(q.target);return`<tr><td>${esc(q.name)}${g>0?` <span class="mut sm">${Math.min(100,Math.round(num(q.amount)/g*100))}% da me\
ta</span>`:""}</td><td class="r b">${money(q.amount)}</td></tr>`}).join(""),pigTot,"Nenhum cofrinho criado.")}</div></div><p class="sm mut" style="margin-top:8p\
x">Patrimônio atual (contas + cofrinhos): <b style="color:#000000">${money(accTot+pigTot)}</b></p></section>`:"";const rows=[...list].sort((a,b)=>String(a.date).
localeCompare(String(b.date)));const secList=op.l?`<section class="break"><h2>Movimentações (${rows.length})</h2><table class="t"><thead><tr><th>Data</th><th>\
Descrição</th><th>Categoria</th><th class="r">Valor</th></tr></thead><tbody>${rows.length?rows.map(t=>{const i1=t.type==="income";return`<tr><td class="mut" s\
tyle="white-space:nowrap">${formatDate(t.date)}</td><td>${esc(t.desc)}${tg(t)}</td><td>${dot(catColor(t.category,t.type))}${esc(t.category||"-")}</td><td class=\
"r b ${i1?"pos":"neg"}">${i1?"+":"−"} ${money(t.amount)}</td></tr>`}).join("")+`<tr class="tot"><td colspan="3">Resultado do período</td><td class="r b ${res>=
0?"pos":"neg"}">${signed(res)}</td></tr>`:'<tr><td colspan="4" class="mut">Sem movimentações.</td></tr>'}</tbody></table></section>`:"";const kpi=(l,v,cls,d)=>`\
<div class="kpi"><small>${l}</small><div class="v ${cls}">${v}</div><div class="d">${d||"&nbsp;"}</div></div>`;return`<!DOCTYPE html><html lang="pt-BR"><head><m\
eta charset="utf-8"><title>Relatório ${esc(per)}</title><style>
@page{size:A4;margin:14mm 14mm 16mm}
@page{@bottom-right{content:"Página " counter(page) " de " counter(pages);font-size:0.6875rem;color:#919db5}}
*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font:11.5px/1.45 Helvetica,Arial,sans-serif;color:#000000;margin:0}
.mut{color:#828ea6}.sm{font-size:0.6875rem}.pos{color:#047857}.neg{color:#be123c}.b{font-weight:700}.r{text-align:right;white-space:nowrap}
.head{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;padding-bottom:14px;border-bottom:2px solid #000000}
.brand{display:flex;gap:12px;align-items:center}
.logo{width:40px;height:40px;border-radius:10px;background:#000000;color:#f5d58a;display:flex;align-items:center;justify-content:center;font-weight:800;font-siz\
e:15px;overflow:hidden;flex-shrink:0}
h1{font-size:21px;margin:0;letter-spacing:-.02em;line-height:1.15}
.who{text-align:right;font-size:0.6875rem;color:#828ea6;line-height:1.5}.who b{color:#000000;font-size:0.6875rem}
.cards{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:14px}
.kpi{padding:10px 12px;background:#f9fcff;border:1px solid #edf0f5;border-radius:9px}
.kpi small{display:block;color:#828ea6;text-transform:uppercase;font-size:8px;letter-spacing:.08em;font-weight:700}
.kpi .v{font-size:16px;font-weight:700;margin-top:3px;letter-spacing:-.01em;white-space:nowrap}.kpi .d{font-size:0.6875rem;margin-top:3px}
.ins{margin:10px 2px 0;font-size:10.5px;color:#828ea6}
section{margin-top:20px}
h2{font-size:0.6875rem;margin:0 0 9px;text-transform:uppercase;letter-spacing:.09em;color:#000000;display:flex;align-items:center;gap:8px;page-break-after:avoid\
}
h2:before{content:"";width:3px;height:11px;background:rgb(var(--g5));border-radius:2px}
h3{font-size:0.6875rem;margin:0 0 6px;color:#828ea6;font-weight:700;text-transform:uppercase;letter-spacing:.05em}
.legend{margin-left:auto;font-size:0.6875rem;text-transform:none;letter-spacing:0;font-weight:400;color:#828ea6}.legend i{display:inline-block;width:8px;height:\
8px;border-radius:2px;margin:0 3px 0 10px}
table.t{width:100%;border-collapse:collapse}.t td,.t th{padding:5px 4px;border-bottom:1px solid #f3f6fb;text-align:left;vertical-align:top}
.t th{font-size:8.5px;color:#919db5;text-transform:uppercase;letter-spacing:.06em;border-bottom:1px solid #e4eaf2}.t thead{display:table-header-group}
.t tr.tot td{border-top:1px solid #d0d6de;border-bottom:0;font-weight:700;padding-top:7px}
.dot{display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:6px}
.grid2{display:flex;gap:28px;align-items:flex-start}.grid2>div{flex:1;min-width:0}
.bar{margin-bottom:7px}.bl{display:flex;justify-content:space-between;gap:8px;font-size:10.5px;margin-bottom:3px}.bl em{font-style:normal;color:#919db5;font-siz\
e:9.5px}
.bt{height:5px;background:#f3f6fb;border-radius:3px;overflow:hidden}.bt i{display:block;height:100%;border-radius:3px}
tr,.bar{page-break-inside:avoid}.break{page-break-before:always}
.foot{margin-top:24px;padding-top:8px;border-top:1px solid #e4eaf2;font-size:0.6875rem;color:#919db5;display:flex;justify-content:space-between}
@media screen{html{background:#fff}body{width:794px;margin:0 auto;padding:0 53px}}
</style></head><body>
<div class="head"><div class="brand"><div class="logo">${logo}</div><div><h1>Relatório financeiro</h1><div class="mut">${esc(per)} · ${esc(sub)}</div></div></\
div><div class="who"><b>${esc(nome)}</b><br>Gerado em ${formatDate(localToday())}</div></div>
<div class="cards">${kpi("Entradas",money(inc),"pos",op.c?delta(inc,pInc,false):"")}${kpi("Gastos",money(exp),"neg",op.c?delta(exp,pExp,true):"")}${kpi("Resulta\
do",signed(res),res>=0?"pos":"neg",op.c?'<span class="mut">anterior: '+signed(pInc-pExp)+"</span>":"")}${kpi("Taxa de poupança",rate,"","")}</div>
<div class="ins">${insight}</div>
${secFlow}${secCats}${secTop}${secAcc}${secList}
<div class="foot"><span>${esc(nome)} · ${esc(sub)}</span><span>${esc(per)}</span></div></body></html>`}})();
