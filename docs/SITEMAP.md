# Kiến trúc regist.hvnh.edu.vn

Crawl lần 1 ngày 2026-11-07 (cổng HK01 2026-2027 đang đóng). Kiểm chứng lại trên **cổng đang mở** ngày 2026-11-12
(HK02 2026-2027, hình thức Kế hoạch), có đăng ký thật 1 lớp. Crawl lại (chỉ đọc) cùng ngày: mọi mục dưới đây khớp,
`functionapp.js` không đổi so với lần 1. Crawl lại (chỉ đọc) 2026-11-30: đã có radio Ngoài kế hoạch `HB`,
bảng lớp vẫn cùng cấu trúc, `functionapp.js` vẫn không đổi. Mã chương trình / mã lớp dưới đây là mẫu.

Phần mềm: PSC (ASP.NET MVC, jQuery 2.1.4 + jQuery EasyUI `$.messager`, Bootstrap). `functionapp.js` định nghĩa `AddressUrl` = origin.

## Bảo vệ
- Trang điều hướng (`/`, có thể cả các trang khác) đi qua lớp chống tải: trả về `<script>` obfuscated, đặt cookie `C3VK` (max-age 300s) rồi `window.open(url,'_self')`. Lúc cổng mở vẫn gặp ở request đầu.
- Endpoint AJAX `/DangKyHocPhan/*` trả HTML / JSON thật, không qua lớp này.
- Không có captcha, không có token CSRF ở đăng nhập và đăng ký.

## Đăng nhập
- `GET /Login` form `username`, `password`, `ValidateUser()` → `POST /Login/index`. Sai thì trả lại trang đăng nhập, lỗi trong `.loginbox-forgot span`.
- Đăng xuất `/Login/Logout`, `/Login/index`. Đổi mật khẩu `/Login/ChangPassword`. Phiên hết hạn sau một lúc không dùng → mọi trang trả về trang đăng nhập.

## Menu
- `/` = trang Đăng ký học phần (chứa luồng đăng ký). Menu "Đăng ký học phần" có mục cho từng hình thức: `/DangKyHocPhan?TypeID=KH` (Kế hoạch).
- `/Home/Index` "Danh sách học phần mở lớp" theo chương trình đào tạo (`select#chuongtrinhdaotao`; bảng STT, Mã HP, Tên HP, Loại HP, STC) — chỉ để xem.
- `/DangKyNguyenVong` Đăng ký nguyện vọng
- `/TraCuuHocPhan` Tra cứu học phần (POST form `ddlMonHoc` 0=Mã HP/1=Tên HP, `txtSearch`)
- `/ChuongTrinhDaoTao` Chương trình đào tạo
- `/ThoiKhoaBieu` Thời khóa biểu (`YearStudy`, `TermID`)
- `/DangKyHocPhan/InKetQuaDangKy` Xuất phiếu đăng ký

## Luồng đăng ký học phần (trang `/`, đã kiểm chứng khi cổng mở)
1. **Hình thức đăng ký** = radio `name="registType"`: `value="KH"` "Kế hoạch" (onclick `GetDanhSachHP()`).
   "Ngoài kế hoạch" = radio `value="HB"` (id `HB`), **đứng trước** Kế hoạch, cùng nhóm `registType`, cũng gọi `GetDanhSachHP()`
   (thấy lần đầu khi crawl 2026-11-30; `KH` vẫn là ô `checked`). Danh sách HB: `<legend>Ngoài kế hoạch</legend>`, link
   `GetClassStudyUnit('{id}','{tên}','HB')`; bảng lớp giống hệt KH, nút Đăng ký gọi `btnRegist_Click(false,'','HB')`.
   Giới hạn lớp có thể dạng `0-75`; lớp đầy thì radio `disabled` (đã thấy ở 4 bảng lớp HB).
   Lần tải đầu trang gọi `btnRegistType_Click('KH')` → `GET /DangKyHocPhan/DanhSachHocPhan?typeId=KH` → `#cnDanhSachHP`.
2. **Chương trình đào tạo** = `<select id="ddlStudyPrograms">`, mỗi ngành 1 option (SV 2 ngành có 2 option, vd `25XXX00`,
   `25YYY00 - N2`). Bấm radio hoặc đổi chương trình → `GetDanhSachHP()` →
   `GET /DangKyHocPhan/GetDanhSachHP?typeId={radio đang chọn}&studyProgramId={option}`. Môn của ngành 2 chỉ có trong danh sách ngành 2.
