// Phương án A (chốt 31/12/2026): DV nào cũng tính đủ giờ cài đặt, DV sau nối ngay, chỉ dọn 10p sau DV cuối;
// cvg/Body về giờ thật 30/60/60/90; chuyển đổi cấu hình cũ 1 lần, giữ số cơ sở đã tự sửa.
const L=require('./lib.js');const res=[];const chk=(n,c,i)=>res.push([c?'PASS':'FAIL',n,i||'']);
const C=JSON.parse(JSON.stringify(L.CFG));C.services.find(s=>s.id==='csd').dur=75; // cơ sở tự sửa CSD 75
(async()=>{const {b,p,errs}=await L.open({config:C});
 const st=async()=>L.state(p);
 let s=await st();const d=id=>s.config.services.find(x=>x.id===id).dur;
 chk('Chuyển đổi: cvg 30, cvg60 60, body60 60, body90 90',d('cvg')===30&&d('cvg60')===60&&d('body60')===60&&d('body90')===90,JSON.stringify(s.config.services.map(x=>x.id+':'+x.dur)));
 chk('Giữ số cơ sở tự sửa: CSD 75, Gội 45',d('csd')===75&&d('goi')===45);
 chk('Đánh dấu đã chuyển đổi',s.config.svcRealV1===true);
 const combo=async(cus,t,k1,svc1,extra)=>{
   if(await p.isVisible('#cancelEdit'))await p.click('#cancelEdit');
   while(await p.$('#extraParts .xp-del'))await p.click('#extraParts .xp-del');
   await p.fill('#f-cus',cus);await p.selectOption('#f-svc',svc1);await p.selectOption('#f-time',String(t));await p.selectOption('#f-staff',k1);
   for(const x of extra){await p.click('#addPart');const r=(await p.$$('#extraParts .xp')).pop();
     await (await r.$('.xp-svc')).selectOption(x);await (await r.$('.xp-staff')).selectOption('same');}
   await p.waitForTimeout(40);await p.click('#saveBtn');await p.waitForTimeout(80);
   return (await st()).bookings.filter(x=>x.customer===cus).sort((a,b)=>a.start-b.start);
 };
 const fmt=bs=>bs.map(x=>`${x.serviceId} ${L.hm(x.start)}–${L.hm(x.start+x.dur)} dọn${x.buf}`).join(' | ');
 let bs=await combo('A1',840,'k1','goi',['body60']);
 chk('Gội + Body 60 lúc 14:00: gội 14:00–14:45, body 14:45–15:45, rảnh 15:55',bs.length===2&&bs[0].start===840&&bs[0].dur===45&&bs[0].buf===0&&bs[1].start===885&&bs[1].dur===60&&bs[1].buf===10,fmt(bs));
 bs=await combo('A2',870,'k2','body60',['goi']);
 chk('Body 60 + Gội lúc 14:30: body xong 15:30, gội 15:30–16:15, rảnh 16:25',bs.length===2&&bs[0].start+bs[0].dur===930&&bs[0].buf===0&&bs[1].start===930&&bs[1].start+bs[1].dur===975&&bs[1].buf===10,fmt(bs));
 bs=await combo('A3',960,'k4','csd',['goi']);
 chk('CSD (75) + Gội lúc 16:00: CSD 16:00–17:15, gội 17:15–18:00, rảnh 18:10',bs.length===2&&bs[0].dur===75&&bs[1].start===1035&&bs[1].start+bs[1].dur===1080&&bs[1].buf===10,fmt(bs));
 await p.fill('#f-cus','A4');await p.selectOption('#f-svc','body60');await p.selectOption('#f-time','840');await p.selectOption('#f-staff','k7');await p.waitForTimeout(40);await p.click('#saveBtn');await p.waitForTimeout(80);
 bs=(await st()).bookings.filter(x=>x.customer==='A4');
 chk('Chỉ Body 60 lúc 14:00: xong 15:00, dọn 10p',bs.length===1&&bs[0].dur===60&&bs[0].buf===10,fmt(bs));
 // tải lại trang: đã chuyển đổi rồi thì không đổi lại số cơ sở tự đặt sau đó
 await p.waitForTimeout(3500); // chờ app dọn lịch cũ (ghi lại bộ nhớ) xong rồi mới sửa tay
 await p.evaluate(()=>{const v=JSON.parse(localStorage.getItem('yunspa-booking-v1'));v.config.services.find(s=>s.id==='body60').dur=70;localStorage.setItem('yunspa-booking-v1',JSON.stringify(v))});
 await p.reload();await p.waitForTimeout(300);
 s=await st();
 chk('Sau khi đã chuyển đổi, cơ sở đặt lại Body 60 = 70 thì giữ 70',d('body60')===70);
 chk('Dữ liệu không trùng/sai kỹ năng',L.audit(s).length===0,L.audit(s).join(';'));
 chk('Không lỗi JS',errs.length===0,errs.join(';'));
 await b.close();for(const x of res)console.log(x.join(' | '));})();
