# Mô phỏng đăng ký thật khi cổng mở, trên tab regist.hvnh.edu.vn đã đăng nhập.
# Chạy: PYTHONIOENCODING=utf-8 browser-harness < sim/run-sim.py                       (bản Console, dkhp-auto.js)
#       DKHP_VARIANT=tm PYTHONIOENCODING=utf-8 browser-harness < sim/run-sim.py      (bản Tampermonkey, dkhp-auto.user.js:
#       chạy trong vỏ giả lập GM_getValue/GM_setValue/GM_deleteValue/unsafeWindow; kho GM giữ nguyên qua các lần "tải lại")
# Mọi request bị mock-server.js chặn và trả lời, không có gì gửi lên server trường.
import json, os, time
VARIANT = os.environ.get("DKHP_VARIANT", "console")
TM = VARIANT == "tm"
print("=== BẢN:", "Tampermonkey (dkhp-auto.user.js)" if TM else "Console (dkhp-auto.js)", "===")
D = os.getcwd().replace("\\", "/") + "/"  # chạy từ thư mục gốc của repo
rd = lambda p: open(D + p, encoding="utf-8").read()
tpl = {
    # HTML thật của trang, đã xóa thông tin cá nhân (MSSV, họ tên, lớp đã đăng ký)
    "home": rd("sim/fixtures/home.html"),
    "homeOpen": rd("sim/fixtures/home-open.html"),  # trang chủ lúc cổng mở (2026-11-12), đã xóa thông tin cá nhân
    "closedHP": rd("sim/fixtures/closed-hp.html"),
    "classList": rd("sim/fixtures/class-list.html"),
    "classListOpen": rd("sim/fixtures/class-list-open.html"),  # bảng lớp thật lúc cổng mở, mã lớp đã đổi sang mẫu
    "ketqua": rd("sim/fixtures/ketqua.html"),
}
js("window.__tpl={};1")
for k, v in tpl.items():
    js("window.__tpl[" + json.dumps(k) + "]=" + json.dumps(v) + ";1")
# tab đang ở trang đăng nhập (chưa đăng nhập): thay nội dung bằng trang chủ mẫu, request đằng nào cũng giả lập
js("if(document.querySelector('input[type=password]')) document.body.innerHTML=new DOMParser().parseFromString(__tpl.home,'text/html').body.innerHTML; 1")
js("window.__mockSrc=" + json.dumps(rd("sim/mock-server.js")) + ";1")
# timeout GET rút xuống 3s để kịch bản "request treo" chạy nhanh
src = rd("dkhp-auto.user.js" if TM else "dkhp-auto.js").replace("REQ_TIMEOUT_MS = 30000", "REQ_TIMEOUT_MS = 3000")
js("window.__dkhpSrc='';1")
for i in range(0, len(src), 20000):  # gửi từng phần: một lệnh js() có giới hạn kích thước
    js("window.__dkhpSrc+=" + json.dumps(src[i:i + 20000]) + ";1")
js("window.__csv=" + json.dumps(rd("mau-dang-ky.csv")) + ";1")
if TM:  # kho GM giả: object trên trang, còn nguyên khi "tải lại" (destroy + chạy lại script)
    # GM_openInTab giả: chỉ ghi lại URL, không mở tab thật
    js("""window.__gm={}; window.__opened=[]; window.__runDkhp=()=>(new Function('GM_getValue','GM_setValue','GM_deleteValue','GM_openInTab','unsafeWindow', window.__dkhpSrc))(
      (k,d)=> k in window.__gm ? JSON.parse(window.__gm[k]) : d, (k,v)=>{ window.__gm[k]=JSON.stringify(v); }, (k)=>{ delete window.__gm[k]; }, (u)=>{ window.__opened.push(u); }, window); 1""")
else:
    js("window.__runDkhp=()=>(0,eval)(window.__dkhpSrc); 1")