3. **Danh sách HP** (`<fieldset><legend>Kế hoạch</legend>`): nhóm "Bắt buộc"..., cột STT, Mã học phần (vd `ENG03A`), Tên, STC,
   Số lượng LHP, link `[Đăng ký]` = `javascript:GetClassStudyUnit('{id base64}','{tên}','{KH|HB}')`.
   **Học phần đã đăng ký không còn trong danh sách.**
4. **Bảng lớp**: `GetClassStudyUnit` → `GET /DangKyHocPhan/DanhSachLopHocPhan?id={id}&registType=KH` → `#cnDanhSachLHP`.
   `<form name="Frm">`, legend "Học phần: {tên}", cột: Chọn, Loại, Mã LHP, Lớp sinh hoạt, Giới hạn (`10-50`), SLĐK, GV,
   Lịch học (`Thứ 2,ca 3,tuần 3-21,D5.303`), Số tiền, Học trực tuyến.
   - Radio chọn lớp: `name="theory" id="{id base64}" onclick="btnGetChildOfThis('{mã LHP}')"`, **`disabled` khi lớp đầy**.
   - Lớp con (thực hành) nằm trong dòng `tr-of-{mã LHP}`, bấm radio thì hiện ra.
   - Nút Đăng ký: `doSubmit()` gom id các radio đã chọn vào `#chk_hidden` (`id1|id2|`), rồi `btnRegist_Click(false,'','KH')`.
   - `btnRegist_Click(acceptConflict, classStudyUnitConflictId, registType)`, `XuLyTrungLich(data)`, `btnGetChildOfThis(id)`
     và URL `DangKy` nằm trong `<script>` **của chính response bảng lớp** (không có ở trang chủ hay `functionapp.js`).
     Trang chủ chỉ định nghĩa `GetDanhSachHP`, `GetClassStudyUnit`, `btnRegistType_Click`, `GetClassStudyUnitRegisted`, `ConfirmDelete`.
5. **Đăng ký**: `GET /DangKyHocPhan/DangKy?Hide={id}|&acceptConflict=false&classStudyUnitConflictId=&RegistType=KH` → JSON
   `{State, Obj, Msg, Obj1}`.
   - `State && Obj == true` → thành công (`Msg: "Đăng ký thành công."`), trang `alert`, ẩn bảng lớp, tải `KetQuaDangKy/0`. Không chuyển trang.
   - `State && Obj != true` → thất bại, `alert(Msg)`. `State && Msg == "-1"` → lỗi.
   - `!State && Obj == 1` → trùng lịch: `XuLyTrungLich` hỏi xác nhận, OK thì gửi lại `acceptConflict=true&classStudyUnitConflictId={Obj1}`
     (**có thể thay lớp đang trùng**).
   - **Đăng ký lớp khác của học phần đã có = server CHUYỂN lớp** (bỏ lớp cũ).
   - id base64 có `+ / =`, trang nối thẳng vào URL (không mã hóa); server vẫn nhận đúng.
6. **Kết quả**: `GetClassStudyUnitRegisted(isReload)` → `GET /DangKyHocPhan/KetQuaDangKy/{0=cache RAM,1=DB}` → `#cnDanhSachLHPDaDangKy`.
   Cột: Loại, Mã LHP, Tên LHP, STC, GV, Lịch học, Giới hạn, SLĐK, Từ ngày, Đến ngày, `[Hủy]`. Link "[Lọc dữ liệu]" gọi `(1)`.
7. **Hủy**: `ConfirmDelete(...)` → `GET /DangKyHocPhan/HuyDangKy?id=` → JSON `{Msg}`.
8. **Xuất phiếu**: link `download` → `GET /DangKyHocPhan/InKetQuaDangKy` → ảnh **JPEG** (`image/jpeg`, ~85–110 KB, không có Content-Disposition).

## Đăng ký nguyện vọng
- `GET /DangKyNguyenVong/KetQuaDangKyNguyenVong`
- `GET /DangKyNguyenVong/LuuDangKyNguyenVong?CurriculumID=&ScheduleStudyUnitID=`
- `GET /DangKyNguyenVong/XoaDangKyNguyenVong?CurriculumID=&ScheduleStudyUnitID=`

