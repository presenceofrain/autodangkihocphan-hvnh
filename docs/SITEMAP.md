# Kiến trúc regist.hvnh.edu.vn (crawl 2026-11-07, cổng HK01 2026-2027 đang đóng)

Phần mềm: PSC (ASP.NET MVC, jQuery 2.1.4 + jQuery EasyUI `$.messager`, Bootstrap). `functionapp.js` định nghĩa `AddressUrl` = origin.

## Bảo vệ
- Trang điều hướng (`/`, có thể cả các trang khác) đi qua lớp chống tải: trả về `<script>` obfuscated, đặt cookie `C3VK` (max-age 300s) rồi `window.open(url,'_self')`.
- Endpoint AJAX `/DangKyHocPhan/*` hiện trả HTML thật, không qua lớp này.
- Không có captcha ở trang đăng nhập.

## Đăng nhập
- `GET /Login` form `username`, `password`, `ValidateUser()` → POST. Đăng xuất `/Login/Logout`, `/Login/index`. Đổi mật khẩu `/Login/ChangPassword`.

## Menu
- `/` Đăng ký học phần (trang chính, chứa luồng đăng ký)
- `/DangKyNguyenVong` Đăng ký nguyện vọng
- `/TraCuuHocPhan` Tra cứu học phần (POST form `ddlMonHoc` 0=Mã HP/1=Tên HP, `txtSearch`)
- `/ChuongTrinhDaoTao` Chương trình đào tạo
- `/ThoiKhoaBieu` Thời khóa biểu (`YearStudy`, `TermID`)
- `/DangKyHocPhan/InKetQuaDangKy` Xuất phiếu đăng ký

## Luồng đăng ký học phần (trang `/`)
1. Chọn loại đăng ký: radio `registType` → `btnRegistType_Click(typeId)` → `GET /DangKyHocPhan/DanhSachHocPhan?typeId=` → HTML vào `#cnDanhSachHP`.
2. Chọn chương trình: `#ddlStudyPrograms` (vd `25XXX00`) → `GetDanhSachHP()` → `GET /DangKyHocPhan/GetDanhSachHP?typeId=&studyProgramId=`.
3. Bấm học phần → `GetClassStudyUnit(id, name, registType)` → `GET /DangKyHocPhan/DanhSachLopHocPhan?id=&registType=` → HTML lớp HP vào `#cnDanhSachLHP`.
4. Trong HTML lớp HP: nút đăng ký của từng lớp (endpoint CHƯA thấy được vì cổng đóng; script tự bấm nút và log URL thật).
5. Kết quả: `GetClassStudyUnitRegisted(isReload)` → `GET /DangKyHocPhan/KetQuaDangKy/{0=cache RAM,1=DB}` → `#cnDanhSachLHPDaDangKy`. Cột: Loại, Mã LHP, Tên LHP, STC, GV, Lịch học, Giới hạn (vd `0-80`), SLĐK, Từ ngày, Đến ngày.
6. Hủy: `ConfirmDelete(MaHocPhan)` → `GET /DangKyHocPhan/HuyDangKy?id=` → JSON `{Msg}`.

## Đăng ký nguyện vọng
- `GET /DangKyNguyenVong/KetQuaDangKyNguyenVong`
- `GET /DangKyNguyenVong/LuuDangKyNguyenVong?CurriculumID=&ScheduleStudyUnitID=`
- `GET /DangKyNguyenVong/XoaDangKyNguyenVong?CurriculumID=&ScheduleStudyUnitID=`

## Endpoint cũ trong functionapp.js (phiên bản trước, có thể không còn dùng)
- `/DangKiHocPhan?StudyUnitID=&CurriculumID=&Hide=`, `/Home/AjaxChonMonHoc?StudyUnitID=`, `/Home/DeleteHocPhanDangKi/{id}`
- Cải thiện / học lại: `/Home/AjaxChonMonHocCaiThien`, `/Home/AjaxDangKiHocPhanCaiThien`, `/Home/AjaxChonMonHocHocLai`, `/Home/AjaxDangKiHocPhanHocLai`
- Đăng ký trễ: `/DangKiTre/index`, `/DangKiTre/AjaxLuuHocPhanDangKiTre`
- Ngoài kế hoạch: `/DangKiNgoaiKeHoach/DanhSachLopHocPhan/{id}`, `/DangKiNgoaiKeHoachPhanNhom/DanhSachLopHocPhanTheoNhom/{id}`
- Nhân viên: `/NhanVien/AjaxChonMonHocNhanVien`, `/NhanVien/AjaxDanhSachHocPhan/{id}`
- CTĐT: `/ChuongTrinhDaoTao/AjaxIndex?MaHK=&TenHK=`, `/ChuongTrinhDaoTao/XemHocPhanChuaTichLuy/{id}`

## Định dạng mã
- Mã LHP: `261FIN17A03` = kỳ 261 + mã HP `FIN17` + nhóm `A03`.
