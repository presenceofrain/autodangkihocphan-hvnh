# Graph Report - crawl  (2026-11-07)

## Corpus Check
- Corpus is ~9,397 words - fits in a single context window. You may not need a graph.

## Summary
- 93 nodes · 172 edges · 13 communities (7 shown, 6 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 4 edges (avg confidence: 0.78)
- Token cost: 34,121 input · 2,639 output

## Community Hubs (Navigation)
- functionapp.js UI helpers
- Luồng đăng ký học phần
- Tra cứu điểm/lịch thi/tài khoản
- Đăng ký nguyện vọng
- Endpoint đăng ký cũ
- Module ghi danh
- Chương trình đào tạo & kết quả
- HP chưa tích lũy
- Bộ lọc chọn
- Xóa học phần (cũ)
- Thời khóa biểu
- Học phần nhân viên
- Tuần TKB

## God Nodes (most connected - your core abstractions)
1. `DialogAlert()` - 23 edges
2. `ProgressHide()` - 23 edges
3. `ProgressShow()` - 20 edges
4. `DanhSachHocPhanDaDangKi()` - 8 edges
5. `XoaHocPhan()` - 6 edges
6. `AjaxDangKiHocPhan()` - 6 edges
7. `AjaxDangKiHocPhanTre()` - 6 edges
8. `DangKyGhiDanh()` - 6 edges
9. `Trang / Đăng ký học phần` - 6 edges
10. `DeleteHocPhanDangKi()` - 5 edges

## Surprising Connections (you probably didn't know these)
- `DangKyGhiDanh()` --references--> `JSON {Obj, Msg} + alert()`  [EXTRACTED]
  functionapp.js → SITEMAP.md
- `Endpoint cũ (DangKiHocPhan, Home/Ajax*, DangKiTre)` --references--> `AjaxDangKiHocPhan()`  [EXTRACTED]
  SITEMAP.md → functionapp.js
- `Endpoint cũ (DangKiHocPhan, Home/Ajax*, DangKiTre)` --references--> `AjaxDangKiHocPhanTre()`  [EXTRACTED]
  SITEMAP.md → functionapp.js
- `Module ghi danh /DangKyGhiDanh/*` --references--> `DangKyGhiDanh()`  [EXTRACTED]
  SITEMAP.md → functionapp.js
- `/ThoiKhoaBieu` --references--> `DrawingStudentSchedules()`  [EXTRACTED]
  SITEMAP.md → functionapp.js

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Course Registration Flow** — home_btnregisttype_click, home_getdanhsachhp, home_getclassstudyunit, home_getclassstudyunitregisted, dangkyhocphan_ketquadangky_0_confirmdelete [INFERRED 0.90]
- **Wishlist Registration Flow** — dangkynguyenvong_hienthiketquadangkynguyenvong, dangkynguyenvong_luudangkynguyenvong, dangkynguyenvong_xoadangkynguyenvong [INFERRED 0.90]
- **Luồng đăng ký học phần** — home_btnregisttype_click, home_getclassstudyunit, endpoint_dangkyhocphan_danhsachlophocphan, sitemap_register_button_unknown, home_getclassstudyunitregisted, endpoint_dangkyhocphan_ketquadangky [EXTRACTED 1.00]

## Communities (13 total, 6 thin omitted)

### Community 1 - "Luồng đăng ký học phần"
Cohesion: 0.11
Nodes (18): ConfirmDelete, /DangKyHocPhan/DanhSachHocPhan, /DangKyHocPhan/DanhSachLopHocPhan, /DangKyHocPhan/GetDanhSachHP, /DangKyHocPhan/HuyDangKy, /DangKyHocPhan/KetQuaDangKy, btnRegistType_Click, GetClassStudyUnit (+10 more)

### Community 2 - "Tra cứu điểm/lịch thi/tài khoản"
Cohesion: 0.36
Nodes (10): AjaxChonHocPhanDangKiLai(), AjaxDanhSachLopTheoKeHoach(), DialogAlert(), GetdanhsachmonCaiThien(), Getdanhsachmonhoclai(), GetdanhsachmonNhanVien(), GetHistoryLog(), GetLichThi() (+2 more)

### Community 3 - "Đăng ký nguyện vọng"
Cohesion: 0.29
Nodes (7): HienThiKetQuaDangKyNguyenVong, LuuDangKyNguyenVong, XoaDangKyNguyenVong, /DangKyNguyenVong/KetQuaDangKyNguyenVong, /DangKyNguyenVong/LuuDangKyNguyenVong, /DangKyNguyenVong/XoaDangKyNguyenVong, /DangKyNguyenVong

### Community 4 - "Endpoint đăng ký cũ"
Cohesion: 0.33
Nodes (7): AjaxDangKiHocPhan(), AjaxDangKiHocPhanCaiThien_(), AjaxDangKiHocPhanHocLai(), AjaxDangKiHocPhanTre(), DanhSachHocPhanDaDangKi(), DeleteHocPhanDangKi(), Endpoint cũ (DangKiHocPhan, Home/Ajax*, DangKiTre)

### Community 5 - "Module ghi danh"
Cohesion: 0.33
Nodes (7): DangKyGhiDanh(), KetQuaGhiDanh(), StudentStudyProgram_GhiDanh(), XacNhanDangKyGhiDanh(), XacNhanXoaGhiDanh(), XoaGhiDanh(), Module ghi danh /DangKyGhiDanh/*

### Community 6 - "Chương trình đào tạo & kết quả"
Cohesion: 0.33
Nodes (6): GetChuongTrinhDTChuaTichLuy(), Getdanhsachmon(), Getketquahoctap(), GetThongTinCTDT(), ProgressHide(), XemDiemTheoChuongTrinhDaoTao()

### Community 7 - "HP chưa tích lũy"
Cohesion: 0.67
Nodes (3): XemHPChuaTichLuy, /ChuongTrinhDaoTao/XemHocPhanChuaTichLuy, /ChuongTrinhDaoTao

## Knowledge Gaps
- **14 isolated node(s):** `/DangKyHocPhan/DanhSachHocPhan`, `/DangKyHocPhan/GetDanhSachHP`, `/DangKyHocPhan/HuyDangKy`, `/DangKyNguyenVong/KetQuaDangKyNguyenVong`, `/DangKyNguyenVong/LuuDangKyNguyenVong` (+9 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 36 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `DangKyGhiDanh()` connect `Module ghi danh` to `functionapp.js UI helpers`, `Luồng đăng ký học phần`?**
  _High betweenness centrality (0.415) - this node is a cross-community bridge._
- **What connects `/DangKyHocPhan/DanhSachHocPhan`, `/DangKyHocPhan/GetDanhSachHP`, `/DangKyHocPhan/HuyDangKy` to the rest of the system?**
  _14 weakly-connected nodes found - possible missing edges._
- **Should `functionapp.js UI helpers` be split into smaller, more focused modules?**
  _Cohesion score 0.08695652173913043 - nodes in this community are weakly interconnected._
- **Why does `JSON {Obj, Msg} + alert()` connect `Luồng đăng ký học phần` to `Module ghi danh`?**
  _High betweenness centrality (0.391) - this node is a cross-community bridge._
- **Should `Luồng đăng ký học phần` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._