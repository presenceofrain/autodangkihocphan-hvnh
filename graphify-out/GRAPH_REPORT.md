# Graph Report - crawl  (2026-11-12)

## Corpus Check
- 1 files · ~7,672 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 114 nodes · 197 edges · 13 communities (7 shown, 6 thin omitted)
- Extraction: 92% EXTRACTED · 8% INFERRED · 0% AMBIGUOUS · INFERRED: 15 edges (avg confidence: 0.94)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Hàm đăng ký PSC cũ
- Hình thức & danh sách HP
- DangKy, Kết quả & Hủy
- Đăng ký nguyện vọng
- Bảng lớp & chọn lớp
- Module ghi danh
- Chương trình đào tạo
- Thời khóa biểu (JS)
- Đăng nhập & phiên
- Danh sách HP mở lớp
- Trang thời khóa biểu
- Tra cứu học phần

## God Nodes (most connected - your core abstractions)
1. `DialogAlert()` - 23 edges
2. `ProgressHide()` - 23 edges
3. `ProgressShow()` - 20 edges
4. `DanhSachHocPhanDaDangKi()` - 8 edges
5. `XoaHocPhan()` - 6 edges
6. `Trang / Đăng ký học phần` - 6 edges
7. `GET /DangKyHocPhan/GetDanhSachHP?typeId=&studyProgramId=` - 6 edges
8. `GET /DangKyHocPhan/DangKy?Hide=&acceptConflict=&classStudyUnitConflictId=&RegistType=` - 6 edges
9. `GetdanhsachhocphanNhanVien()` - 5 edges
10. `GetThoiKhoaBieu()` - 5 edges

## Surprising Connections (you probably didn't know these)
- `doSubmit() → #chk_hidden → btnRegist_Click` --references--> `doSubmit()`  [INFERRED]
  SITEMAP.md → functionapp.js
- `GET /DangKyHocPhan/HuyDangKy?id= → {Msg}` --references--> `ConfirmDelete()`  [INFERRED]
  SITEMAP.md → functionapp.js
- `GET /DangKyHocPhan/GetDanhSachHP?typeId=&studyProgramId=` --references--> `/DangKyHocPhan/GetDanhSachHP`  [INFERRED]
  SITEMAP.md → home.html
- `GET /DangKyHocPhan/KetQuaDangKy/{0=cache,1=DB}` --references--> `/DangKyHocPhan/KetQuaDangKy`  [INFERRED]
  SITEMAP.md → home.html
- `GET /DangKyHocPhan/GetDanhSachHP?typeId=&studyProgramId=` --references--> `GetDanhSachHP`  [INFERRED]
  SITEMAP.md → home.html

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Wishlist Registration Flow** — dangkynguyenvong_hienthiketquadangkynguyenvong, dangkynguyenvong_luudangkynguyenvong, dangkynguyenvong_xoadangkynguyenvong [INFERRED 0.90]
- **Luồng đăng ký học phần (hình thức → chương trình → HP → lớp → DangKy → Kết quả)** — sitemap_registtype_radio, sitemap_getdanhsachhp, sitemap_getclassstudyunit, sitemap_danhsachlophocphan, sitemap_dangky_endpoint, sitemap_ketquadangky [EXTRACTED 1.00]

## Communities (13 total, 6 thin omitted)

### Community 0 - "Hàm đăng ký PSC cũ"
Cohesion: 0.19
Nodes (27): AjaxChonHocPhanDangKiLai(), AjaxDangKiHocPhan(), AjaxDangKiHocPhanCaiThien_(), AjaxDangKiHocPhanHocLai(), AjaxDangKiHocPhanTre(), AjaxDanhSachLopTheoKeHoach(), AnhiendsChon(), DanhSachHocPhanDaDangKi() (+19 more)

### Community 2 - "Hình thức & danh sách HP"
Cohesion: 0.14
Nodes (17): /DangKyHocPhan/DanhSachHocPhan, /DangKyHocPhan/GetDanhSachHP, btnRegistType_Click, GetDanhSachHP, Anti-load gate (cookie C3VK, 300s), btnRegistType_Click('KH') lúc tải đầu, GET /DangKyHocPhan/DanhSachHocPhan?typeId=, GET /DangKyHocPhan/GetDanhSachHP?typeId=&studyProgramId= (+9 more)