js("(0,eval)(window.__mockSrc); window.__installMock(window.__tpl); try{localStorage.removeItem('dkhp_targets');localStorage.removeItem('dkhp_lock')}catch(e){}; window.__runDkhp(); 1")
SR = "document.getElementById('dkhp-host').shadowRoot"
g = lambda i: SR + ".getElementById('" + i + "')"
# 1) nhập file CSV mẫu qua đúng ô chọn file
js("(inp=>{const dt=new DataTransfer(); dt.items.add(new File([window.__csv],'mau-dang-ky.csv',{type:'text/csv'})); inp.files=dt.files; inp.dispatchEvent(new Event('change'));})(" + g('csv') + "); 1")
time.sleep(0.5)
# 2) thêm các học phần kịch bản bằng ô nhập; 261XYZ99A01 = mã không tồn tại đứng trước ACT01: không được làm hỏng các học phần sau
js(g('lhp') + ".value='261XYZ99A01 261MKT10A01 261MKT10A02 261DS05A01 261ACT01A03 261ACT01T02 261MKT05A01 261ECO01A02 261LAW09A02 261POL01A01 261ENG03A01'; " + g('add') + ".click(); 1")
# 3) thử chống chạy trùng tab: giả lập tab khác đang giữ khóa -> bấm Đăng ký phải bị từ chối
js("window.__fakeTab=new BroadcastChannel('dkhp'); __fakeTab.onmessage=e=>{ if(e.data==='ping') __fakeTab.postMessage('pong'); }; localStorage.setItem('dkhp_lock', JSON.stringify({id:'other-tab', at: Date.now()})); " + g('go') + ".click(); 1")
time.sleep(1.2)
js("__fakeTab.close(); 1")
lock_msg = js(g('alerts') + ".textContent")
js("localStorage.removeItem('dkhp_lock'); " + g('alerts') + ".querySelector('button').click(); 1")
# 4) nhập tài khoản (mock: sv_test / pw_test) để script tự đăng nhập lại khi mất phiên giữa chừng
js(g('user') + ".value='sv_test'; " + g('pass') + ".value='pw_test'; " + g('login') + ".click(); 1")
time.sleep(1.5)
acc_msg = js(g('accst') + ".textContent") + " | ô Ghi nhớ hiện: " + str(not js(g('rememberRow') + ".hidden")) + (" | kho GM có mật khẩu: " + str(js("'dkhp_cred' in window.__gm")) if TM else "")
js(g('alerts') + ".querySelector('button')?.click(); 1")
# 5) chạy thật, tích "Tự xuất phiếu"; chặn tải file thật: chỉ ghi lại tên + kích thước file
js("window.__dl=[]; HTMLAnchorElement.prototype.__click=HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click=function(){ if(this.download){ window.__realFetch(this.href).then(r=>r.blob()).then(b=>window.__dl.push(this.download+' ('+b.size+' byte, '+b.type+')')); return; } return this.__click(); }; 1")
js("if(!" + g('autoslip') + ".checked) " + g('autoslip') + ".click(); 1")
js(g('go') + ".click(); 1")
t0 = time.time()
while time.time() - t0 < 240:
    time.sleep(3)
    if js(g('go') + ".disabled") is False:
        break
print("Thời gian chạy: %.0fs" % (time.time() - t0))
time.sleep(2)  # chờ xuất phiếu sau khi kết thúc
res = json.loads(js("JSON.stringify({log:" + g('log') + ".textContent, alerts:" + g('alerts') + ".textContent, title: document.title, st: DKHP.TARGETS.map(t=>t.hp+' -> '+(t.status||'')), sim: window.__sim})"))
print("=== CHỐNG CHẠY TRÙNG TAB ===\n" + lock_msg)
print("=== TRẠNG THÁI ===\n" + "\n".join(res["st"]))
print("=== BANNER ===\n" + res["alerts"])
print("=== TIÊU ĐỀ TAB ===", res["title"])
reqs = res["sim"]["reqs"]
reg = [r for r in reqs if r.startswith("/DangKyHocPhan/DangKy ")]
print("=== REQUEST: %d tổng, %d đăng ký ===" % (len(reqs), len(reg)))
for k in ["MKT10A01", "MKT10A02", "DS05", "MKT05", "ECO01", "LAW09", "POL01", "ENG03", "LAW02", "FIN17A03"]:
    print("  DangKy chứa %s: %d" % (k, sum(k in r for r in reg)))
print("=== TÀI KHOẢN ===", acc_msg, "| lần đăng nhập (đúng/sai):", res["sim"]["logins"])
cnt = lambda pre: sum(r.startswith(pre) for r in reqs)
print("=== THEO LOẠI === trang chủ /: %d, DanhSachHocPhan: %d, DanhSachLopHocPhan: %d, KetQua/0: %d, KetQua/1: %d, POST login: %d" % (
    sum(r == "/" for r in reqs), cnt("/DangKyHocPhan/DanhSachHocPhan"), cnt("/DangKyHocPhan/DanhSachLopHocPhan"),
    cnt("/DangKyHocPhan/KetQuaDangKy/0"), cnt("/DangKyHocPhan/KetQuaDangKy/1"), cnt("POST /Login")))
