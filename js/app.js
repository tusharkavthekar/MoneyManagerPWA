const $id = id => document.getElementById(id);
const todayISO = () => new Date().toISOString().slice(0,10);
const monthISO = () => todayISO().slice(0,7);
const money = n => "₹" + Number(n || 0).toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});
const safe = s => String(s ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let transactions = [];
let paymentModes = ["Cash","HDFC CC","ICICI CC"];
let toastTimer;
function toast(message){const t=$("#toast");t.text(message).addClass("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.removeClass("show"),2300);}
function showPage(name){
  $(".page").removeClass("active");$("#"+name+"Page").addClass("active");
  $(".nav-item").removeClass("selected").filter(`[data-page="${name}"]`).addClass("selected");
  if(name==="dashboard") renderDashboard();
  if(name==="transactions") renderTransactions();
  if(name==="reports") renderModes();
  window.scrollTo(0,0);
}
function monthRecords(month){return transactions.filter(t=>t.date.startsWith(month));}
function renderDashboard(){
  const month=$("#dashboardMonth").val()||monthISO(), list=monthRecords(month);
  const inc=list.filter(t=>t.type==="income"), exp=list.filter(t=>t.type==="expense");
  const sum=a=>a.reduce((s,t)=>s+Number(t.amount),0);
  $("#totalIncome").text(money(sum(inc)));$("#totalExpense").text(money(sum(exp)));
  $("#netBalance").text(money(sum(inc)-sum(exp)));
  $("#incomeCount").text(`${inc.length} entries`);$("#expenseCount").text(`${exp.length} entries`);
  $("#paymentMonthLabel").text(month);
  const html=paymentModes.map(mode=>{const a=exp.filter(t=>t.paymentMode===mode);return `<div class="payment-row"><div><b>${safe(mode)}</b><small>${a.length} expense ${a.length===1?"entry":"entries"}</small></div><strong>${money(sum(a))}</strong></div>`;}).join("");
  $("#paymentSummary").html(html||'<p class="muted">No expense records this month.</p>');
  $("#recentTransactions").html(renderTransactionRows(list.slice().sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id).slice(0,5)));
}
function renderTransactionRows(list){
  if(!list.length)return '<p class="muted">No transactions found.</p>';
  return list.map(t=>`<div class="transaction"><div class="tx-main"><div class="tx-title">${safe(t.category)} <span class="muted">· ${safe(t.type)}</span></div><div class="tx-meta">${safe(t.date)} · ${safe(t.paymentMode||"")} ${t.description?"· "+safe(t.description):""}</div></div><div class="tx-amount ${t.type}">${t.type==="income"?"+":"−"}${money(t.amount)}<button class="tx-delete" data-delete="${t.id}" title="Delete transaction">✕</button></div></div>`).join("");
}
function renderTransactions(){
  const month=$("#filterMonth").val(),type=$("#filterType").val(),mode=$("#filterMode").val(),q=$("#filterSearch").val().trim().toLowerCase();
  let list=transactions.filter(t=>(!month||t.date.startsWith(month))&&(type==="all"||t.type===type)&&(mode==="all"||t.paymentMode===mode)&&(!q||[t.category,t.description,t.paymentMode].join(" ").toLowerCase().includes(q)));
  list.sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id);
  $("#allTransactions").html(renderTransactionRows(list));
  $("#filteredCount").text(`${list.length} transaction${list.length===1?"":"s"}`);
  $("#filteredTotal").text(money(list.reduce((s,t)=>s+(t.type==="income"?1:-1)*Number(t.amount),0)));
}
function refreshModeSelects(){
  const opts=paymentModes.map(m=>`<option>${safe(m)}</option>`).join("");
  $("#expenseMode").html(opts);$("#filterMode").html('<option value="all">All payment types</option>'+opts);
}
async function refresh(){transactions=await MoneyDB.all();renderDashboard();renderTransactions();}
function hashPin(pin){ // Lightweight local obfuscation/hash; not cryptographic authentication.
  let h=2166136261;for(let i=0;i<pin.length;i++){h^=pin.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0).toString(16);
}
async function setupPin(){
  const saved=await MoneyDB.getSetting("pinHash");
  $("#pinScreen").removeClass("hidden");$("#app,#bottomNav").addClass("hidden");
  $("#pinTitle").text(saved?"Enter your PIN":"Set your PIN");
  $("#pinHelp").text(saved?"Enter your 4-digit PIN to unlock Money Manager.":"Create a 4-digit PIN to protect this app on this device.");
  $("#pinSubmit").text(saved?"Unlock":"Continue");$("#pinReset").toggleClass("hidden",!saved);
  $("#pinInput").val("").trigger("focus");
  $("#pinSubmit").off("click").on("click",async()=>{
    const pin=$("#pinInput").val();
    if(!/^\d{4}$/.test(pin)){ $("#pinError").text("Please enter exactly 4 digits.");return; }
    if(saved){if(hashPin(pin)!==saved){$("#pinError").text("Incorrect PIN. Try again.");return;}}
    else {const confirmPin=prompt("Re-enter your 4-digit PIN to confirm:");if(confirmPin!==pin){$("#pinError").text("PIN confirmation did not match.");return;}await MoneyDB.setSetting("pinHash",hashPin(pin));}
    $("#pinScreen").addClass("hidden");$("#app,#bottomNav").removeClass("hidden");await loadApp();
  });
  $("#pinReset").off("click").on("click",async()=>{if(confirm("Reset PIN and permanently clear ALL local app data? This cannot be undone.")){await MoneyDB.clearAll();location.reload();}});
  $("#pinInput").off("keydown").on("keydown",e=>{if(e.key==="Enter")$("#pinSubmit").click();});
}
async function loadApp(){
  const modes=await MoneyDB.getSetting("paymentModes");if(Array.isArray(modes)&&modes.length)paymentModes=modes;
  refreshModeSelects();$("#dashboardMonth,#filterMonth,#reportMonth").val(monthISO());
  $("#incomeDate,#expenseDate").val(todayISO());
  await refresh();showPage("dashboard");
}
$(async function(){
  try{await MoneyDB.open();await setupPin();}catch(e){alert("Could not open local database: "+e.message);}
  $(".nav-item").on("click",function(){showPage($(this).data("page"));});
  $("[data-go]").on("click",function(){showPage($(this).data("go"));});
  $("#dashboardMonth").on("change",renderDashboard);
  $("#incomeForm").on("submit",async function(e){e.preventDefault();const amount=Number($("#incomeAmount").val());if(!(amount>0))return toast("Enter a valid amount.");await MoneyDB.add({date:$("#incomeDate").val(),type:"income",category:$("#incomeCategory").val().trim(),paymentMode:$("#incomeMode").val(),description:$("#incomeDescription").val().trim(),amount,createdAt:Date.now()});this.reset();$("#incomeDate").val(todayISO());await refresh();toast("Income saved.");showPage("dashboard");});
  $("#expenseForm").on("submit",async function(e){e.preventDefault();const amount=Number($("#expenseAmount").val());if(!(amount>0))return toast("Enter a valid amount.");await MoneyDB.add({date:$("#expenseDate").val(),type:"expense",category:$("#expenseCategory").val().trim(),paymentMode:$("#expenseMode").val(),description:$("#expenseDescription").val().trim(),amount,createdAt:Date.now()});this.reset();$("#expenseDate").val(todayISO());await refresh();toast("Expense saved.");showPage("dashboard");});
  $("#filterMonth,#filterType,#filterMode").on("change",renderTransactions);$("#filterSearch").on("input",renderTransactions);
  $("#clearFilters").on("click",()=>{$("#filterMonth").val(monthISO());$("#filterType,#filterMode").val("all");$("#filterSearch").val("");renderTransactions();});
  $(document).on("click","[data-delete]",async function(){if(confirm("Delete this transaction?")){await MoneyDB.remove($(this).data("delete"));await refresh();toast("Transaction deleted.");}});
  $("#addModeBtn").on("click",async()=>{const m=$("#newMode").val().trim();if(!m)return;if(paymentModes.some(x=>x.toLowerCase()===m.toLowerCase()))return toast("Payment type already exists.");paymentModes.push(m);await MoneyDB.setSetting("paymentModes",paymentModes);$("#newMode").val("");refreshModeSelects();renderModes();renderDashboard();toast("Payment type added.");});
  $("#clearDataBtn").on("click",async()=>{if(confirm("Delete ALL income and expense records? Your PIN and payment types will remain.")){await MoneyDB.clearTransactions();await refresh();toast("All transactions cleared.");}});
  $("#lockBtn").on("click",()=>{if(confirm("Lock Money Manager?"))location.reload();});
  $("#jsonExportBtn").on("click",exportJSON);
  $("#jsonImportInput").on("change",importJSON);
  $("#excelBtn").on("click",()=>exportExcel($("#reportMonth").val()));
  $("#textBtn").on("click",()=>exportText($("#reportMonth").val()));
  $("#printBtn").on("click",()=>printReport($("#reportMonth").val()));
  if("serviceWorker" in navigator && location.protocol!=="file:"){navigator.serviceWorker.register("service-worker.js").catch(err=>console.warn("Service worker registration failed",err));}
});
function renderModes(){
  $("#modeList").html(paymentModes.map((m,i)=>`<div class="mode-entry"><span>${safe(m)}</span><button data-mode-delete="${i}" aria-label="Remove ${safe(m)}">Remove</button></div>`).join(""));
  $("#modeList [data-mode-delete]").off("click").on("click",async function(){const i=Number($(this).data("mode-delete"));if(paymentModes.length===1)return toast("Keep at least one payment type.");if(confirm("Remove this payment type from the choices? Existing transactions will be retained.")){paymentModes.splice(i,1);await MoneyDB.setSetting("paymentModes",paymentModes);refreshModeSelects();renderModes();renderDashboard();}});
}
async function exportJSON(){
  const payload={app:"MoneyManagerPWA",version:1,exportedAt:new Date().toISOString(),transactions:await MoneyDB.all(),paymentModes};
  downloadBlob(JSON.stringify(payload,null,2),"money-manager-backup-"+todayISO()+".json","application/json");
}
async function importJSON(event){
  const file=event.target.files[0];if(!file)return;
  try{const data=JSON.parse(await file.text());if(!Array.isArray(data.transactions))throw new Error("Invalid backup format.");if(!confirm(`Import ${data.transactions.length} transactions? This will replace current transactions.`))return;
    await MoneyDB.clearTransactions();for(const t of data.transactions){const {id,...record}=t;await MoneyDB.add(record);}
    if(Array.isArray(data.paymentModes)&&data.paymentModes.length){paymentModes=data.paymentModes;await MoneyDB.setSetting("paymentModes",paymentModes);}
    refreshModeSelects();await refresh();toast("Backup restored.");
  }catch(e){alert("Could not restore backup: "+e.message);}finally{$(event.target).val("");}
}
function downloadBlob(content,name,type){const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