### Community 3 - "DangKy, Kết quả & Hủy"
Cohesion: 0.16
Nodes (14): ConfirmDelete, /DangKyHocPhan/HuyDangKy, /DangKyHocPhan/KetQuaDangKy, ConfirmDelete(), GetClassStudyUnitRegisted, id base64 có + / = nối thẳng vào URL, GET /DangKyHocPhan/DangKy?Hide=&acceptConflict=&classStudyUnitConflictId=&RegistType=, GET /DangKyHocPhan/HuyDangKy?id= → {Msg} (+6 more)

### Community 4 - "Đăng ký nguyện vọng"
Cohesion: 0.29
Nodes (8): HienThiKetQuaDangKyNguyenVong, LuuDangKyNguyenVong, XoaDangKyNguyenVong, /DangKyNguyenVong/KetQuaDangKyNguyenVong, /DangKyNguyenVong/LuuDangKyNguyenVong, /DangKyNguyenVong/XoaDangKyNguyenVong, KetQua/Luu/XoaDangKyNguyenVong (CurriculumID, ScheduleStudyUnitID), /DangKyNguyenVong

### Community 5 - "Bảng lớp & chọn lớp"
Cohesion: 0.29
Nodes (8): /DangKyHocPhan/DanhSachLopHocPhan, doSubmit(), GetClassStudyUnit, btnGetChildOfThis(mã LHP), Bảng lớp (radio theory, disabled khi đầy, lớp con tr-of-{LHP}), GET /DangKyHocPhan/DanhSachLopHocPhan?id=&registType=, doSubmit() → #chk_hidden → btnRegist_Click, GetClassStudyUnit(id base64, tên, registType)

### Community 6 - "Module ghi danh"
Cohesion: 0.40
Nodes (6): DangKyGhiDanh(), KetQuaGhiDanh(), StudentStudyProgram_GhiDanh(), XacNhanDangKyGhiDanh(), XacNhanXoaGhiDanh(), XoaGhiDanh()

### Community 7 - "Chương trình đào tạo"
Cohesion: 0.67
Nodes (3): XemHPChuaTichLuy, /ChuongTrinhDaoTao/XemHocPhanChuaTichLuy, /ChuongTrinhDaoTao

## Knowledge Gaps
- **19 isolated node(s):** `/DangKyNguyenVong/XoaDangKyNguyenVong`, `XemHPChuaTichLuy`, `PSC ASP.NET MVC platform (jQuery 2.1.4, EasyUI, Bootstrap)`, `jQuery EasyUI $.messager.confirm`, `Anti-load gate (cookie C3VK, 300s)` (+14 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 40 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `doSubmit() → #chk_hidden → btnRegist_Click` connect `Bảng lớp & chọn lớp` to `DangKy, Kết quả & Hủy`?**
  _High betweenness centrality (0.296) - this node is a cross-community bridge._
- **What connects `/DangKyNguyenVong/XoaDangKyNguyenVong`, `XemHPChuaTichLuy`, `PSC ASP.NET MVC platform (jQuery 2.1.4, EasyUI, Bootstrap)` to the rest of the system?**
  _19 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Tiện ích functionapp.js` be split into smaller, more focused modules?**
  _Cohesion score 0.09090909090909091 - nodes in this community are weakly interconnected._
- **Why does `doSubmit()` connect `Bảng lớp & chọn lớp` to `Tiện ích functionapp.js`?**
  _High betweenness centrality (0.287) - this node is a cross-community bridge._
- **Should `Hình thức & danh sách HP` be split into smaller, more focused modules?**
  _Cohesion score 0.13970588235294118 - nodes in this community are weakly interconnected._
- **Why does `GET /DangKyHocPhan/DangKy?Hide=&acceptConflict=&classStudyUnitConflictId=&RegistType=` connect `DangKy, Kết quả & Hủy` to `Bảng lớp & chọn lớp`?**
  _High betweenness centrality (0.248) - this node is a cross-community bridge._