print("=== ĐÃ ĐĂNG KÝ (mock) ===", res["sim"]["registered"])
print("=== CHƯƠNG TRÌNH ĐÃ ĐỌC (GetDanhSachHP) ===", sorted(set(res["sim"]["programReqs"])), "| số lần:", len(res["sim"]["programReqs"]))
print("=== PHIẾU ĐĂNG KÝ (tự xuất) ===", js("JSON.stringify(window.__dl)"))
print("=== VI PHẠM ===", res["sim"]["violations"] or "không có")
open(D + "sim/last-log.txt", "w", encoding="utf-8").write(res["log"])
if TM:  # đợt 502 giữa lượt -> mở thêm 1 tab; tab đó "không tải nổi" (không ai báo takeover) -> tab này vẫn chạy hết lượt
    print("=== BAD GATEWAY -> MỞ TAB MỚI NGAY === tab đã mở:", js("JSON.stringify(window.__opened)"), "| cờ takeover:", js("'dkhp_takeover' in window.__gm"),
          "| tài khoản chuyển:", js("'dkhp_cred_hop' in window.__gm"))
    js("delete window.__gm.dkhp_takeover; delete window.__gm.dkhp_cred_hop; delete window.__gm.dkhp_newtab_at; 1")
# 6) sai mật khẩu: chỉ thử đăng nhập 1 lần (tránh khóa tài khoản), báo lỗi, không giữ tài khoản
js("DKHP.destroy(); window.__sim.loggedIn=false; window.__runDkhp(); 1")
n0 = len(json.loads(js("JSON.stringify(window.__sim.logins)")))
js(g('user') + ".value='sv_test'; " + g('pass') + ".value='sai'; " + g('login') + ".click(); 1")
time.sleep(1.5)
print("=== SAI MẬT KHẨU === lần thử:", json.loads(js("JSON.stringify(window.__sim.logins)"))[n0:], "| banner:", js(g('alerts') + ".textContent")[-90:], "| tài khoản:", js(g('accst') + ".textContent"))
# 7) dán ở trang đăng nhập: bắt buộc nhập tài khoản trước khi chạy
js("DKHP.destroy(); { const d=document.createElement('div'); d.id='fake-login'; d.hidden=true; d.innerHTML='<input name=password type=password><b>Đăng nhập</b>'; document.body.appendChild(d); } window.__runDkhp(); 1")
js(g('go') + ".click(); 1"); time.sleep(0.5)
print("=== TRANG ĐĂNG NHẬP === tài khoản:", js(g('accst') + ".textContent"), "| mục mở:", js(g('acc') + ".open"), "| bấm Đăng ký:", js(g('alerts') + ".textContent")[-110:])
js("document.getElementById('fake-login').remove(); 1")
js("DKHP.destroy(); window.__sim.loggedIn=true; localStorage.setItem('dkhp_lock', JSON.stringify({id:'ban-da-chet', at: Date.now()})); sessionStorage.setItem('dkhp_run', String(Date.now())); window.__runDkhp(); 1")
time.sleep(4)
r8 = json.loads(js("(()=>{const e=new Event('beforeunload',{cancelable:true}); window.dispatchEvent(e); return JSON.stringify({running: " + g('go') + ".disabled, log: " + g('log') + ".textContent.includes('tự chạy tiếp'), hoiKhiRoi: e.defaultPrevented, lockMine: JSON.parse(localStorage.getItem('dkhp_lock')||'{}').id!=='ban-da-chet'})})()"))
js(g('stop') + ".click(); 1"); time.sleep(1.5)
r8["coRunSauKhiDung"] = js("sessionStorage.getItem('dkhp_run')") is not None
print("=== TẢI LẠI GIỮA LƯỢT ===", r8)
if TM:  # 8b) tab mới (mở vì web lỗi) nhận lượt: báo takeover cho tab cũ, nhận tài khoản, đợi khóa rồi tự chạy
    js("DKHP.destroy(); window.__sim.loggedIn=true; window.__heard=[]; window.__oldTab=new BroadcastChannel('dkhp'); __oldTab.onmessage=e=>__heard.push(e.data); "
       "window.__gm.dkhp_takeover=JSON.stringify(Date.now()); window.__gm.dkhp_cred_hop=JSON.stringify({u:'sv_test',p:'pw_test',at:Date.now()}); window.__runDkhp(); 1")
    time.sleep(4)
    r8b = json.loads(js("JSON.stringify({heard: __heard, running: " + g('go') + ".disabled, acc: " + g('accst') + ".textContent, coCo: 'dkhp_takeover' in window.__gm, log: " + g('log') + ".textContent.includes('nhận lượt')})"))
    print("=== TAB MỚI NHẬN LƯỢT ===", r8b)
    # 8c) tab cũ nhận "takeover" lúc đang chạy -> tự dừng, nhả khóa
    # tab này do script mở (takeover) -> bị nhận lượt thì tự đóng; chặn đóng thật, chỉ ghi lại
    js("window.__realClose=window.close; window.__closed=false; window.close=()=>{ window.__closed=true; }; __oldTab.postMessage('takeover'); 1"); time.sleep(8)
    print("=== TAB CŨ BỊ NHẬN LƯỢT ===", json.loads(js("JSON.stringify({running: " + g('go') + ".disabled, log: " + g('log') + ".textContent.includes('chuyển lượt'), khoa: localStorage.getItem('dkhp_lock'), tuDong: window.__closed})")))
    js("window.close=window.__realClose; 1")
    js("__oldTab.close(); " + g('stop') + ".click(); 1"); time.sleep(1)
