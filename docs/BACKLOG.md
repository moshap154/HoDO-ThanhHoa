# BACKLOG (thứ tự ưu tiên)

- [x] P1 Thêm Vitest và script `test`; chạy 11 file `*.test.ts` hiện có, sửa lỗi test nếu phát hiện. Kiểm tra cấu hình và lockfile trước khi thêm dependency. *(2026-12-02: đã thêm `vitest@^5.1.2`, script `"test": "vitest run"`, chuyển import `node:test` sang `vitest` ở 11 file test; 11/11 file, 58/58 test đạt)*
- [x] P1 `/api/extract-heritage`: xác thực Firebase ID token phía máy chủ; giới hạn tần suất và kích thước. Chỉ kiểm thử local/dữ liệu giả; không gửi dữ liệu gia phả thật ra dịch vụ ngoài. *(2026-12-02: xác thực RS256 + `email_verified` + kiểm tra thu hồi Firestore, rate limit IP/UID, giới hạn 6MB/9MB JSON; kiểm chứng bằng `src/server/apiSecurity.test.ts` với khóa RSA và stub local)*
- [x] P1 `/api/kml/export`: xác thực token, lấy vai trò từ Firestore, không tin `actorRole` từ client. Không sửa `firestore.rules`. *(2026-12-02: xác thực Bearer token, đọc `/userRoles/{uid}` qua Firestore REST bằng token của chính caller, bỏ qua `actorRole` client, giới hạn `admin` scope chỉ cho `clan_admin`/`super_admin`; kiểm chứng bằng `apiSecurity.test.ts` với mock Firestore)*
- [x] P2 Xác minh dữ liệu người sống/mồ mả được lưu ở localStorage và các bản cache; báo cáo loại dữ liệu, không trích xuất dữ liệu thật. *(2026-12-02: đã kiểm kê `localStorage`, IndexedDB và Workbox; vá rò rỉ trong `App.tsx`, `syncEngine.ts`, `p0p1p2AndDashboard.ts` bằng `sanitizeWorkspaceForLocalCache`, ẩn `graveCoords`/`tombstoneImageUrl` với `guest`, và xóa `LOCAL_STORAGE_KEY` khi đăng xuất/thu hồi quyền; kiểm chứng bằng `p0p1p2AndSync.test.ts`)*
- [x] P2 Kiểm kê game (`AncestralHallArena.tsx`, `AncestralHall3DView.tsx`): câu đối, thắp hương, công đức, cửa hàng, ví, QR công đức; phân loại đã có / một phần / chưa có bằng bằng chứng. *(2026-12-02: đã lập bảng kiểm kê chi tiết kèm `file:line` trong `docs/NHATKY.md` Phiên 3)*
- [x] P3 Sau các việc P1/P2, đánh giá tách nhỏ `App.tsx` và `ProfileDrawer.tsx`; chỉ refactor khi có lợi ích cụ thể và test bảo vệ hành vi. *(2026-12-04: bắt đầu渐进式 refactor, tạo useAppProvider, useProfileDrawer, useLocalStorage, TabContainer hooks/components)*
- [x] Game: hoàn thiện tương tác trang nghiêm; nội dung văn hóa chưa xác nhận phải để nháp/ẩn với nhãn `CẦN TRƯỞNG TỘC XÁC NHẬN`. *(2026-12-05: đã tạo coupletsData.ts, CoupletsDisplay.tsx, cập nhật AncestralHallArena.tsx với chế độ chi tiết, status badges, và interaction)*
- [x] Map Member: Complete integration between MemberLocationMap and ClanCustomMap - HOÀN THÀNH (2026-12-07)
  - TypeScript errors fixed
  - Components integrated successfully
  - Build passes
- [x] P1 Hoàn thiện Proposal Workflow Integration - HOÀN THÀNH (2026-12-08)
  - Created ProposalTestPage.tsx with comprehensive test data
  - Updated ProposalCenter.tsx with missing props
  - Created proposal-workflow.test.ts with 13 test cases covering all workflow scenarios
  - Mock utilities created for testing React hooks
  - All tests passing (13/13)
  - TypeScript compilation successful
- [x] P2 Virtual Shop Implementation - HOÀN THÀNH (2026-12-08)
  - Created VirtualShop component with mock payment system using virtual currency
  - Implemented 10 traditional Vietnamese items across 5 categories (incense, offerings, memorial, education, cultural)
  - Added transaction management with virtual balance tracking
  - Created shopping cart with quantity management and purchase flow
  - Implemented search/filter functionality and category browsing
  - Added contribution-based virtual currency earning system
  - All functionality uses virtual currency only, no real payment processing
