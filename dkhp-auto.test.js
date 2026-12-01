const assert = require('assert');
const h = require('./dkhp-auto.js');
assert.deepStrictEqual(h.parseUnitCall(`GetClassStudyUnit('FIN17', 'Ngân hàng, thương mại', 1);`), { id: 'FIN17', registType: '1' });
assert.deepStrictEqual(h.parseUnitCall(`GetClassStudyUnit(12345,"x",'2')`), { id: '12345', registType: '2' });
assert.strictEqual(h.parseUnitCall('foo()'), null);
assert.strictEqual(h.isFull('0-80', '80'), true);
assert.strictEqual(h.isFull('0-80', '70'), false);
assert.strictEqual(h.isFull('', '70'), false);
assert.deepStrictEqual(h.typeIdsFrom(`<input type="radio" name="registType" value="1"><a onclick="btnRegistType_Click(2)">`).sort(), ['1', '2']);
assert.strictEqual(h.isGate('<script>var _$daewqwskl=["x"];window.open("/","_self");window[x[0]].cookie="C3VK=e1; path=/;"</script>\n'), true);
assert.strictEqual(h.isGate('\r\n<fieldset><script>var x</script>'), false);
// mẫu thật từ server, có biến thể mã hóa \xNN
assert.strictEqual(h.gateCookie('<script>var _$d=["\\x64"];window.open("/", "_self");window[_$d[0]].cookie="C3VK=e1f5a1; path=/; max-age=300;"</script>'), 'C3VK=e1f5a1; path=/; max-age=300;');
assert.strictEqual(h.gateCookie('x.cookie=\\x22C3VK\\x3dab\\x22'), 'C3VK=ab');
assert.strictEqual(h.gateCookie('<script>location.reload()</script>'), null);
assert.strictEqual(h.hpFromLhp('261FIN17A03'), 'FIN17');
assert.strictEqual(h.hpFromLhp('261is63a03'), 'IS63');
assert.strictEqual(h.hpFromLhp('261LAW02A07'), 'LAW02');
assert.strictEqual(h.hpFromLhp('FIN17'), null);
{
  const r = h.parseCsvTargets('﻿Mã lớp;Mã HP\r\n261FIN17A03;\r\n"261fin17a05"\r\n\r\nXYZ12;FIN99\r\nghi chu\r\n261LAW02A07,LAW02\n');
  assert.deepStrictEqual(r.rows, [
    { lhp: '261FIN17A03', hp: '' }, { lhp: '261FIN17A05', hp: '' }, { lhp: 'XYZ12', hp: 'FIN99' }, { lhp: '261LAW02A07', hp: 'LAW02' }]);
  assert.deepStrictEqual(r.skipped, [6]);
}
{ // file mẫu phát hành phải đọc được: BOM + tiêu đề "Mã LHP" + 4 lớp
  const r = h.parseCsvTargets(require('fs').readFileSync(__dirname + '/mau-dang-ky.csv', 'utf8'));
  assert.deepStrictEqual(r.rows.map((x) => x.lhp), ['261FIN17A03', '261FIN17A05', '261LAW02A07', '261IS63A03']);
  assert.deepStrictEqual(r.skipped, []);
}
{ // phản hồi /DangKyHocPhan/DangKy theo đúng nhánh của btnRegist_Click / XuLyTrungLich
  const k = (d) => h.interpretRegister(d).kind;
  assert.strictEqual(k({ State: true, Obj: true, Msg: 'Đăng ký thành công' }), 'ok');
  assert.strictEqual(k({ State: true, Obj: false, Msg: 'Lớp đã đủ' }), 'fail');
  assert.strictEqual(k({ State: true, Msg: '-1' }), 'error');
  assert.deepStrictEqual(h.interpretRegister({ State: false, Obj: 1, Msg: 'Trùng lịch', Obj1: 'X9' }), { kind: 'conflict', msg: 'Trùng lịch', conflictId: 'X9' });
  assert.strictEqual(k({ State: false, Obj: 0, Msg: 'Hết hạn' }), 'fail');
  assert.strictEqual(k(null), 'error');
}
// lỗi thật bắt được khi giả lập: định nghĩa hàm trong trang chủ không phải loại đăng ký
assert.deepStrictEqual(h.typeIdsFrom('function btnRegistType_Click(typeId) { } <a onclick="btnRegistType_Click(3)"> <a onclick="btnRegistType_Click(\'CLC\')">'), ['3', 'CLC']);
{ // cổng thật 2026-11-12: hình thức trong menu (TypeID=KH, sau này Ngoài kế hoạch) + ô chọn chương trình đào tạo (2 ngành)
  const home = require('fs').readFileSync(__dirname + '/sim/fixtures/home-open.html', 'utf8');
  assert.deepStrictEqual(h.typeIdsFrom(home), ['KH']);
  assert.deepStrictEqual(h.typeIdsFrom(home + '<li><a href="/DangKyHocPhan?TypeID=NKH">Ngoài kế hoạch</a></li>'), ['KH', 'NKH']);
  // Ngoài kế hoạch = ô radio cạnh Kế hoạch (cùng name=registType, onclick GetDanhSachHP)
  assert.deepStrictEqual(h.typeIdsFrom(home.replace('<span style="margin-right:10px">Kế hoạch</span>',
    '<span>Kế hoạch</span> <input name="registType" type="radio" id="NKH" value="NKH" onclick="GetDanhSachHP()"> <span>Ngoài kế hoạch</span>')), ['KH', 'NKH']);
  // trang thật 2026-11-30: radio Ngoài kế hoạch value="HB" đứng TRƯỚC Kế hoạch; Kế hoạch vẫn phải đứng đầu (trang tải sẵn KH)
  const hb = '<input name="registType" style="padding:0px!important" type="radio" id="HB" value="HB" onclick="GetDanhSachHP()"> <span>Ngoài kế hoạch</span> ';
  assert.deepStrictEqual(h.typeIdsFrom(home.replace(/<input[^>]*name="registType"/, (m) => hb + m)), ['KH', 'HB']);
  // bắt mọi kiểu mã: có gạch/chấm, nháy đơn, value đứng trước name, không nháy, ô <select>
  assert.deepStrictEqual(h.typeIdsFrom(`<input type='radio' value='NKH-2' name='registType'><input name=registType value=HL.1 type=radio>`), ['NKH-2', 'HL.1']);
  assert.deepStrictEqual(h.typeIdsFrom(`<select name="registType"><option value="KH">KH</option><option value="CT">Cải thiện</option></select>`), ['KH', 'CT']);
  assert.deepStrictEqual(h.typeIdsFrom(`<input name="registTypeX" value="ZZ"><input name="other" value="KH">`), []);
  assert.deepStrictEqual(h.programsFrom(home), ['25XXX00', '25YYY00 - N2']);
  assert.deepStrictEqual(h.programsFrom('<div>không có ô chọn</div>'), []);
  assert.strictEqual(h.parseUnitCall(`javascript:GetClassStudyUnit('Xq7k+ZN/3U=','Tiếng Anh III','KH')`).id, 'Xq7k+ZN/3U=');
}
{ // parseUnitCall không giả định dạng id
  assert.deepStrictEqual(h.parseUnitCall(`GetClassStudyUnit('SU_ACT01','Nguyên lý kế toán')`), { id: 'SU_ACT01', registType: null });
  assert.deepStrictEqual(h.parseUnitCall(`javascript:GetClassStudyUnit("a(b)", "Tên (CLC), x", "2")`), { id: 'a(b)', registType: '2' });
  assert.deepStrictEqual(h.parseUnitCall(`GetClassStudyUnit(9f3c-11,'x',3);ToggleDislayStudyUnit(true)`), { id: '9f3c-11', registType: '3' });
  assert.strictEqual(h.parseUnitCall(`GetClassStudyUnit('x'`), null);
  assert.strictEqual(h.isCompanionType('Thực hành'), true);
  assert.strictEqual(h.isCompanionType('Lý thuyết'), false);
  assert.strictEqual(h.mentionsCompanion('Bạn phải chọn lớp thực hành'), true);
  assert.strictEqual(h.mentionsCompanion('Lớp đã đủ số lượng'), false);
}
{ // phân loại lỗi đăng ký -> quyết định bước tiếp
  const c = h.classifyFail;
  assert.strictEqual(c('Lớp đã đủ số lượng'), 'full');
  assert.strictEqual(c('Lớp 261FIN17A03 đã đầy'), 'full');
  assert.strictEqual(c('Hệ thống đang bận, vui lòng thử lại'), 'transient');
  assert.strictEqual(c('Vượt quá số tín chỉ tối đa cho phép'), 'permanent');
  assert.strictEqual(c('Bạn chưa học học phần tiên quyết'), 'permanent');
  assert.strictEqual(c('Bạn đã đăng ký học phần này'), 'permanent');
  assert.strictEqual(c('Đăng ký thất bại'), 'unknown');
  assert.strictEqual(c(undefined), 'unknown');
  assert.strictEqual(h.portalState('<td colspan="6">Chưa đến thời hạn đăng k&#253; m&#244;n học</td>'), 'closed');
  assert.strictEqual(h.portalState('Đã hết thời hạn đăng ký môn học'), 'ended');
  assert.strictEqual(h.portalState('<a onclick="GetClassStudyUnit(1,\'x\',1)">'), null);
  assert.strictEqual(h.isLoginPage('<input type="password" name="password" id="password" /> onclick="ValidateUser()"'), true);
  // trang chủ đã đăng nhập có link Đổi mật khẩu/Đăng xuất nhưng không có ô password
  assert.strictEqual(h.isLoginPage('<a href="/Login/ChangPassword">Đổi mật khẩu</a><a href="/Login/Logout">Đăng xuất</a>'), false);
  assert.strictEqual(c('Bạn thao tác quá nhanh, vui lòng chờ'), 'transient');
}
{ // trang /Login/index thật (rút gọn): lỗi nằm trong span đỏ của .loginbox-forgot
  const page = (err) => `<form method="post"><input type="text" name="username" id="username" />
    <input type="password" class="form-control" required placeholder="Mật khẩu" name="password" id="password" onkeypress="searchKeyPress(event);" />
    <div class="loginbox-forgot">
                    <span style="color:red">
                    ${err}
                    </span>
                </div><input type="submit" value="Đăng nhập" onclick="ValidateUser()" /></form>`;
  assert.strictEqual(h.isLoginPage(page('')), true);
  assert.strictEqual(h.loginError(page('')), '');
  assert.strictEqual(h.loginError(page('Sai tên đăng nhập <b>hoặc</b> mật khẩu')), 'Sai tên đăng nhập hoặc mật khẩu');
  assert.strictEqual(h.loginError('<div>trang khác</div>'), '');
}
{ // tên file phiếu đăng ký
  const n = h.slipName;
  assert.strictEqual(n('attachment; filename="PhieuDangKy_SV001.pdf"', 'application/pdf', '2026-11-07'), 'PhieuDangKy_SV001.pdf');
  assert.strictEqual(n("attachment; filename*=UTF-8''Phi%E1%BA%BFu%20%C4%91%C4%83ng%20k%C3%BD.xlsx", '', 'x'), 'Phiếu đăng ký.xlsx');
  assert.strictEqual(n(null, 'application/pdf', '2026-11-07'), 'phieu-dang-ky-2026-11-07.pdf');
  assert.strictEqual(n('', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'd'), 'phieu-dang-ky-d.xlsx');
  assert.strictEqual(n('', 'application/vnd.ms-excel', 'd'), 'phieu-dang-ky-d.xls');
  assert.strictEqual(n('', 'application/msword', 'd'), 'phieu-dang-ky-d.doc');
  assert.strictEqual(n('', 'text/html; charset=utf-8', 'd'), 'phieu-dang-ky-d.html');
  assert.strictEqual(n('inline', '', 'd'), 'phieu-dang-ky-d.bin');
  // phiếu là ảnh: theo Content-Type ảnh, hoặc nhận dạng nội dung khi server không ghi / ghi sai
  assert.strictEqual(n('', 'image/png', 'd'), 'phieu-dang-ky-d.png');
  assert.strictEqual(n('', 'image/jpeg', 'd'), 'phieu-dang-ky-d.jpg');
  const s = h.sniffType, u = (...b) => Uint8Array.from(b);
  assert.deepStrictEqual(s(u(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)), ['png', 'image/png']);
  assert.deepStrictEqual(s(u(0xff, 0xd8, 0xff, 0xe0)), ['jpg', 'image/jpeg']);
  assert.deepStrictEqual(s(u(0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50)), ['webp', 'image/webp']);
  assert.deepStrictEqual(s(u(0x25, 0x50, 0x44, 0x46, 0x2d)), ['pdf', 'application/pdf']);
  assert.strictEqual(s(u(0x3c, 0x68, 0x74, 0x6d)), null);
  assert.strictEqual(n('', 'application/octet-stream', 'd', ['png', 'image/png']), 'phieu-dang-ky-d.png');
  assert.strictEqual(n('attachment; filename=PhieuDangKy', '', 'd', ['jpg', 'image/jpeg']), 'PhieuDangKy.jpg');
  assert.strictEqual(n('attachment; filename=Phieu.bin', '', 'd', ['png', 'image/png']), 'Phieu.png');
}
{ // bản Tampermonkey phải khớp bản Console (sinh bằng build-userscript.js)
  const fs = require('fs');
  const built = require('./build-userscript.js').build();
  assert.ok(fs.existsSync(__dirname + '/dkhp-auto.user.js'), 'thiếu dkhp-auto.user.js — chạy: node build-userscript.js');
  const lf = (x) => x.replace(/\r\n/g, '\n'); // Git trên Windows (autocrlf) đổi xuống dòng khi checkout
  assert.strictEqual(lf(fs.readFileSync(__dirname + '/dkhp-auto.user.js', 'utf8')), lf(built), 'dkhp-auto.user.js cũ — chạy: node build-userscript.js');
  assert.ok(/^\/\/ ==UserScript==[\s\S]*@match\s+https:\/\/regist\.hvnh\.edu\.vn\/\*[\s\S]*@noframes[\s\S]*==\/UserScript==/.test(built));
}
console.log('ok');