# 9) tài khoản qua lần tải lại: Tampermonkey + Ghi nhớ -> tự đăng nhập lại sau tải lại; Console -> không giữ mật khẩu, dừng và nhắc
def reload_expired():
    js("DKHP.destroy(); window.__sim.loggedIn=false; localStorage.removeItem('dkhp_lock'); sessionStorage.setItem('dkhp_run', String(Date.now())); window.__runDkhp(); 1")
    n = len(json.loads(js("JSON.stringify(window.__sim.logins)")))
    acc = js(g('accst') + ".textContent")
    time.sleep(5)
    out = {"tài khoản ngay sau tải lại": acc, "đăng nhập lại": json.loads(js("JSON.stringify(window.__sim.logins)"))[n:],
           "đang chạy": js(g('go') + ".disabled"), "banner": js(g('alerts') + ".textContent")[-300:]}
    js(g('stop') + ".click(); 1"); time.sleep(1)
    return out
if TM:
    js("DKHP.destroy(); window.__sim.loggedIn=true; window.__runDkhp(); 1")
    js("if(!" + g('remember') + ".checked) " + g('remember') + ".click(); " + g('user') + ".value='sv_test'; " + g('pass') + ".value='pw_test'; " + g('login') + ".click(); 1")
    time.sleep(1.5)
    print("=== GHI NHỚ (TM) === kho GM có mật khẩu:", js("'dkhp_cred' in window.__gm"))
    print("=== TẢI LẠI KHI HẾT PHIÊN (TM, đã ghi nhớ) ===", reload_expired())
    js("DKHP.destroy(); window.__sim.loggedIn=true; window.__runDkhp(); 1")
    js("if(!" + g('remember') + ".checked) " + g('remember') + ".click(); " + g('user') + ".value='sv_test'; " + g('pass') + ".value='sai'; " + g('login') + ".click(); 1")
    time.sleep(1.5)
    print("=== SAI MẬT KHẨU (TM) === kho GM còn mật khẩu:", js("'dkhp_cred' in window.__gm"))
    js(g('user') + ".value='sv_test'; " + g('pass') + ".value='pw_test'; " + g('login') + ".click(); 1"); time.sleep(1.5)
    js(g('forget') + ".click(); 1")
    print("=== XÓA TÀI KHOẢN (TM) === kho GM còn mật khẩu:", js("'dkhp_cred' in window.__gm"))
else:
    js("DKHP.destroy(); window.__sim.loggedIn=true; window.__runDkhp(); 1")
    js(g('user') + ".value='sv_test'; " + g('pass') + ".value='pw_test'; " + g('login') + ".click(); 1")
    time.sleep(1.5)
    print("=== TẢI LẠI KHI HẾT PHIÊN (Console) ===", reload_expired())
