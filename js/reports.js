function reportRows(month){
  return transactions.filter(t=>!month||t.date.startsWith(month)).slice().sort((a,b)=>a.date.localeCompare(b.date)||a.id-b.id);
}
function exportExcel(month){
  const rows=reportRows(month).map(t=>({Date:t.date,Type:t.type,Category:t.category,PaymentType:t.paymentMode||"",Description:t.description||"",Amount:Number(t.amount)}));
  if(!rows.length)return toast("No records for this month.");
  if(typeof XLSX==="undefined")return toast("Excel library unavailable. Check internet connection and reload.");
  const wb=XLSX.utils.book_new(),ws=XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb,ws,"Transactions");
  XLSX.writeFile(wb,`Money-Manager-${month||"all"}.xlsx`);
}
function exportText(month){
  const list=reportRows(month);if(!list.length)return toast("No records for this month.");
  let lines=[`MONEY MANAGER REPORT - ${month||"All records"}`, "=".repeat(60)];
  let income=0,expense=0;
  list.forEach(t=>{if(t.type==="income")income+=Number(t.amount);else expense+=Number(t.amount);lines.push(`${t.date} | ${t.type.toUpperCase()} | ${t.category} | ${t.paymentMode||"-"} | ${t.description||"-"} | INR ${Number(t.amount).toFixed(2)}`);});
  lines.push("=".repeat(60),`Total income: INR ${income.toFixed(2)}`,`Total expense: INR ${expense.toFixed(2)}`,`Net balance: INR ${(income-expense).toFixed(2)}`);
  downloadBlob(lines.join("\n"),`Money-Manager-${month||"all"}.txt`,"text/plain;charset=utf-8");
}
function printReport(month){
  const list=reportRows(month);if(!list.length)return toast("No records for this month.");
  const inc=list.filter(t=>t.type==="income").reduce((s,t)=>s+Number(t.amount),0),exp=list.filter(t=>t.type==="expense").reduce((s,t)=>s+Number(t.amount),0);
  let html=`<div class="card print-report"><h2>Money Manager — ${month}</h2><p>Income: ${money(inc)} &nbsp; Expense: ${money(exp)} &nbsp; Net: ${money(inc-exp)}</p><table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr><th style="text-align:left;border-bottom:1px solid #999;padding:8px">Date</th><th style="text-align:left;border-bottom:1px solid #999;padding:8px">Type</th><th style="text-align:left;border-bottom:1px solid #999;padding:8px">Category / Description</th><th style="text-align:left;border-bottom:1px solid #999;padding:8px">Payment</th><th style="text-align:right;border-bottom:1px solid #999;padding:8px">Amount</th></tr></thead><tbody>`;
  list.forEach(t=>{html+=`<tr><td style="border-bottom:1px solid #ddd;padding:8px">${safe(t.date)}</td><td style="border-bottom:1px solid #ddd;padding:8px">${safe(t.type)}</td><td style="border-bottom:1px solid #ddd;padding:8px">${safe(t.category)} ${safe(t.description||"")}</td><td style="border-bottom:1px solid #ddd;padding:8px">${safe(t.paymentMode||"")}</td><td style="border-bottom:1px solid #ddd;padding:8px;text-align:right">${money(t.amount)}</td></tr>`;});
  html+="</tbody></table></div>";
  $(".print-report").remove();$("#reportsPage").append(html);window.print();setTimeout(()=>$(".print-report").remove(),1000);
}