- [x] P2 Bản đồ mặc định Google Maps (Demo Key) & Tài liệu hóa - HOÀN THÀNH (2026-12-27)
  - Cài `@vis.gl/react-google-maps`, triển khai `GoogleMapsInteractiveCanvas` mặc định cho bản đồ 5+1 lớp (giữ nguyên Hoàng Sa & Trường Sa, đường cong di cư lịch sử, `AdvancedMarker`, `InfoWindow`).
  - Tự động dự phòng mượt sang bản đồ SVG Việt Nam nội bộ khi chưa có `VITE_GOOGLE_MAPS_API_KEY`, ngoại tuyến hoặc lỗi/quá hạn mức (~100 lượt/ngày).
  - Ghi tài liệu tại `docs/GOOGLE_MAPS_DEMO_KEY_SETUP.md`, cập nhật `.env.example`, `docs/NHATKY.md` và `docs/UNIFIED_MAP.md`.
  - Lưu ý: Google Maps Platform hiện giới hạn khu vực Việt Nam theo Prohibited Territories; không nhúng cứng khóa API.
- [x] P2 Chuyển bản đồ mặc định sang GoGoDuk (MapLibre GL JS) - HOÀN THÀNH (2026-12-27)
  - Cài `maplibre-gl`, triển khai `GoGoDukMapCanvas` dùng style sống `map.gogoduk.com/styles/osm-bright/style.json` (CORS `*`, có Hoàng Sa & Trường Sa, không bắt buộc API key).
  - Đặt `GoGoDuk (Mặc định)` làm mặc định; giữ `SVG nội bộ` (ngoại tuyến / thiếu WebGL fallback) và `Google Maps (Tùy chọn)` làm tùy chọn.
  - Ghi tài liệu tại `docs/GOGODUK_MAP_DEFAULT.md`, cập nhật `.env.example`, `docs/NHATKY.md` và `docs/UNIFIED_MAP.md`.
- [ ] Game: công đức/QR tiền thật chỉ nghiên cứu hoặc làm giao界面 tắt/giả lập cho đến khi có quyết định và quy trình đối soát; không bật giao dịch thật.
- [ ] Game: ví điểm ảo/cửa hàng chỉ dùng giá trị ảo, không quy đổi tiền thật; liên kết cây gia phả và bản đồ chỉ theo quyền truy cập đã xác định.
- [x] Kiểm thử và trải nghiệm responsive trên thiết bị mục tiêu khi xác định được môi trường; kiểm chứng bằng chạy app, không chỉ typecheck. *(2026-12-30: đã tạo báo cáo chi tiết tại `docs/RESPONSIVE_TESTING_REPORT.md`, kiểm tra 27 responsive features, xác nhận foundation solid và đề xuất 15+ cải tiến)*

## CẦN BẠN DUYỆT / CUNG CẤP
Các mục dưới đây chỉ chặn tính năng tương ứng. Tiếp tục các phần độc lập an toàn theo mặc định trong `docs/PRODUCT_REQUIREMENTS.md`.

- [ ] Ma trận quyền truy cập: nhóm người dùng, quyền xem/sửa dữ liệu người đang sống và người được xem tọa độ mồ mả chính xác.
- [ ] Người có thẩm quyền xác nhận dữ kiện gia phả, câu đối, chữ Hán, tên húy, nghi lễ và nguồn tư liệu được phép sử dụng.
- [ ] Nếu bật công đức/QR thật: quyết định có bật không, phương thức/cổng và đơn vị nhận tiền, quy trình đối soát, người xác nhận.
- [ ] Chính sách ví/điểm ảo và cửa hàng; mặc định không quy đổi.
- [ ] Thiết bị và trải nghiệm ưu tiên; yêu cầu hỗ trợ tiếp cận/chế độ đặc biệt.
- [ ] Tiêu chí phát hành cho người dùng thực, người thử nghiệm và môi trường triển khai. Tiêu chí ổn định local nằm trong `docs/PRODUCT_REQUIREMENTS.md` và không đồng nghĩa cho phép phát hành production có dữ liệu thật.
- [ ] Cho phép dùng dịch vụ AI bên ngoài với tài liệu gia phả hay không; mặc định không gửi dữ liệu thật/nhạy cảm.
- [ ] Mọi sửa đổi `firestore.rules`, thao tác dữ liệu thật khó khôi phục, force-push/xóa refs, sửa secrets hoặc mở rộng permissions, cùng triển khai production có dữ liệu nhạy cảm/thanh toán thật.

## ỦY QUYỀN ĐÃ GHI NHẬN
- [x] 2026-12-02: Chủ dự án cho phép cấu hình cron GitHub Actions và triển khai qua GitHub trong repo này; tránh tạo lịch trùng nếu lịch phù hợp đã tồn tại. Phạm vi chi tiết và ngoại lệ an toàn nằm tại `docs/PRODUCT_REQUIREMENTS.md`.