# 10) săn chỗ + đổi lớp cùng học phần (bảng lớp thật). Giữ nguyên cài đặt giao diện của người dùng (dkhp_ui) sau khi xong.
ui0 = js("localStorage.getItem('dkhp_ui')")
js("Object.assign(window.__sim,{loggedIn:true, expireAt:1e9, downLeft:0, err503:0, gateOnce:false, hangOnce:false}); 1")
def hunt_run(codes, swap, sec, limit=60, turbo=False):
    js("DKHP.destroy(); localStorage.removeItem('dkhp_targets'); localStorage.removeItem('dkhp_lock'); sessionStorage.removeItem('dkhp_run'); window.__runDkhp(); 1")
    js("if(" + g('swap') + ".checked!==" + ("true" if swap else "false") + ") " + g('swap') + ".click(); " + g('hunt') + ".value='" + str(sec) + "'; " + g('hunt') + ".dispatchEvent(new Event('change')); 1")
    js("if(" + g('turbo') + ".checked!==" + ("true" if turbo else "false") + ") " + g('turbo') + ".click(); 1")
    js(g('lhp') + ".value='" + codes + "'; " + g('add') + ".click(); " + g('go') + ".click(); 1")
    t0 = time.time()
    while time.time() - t0 < limit:
        time.sleep(1)
        if js(g('go') + ".disabled") is False: break
    st = json.loads(js("JSON.stringify(DKHP.TARGETS.map(t=>t.hp+' -> '+(t.status||'')))"))
    js(g('stop') + ".click(); 1"); time.sleep(1)
    return st
# A) tắt đổi lớp, nhịp 2s: chỉ săn đúng lớp đã chọn (HNT07A02 đầy, A03/A04 còn chỗ nhưng không được đụng)
stA = hunt_run('261HNT07A02', False, 2)
loads = json.loads(js("JSON.stringify(window.__sim.huntLoads)"))
gaps = [round((b - a) / 1000, 1) for a, b in zip(loads, loads[1:])]
print("=== SĂN CHỖ (tắt đổi lớp, mỗi 2s) ===", stA, "| số lần tải bảng lớp:", len(loads), "| khoảng cách (s):", gaps,
      "| ô nhịp sau khi nhập:", js(g('hunt') + ".value"))
# A2) y như A nhưng bật Turbo: khoảng cách giữa 2 lần hỏi lại phải còn khoảng một nửa
stT = hunt_run('261TRB08A02', False, 2, turbo=True)
tl = json.loads(js("JSON.stringify(window.__sim.turboLoads)"))
tgaps = [round((b - a) / 1000, 1) for a, b in zip(tl, tl[1:])]
avg = lambda xs: sum(xs) / len(xs) if xs else 0
ratio = round(avg(tgaps) / avg(gaps), 2) if gaps and tgaps else None
print("=== TURBO (săn chỗ mỗi 2s, Turbo bật) ===", stT, "| khoảng cách (s):", tgaps, "| tỉ lệ so với thường:", ratio,
      "| OK" if ratio and ratio <= 0.65 else "| CHẬM HƠN MONG ĐỢI")
# B) bật đổi lớp, nhịp 3s: SWP05A01 đầy -> đổi sang A03 (A02 cũng đầy); OWN04: đã có A02 -> không đụng; ONE03 chỉ 1 lớp -> săn tới khi có chỗ
js("window.__sim.preRows += '<tr><td>Lý thuyết</td><td class=\"hidden-xs\">261OWN04A02</td><td>x</td></tr>'; window.__sim.oneLoads=0; 1")
stB = hunt_run('261SWP05A01 261OWN04A01 261ONE03A01', True, 3)
print("=== ĐỔI LỚP + SĂN LỚP DUY NHẤT (bật đổi lớp, mỗi 3s) ===", stB, "| lần tải ONE03:", js("window.__sim.oneLoads"))
print("=== ĐÃ ĐĂNG KÝ (mock, toàn bộ) ===", json.loads(js("JSON.stringify(window.__sim.registered)")))
print("=== VI PHẠM (sau săn chỗ) ===", json.loads(js("JSON.stringify(window.__sim.violations)")) or "không có")
js("DKHP.destroy(); " + ("localStorage.setItem('dkhp_ui', " + json.dumps(ui0) + ")" if ui0 else "localStorage.removeItem('dkhp_ui')") + "; window.__runDkhp(); 1")
js("HTMLAnchorElement.prototype.click=HTMLAnchorElement.prototype.__click; window.__uninstallMock(); DKHP.destroy(); sessionStorage.removeItem('dkhp_run'); window.__gm={}; try{localStorage.removeItem('dkhp_targets');localStorage.removeItem('dkhp_lock')}catch(e){}; 1")