## Endpoint cũ trong functionapp.js (bộ PSC dùng chung, HVNH không dùng)
- `/DangKiHocPhan?StudyUnitID=&CurriculumID=&Hide=`, `/Home/AjaxChonMonHoc?StudyUnitID=`, `/Home/DeleteHocPhanDangKi/{id}`
- Cải thiện / học lại: `/Home/AjaxChonMonHocCaiThien`, `/Home/AjaxDangKiHocPhanCaiThien`, `/Home/AjaxChonMonHocHocLai`, `/Home/AjaxDangKiHocPhanHocLai`
- Đăng ký trễ: `/DangKiTre/index`, `/DangKiTre/AjaxLuuHocPhanDangKiTre`
- Ngoài kế hoạch kiểu cũ (popup "PHẦN NÀY CHO UTE"): `/DangKiNgoaiKeHoach/DanhSachLopHocPhan/{id}`,
  `/DangKiNgoaiKeHoachPhanNhom/DanhSachLopHocPhanTheoNhom/{id}` → **404 trên HVNH**. Ngoài kế hoạch của HVNH là radio ở mục 1.
- Nhân viên: `/NhanVien/AjaxChonMonHocNhanVien`, `/NhanVien/AjaxDanhSachHocPhan/{id}`
- CTĐT: `/ChuongTrinhDaoTao/AjaxIndex?MaHK=&TenHK=`, `/ChuongTrinhDaoTao/XemHocPhanChuaTichLuy/{id}`

## Định dạng mã
- Mã LHP = kỳ (3 số) + mã HP + nhóm 2 số. Mã HP có chữ cuối: `262ENG03A01` = kỳ 262 + HP `ENG03A` + nhóm `01`.
  Dạng cũ trong tài liệu: `261FIN17A03`. Script gom lớp theo khóa bỏ chữ cuối (`ENG03`) và nhận cả `ENG03A` khi so với danh sách HP.

## Script dkhp-auto.js dùng các bước trên thế nào
- Hình thức: đọc mọi mã (`KH`, `HB`, mã có gạch/chấm...) từ radio hoặc `<select name=registType>`, `btnRegistType_Click(...)`
  và link menu `TypeID=` ở trang chủ (đọc lại tối đa 10s/lần). Mã trang tải sẵn (`KH`) đứng đầu: học phần có ở cả Kế hoạch
  và Ngoài kế hoạch thì đăng ký theo Kế hoạch.
- Danh sách HP: `GetDanhSachHP` cho mọi hình thức × mọi chương trình; `DanhSachHocPhan` chỉ khi trang không có ô chương trình.
- Bảng lớp → chọn lớp còn chỗ theo thứ tự ưu tiên → `DangKy` với `RegistType` của bảng lớp đang mở, `acceptConflict=false`.
- Chốt an toàn: Kết quả đăng ký đã có lớp nào của học phần (theo mã hoặc theo chính bảng lớp) thì không gửi.
- Lớp đầy = SLĐK ≥ giới hạn trên (`10-50` → 50) **hoặc** radio `disabled` (trang khóa radio lớp đầy).
- Tự đổi lớp (bật sẵn, tắt được): mọi lớp đã ghi của học phần đầy / trùng lịch → đăng ký lớp chính khác **cùng bảng lớp** còn chỗ,
  theo thứ tự trang. Chạy sau chốt an toàn, nên không bao giờ đụng học phần đã có lớp.
- Săn chỗ: không còn lớp nào có chỗ (kể cả học phần chỉ 1 lớp) → mỗi lượt chỉ đọc lại `KetQuaDangKy/0` + bảng lớp, cách nhau
  `huntSec` giây (người dùng chọn 2–60, mặc định 3); có chỗ là gửi `DangKy` ngay.
  Hẹn giờ chạy trong Web Worker (blob, trang không có CSP chặn) + `setTimeout` dự phòng: tab ẩn thì Chrome giãn timer của trang,
  Worker giữ đúng nhịp (sim tab ẩn: 6–7s → ~3s với ô 2s).
- Turbo (tùy chọn): các khoảng nghỉ có chủ đích còn một nửa (sim: săn chỗ ~2,9s → ~1,5s); vẫn 1 request mỗi lúc,
  chờ khi server lỗi/quá tải không đổi.
