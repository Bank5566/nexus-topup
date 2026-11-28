const $=id=>document.getElementById(id);let config={};
const money=n=>new Intl.NumberFormat("lo-LA").format(n)+" LAK";
async function init(){
 try{
  config=await (await fetch("/api/config")).json();
  const products=await (await fetch("/api/products")).json();
  $("product").innerHTML='<option value="">ເລືອກແພັກເກດ</option>'+products.map(p=>`<option value="${p.id}">${p.game} — ${p.title} — ${money(p.price)}</option>`).join("");
 }catch(e){$("product").innerHTML='<option>ບໍ່ສາມາດໂຫຼດສິນຄ້າ</option>'}
}
$("orderForm").addEventListener("submit",async e=>{
 e.preventDefault();const btn=e.submitter;btn.disabled=true;btn.textContent="ກຳລັງສ້າງ...";
 try{
  const r=await fetch("/api/orders",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({productId:$("product").value,playerId:$("playerId").value,serverId:$("serverId").value,contact:$("contact").value,paymentMethod:$("payment").value})});
  const d=await r.json();if(!r.ok)throw Error(d.error);
  const box=$("result");box.classList.remove("hidden");
  box.innerHTML=`<b>ສ້າງອໍເດີສຳເລັດ!</b><br>Order: <strong>${d.code}</strong><br>ຍອດຊຳລະ: <strong>${money(d.amount)}</strong><br>ວິທີຊຳລະ: ${d.paymentMethod}<hr><b>${config.bank}</b><br>ຊື່ບັນຊີ: ${config.accountName}<br>ເລກບັນຊີ: ${config.accountNumber}<br>${config.note}<br><img id="qr" alt="BCEL QR" style="display:none;max-width:220px;width:100%;margin-top:12px;border-radius:10px"><form id="proofForm"><label>ແນບຫຼັກຖານການໂອນ (PNG/JPG/PDF, ບໍ່ເກີນ 5MB)<input type="file" name="proof" accept="image/png,image/jpeg,application/pdf" required></label><button class="secondary">ສົ່ງຫຼັກຖານ</button></form><small id="proofMsg"></small>`;
  const qr=$("qr");fetch("/bcel-qr.png",{method:"HEAD"}).then(x=>{if(x.ok){qr.src="/bcel-qr.png";qr.style.display="block"}}).catch(()=>{});
  $("proofForm").addEventListener("submit",async ev=>{ev.preventDefault();const fd=new FormData(ev.target);const pr=await fetch(`/api/orders/${d.code}/proof`,{method:"POST",body:fd});const pd=await pr.json();$("proofMsg").textContent=pr.ok?"ສົ່ງຫຼັກຖານແລ້ວ! Admin ຈະກວດສອບ.":pd.error;});
 }catch(err){alert(err.message)}finally{btn.disabled=false;btn.textContent="ສ້າງອໍເດີ"}
});
$("trackForm").addEventListener("submit",async e=>{e.preventDefault();const code=$("trackCode").value.trim();const r=await fetch("/api/orders/"+encodeURIComponent(code));const d=await r.json();$("trackResult").textContent=r.ok?`ອໍເດີ ${d.code} • ${d.game} • ${d.package_name} • ${money(d.price)} • ສະຖານະ: ${d.status}`:d.error});
init();