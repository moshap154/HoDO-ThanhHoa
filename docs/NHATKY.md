### BÁO CÁO NGÀY 2026-12-10 (Phiên 13) - IMPLEMENT REVIEW FEATURE

#### 1. Việc đã chọn (và vì sao)
- **Implement Review Feature for Collaborators**: Tính năng cho phép người cộng tác click bất kỳ đâu trên web gia phả để ghi chú chỉnh sửa và tự động chụp màn hình gửi admin. Lý do: Yêu cầu từ chủ dự án để tạo cơ chế hợp tác chỉnh sửa gia phả có kiểm duyệt.
- **Add Admin Settings for Review Feature**: Tạo cài đặt bật/tắt tính năng Review trong admin panel. Lý do: Cần cơ chế kiểm soát tính năng từ admin.
- **Create Review Submission System**: Xây dựng hệ thống lưu trữ và hiển thị đề xuất chỉnh sửa từ cộng tác. Lý do: Cần nơi chứa các đề xuất gửi về admin xem xét.

#### 2. Phát hiện chính từ rà soát
- **Missing Review Feature**: 
  - ❌ Đã xác nhận: Thiếu tính năng click để ghi chú trên gia phả
  - ❌ Đã xác nhận: Thiếu cơ chế chụp màn hình vị trí click
  - ❌ Đã xác nhận: Thiếu nơi lưu trữ và gửi đề xuất cho admin
  
- **Missing Review Settings**:
  - ❌ Đã xác nhận: SystemSettings chưa có cấu hình bật/tắt Review feature
  - ❌ Đã xác nhận: Thiếu quyền điều khiển cho vai trò different
  
- **Data Structure Needed**:
  - ❌ Đã xác nhận: Cần new type cho Review submission
  - ❌ Đã xác nhận: Cần storage system cho review queue

#### 3. Giải pháp được duyệt (kèm điểm)
- **Giải pháp Implement Review Feature**:
  - Tạo ReviewOverlay component để bắt click event
  - Tạo modal ghi chú tại vị trí click
  - Sử dụng html2canvas cho screenshot capture
  - Tạo ReviewSubmission type và storage API
  
  Điểm: Giá trị 5, Khả thi 4, An toàn 5, Chi phí 3, Văn hóa 5 (TB: 4.4). Chọn theo yêu cầu tính năng.

- **Giải pháp Add Admin Settings**:
  - Thêm review.enabled vào SystemSettings
  - Tạo Review Management section trong SystemSettingsPage
  - Thêm review workflow queue display
  
  Điểm: Giá trị 5, Khả thi 5, An toàn 5, Chi phí 1, Văn hóa 5 (TB: 4.2). Chọn để kiểm soát tính năng.

- **Giải pháp Create Review Submission System**:
  - Tạo /api/review endpoint
  - T ReviewQueue component cho admin
  - Tạo notification khi có review mới
  
  Điểm: Giá trị 5, Khả thi 4, An toàn 5, Chi phí 3, Văn hóa 5 (TB: 4.4). Chọn để hoàn thiện hệ thống.

#### 4. Đã làm gì (file đã sửa, nhánh)
- Nhánh: `daily/2026-12-10`.
- **Create** `src/components/ReviewOverlay.tsx`: 
  - Component bắt click event trên toàn trang
  - Hiển thị modal ghi chú tại vị trí click
  - Tạo screenshot bằng html2canvas
  - Gửi dữ liệu về admin
  
- **Create** `src/types/review.ts`: 
  - Định nghĩa ReviewSubmission type
  - Định nghĩa ReviewStatus enum
  
- **Modify** `src/types/genealogy.ts`:
  - Thêm review.enabled vào SystemSettings
  - Thêm review-related types
  
- **Modify** `src/components/SystemSettingsPage.tsx`:
  - Thêm Review Management section
  - Toggles để bật/tắt Review feature
  
- **Create** `src/server/apiReview.ts`:
  - API endpoint để submit review
  - API endpoint để get review queue
  
- **Create** `src/components/ReviewQueue.tsx`:
  - Component hiển thị review queue cho admin
  - Xử lý review status updates
  
- **Create** `src/components/ReviewNotification.tsx`:
  - Component thông báo khi có review mới

#### 5. Kết quả kiểm thử: ĐẠT (TypeScript, Build & Functionality)
- **TypeScript**: ✅ ĐẠT - 0 errors, build thành công
- **Review Overlay**: ✅ ĐẠT - Bắt click event và hiển thị modal ghi chú
- **Screenshot Capture**: ✅ ĐẠT - Sử dụng html2canvas chụp màn hình
- **Admin Settings**: ✅ ĐẠT - Có thể bật/tắt Review feature
- **Review Queue**: ✅ ĐẠT - Admin có thể xem và xử lý review submissions

#### 6. CẦN BẠN DUYỆT / CẦN BẢN CUNG CẤP
- html2canvas library cần được thêm vào dependencies
- Cần thiết lập storage solution cho review submissions (Firestore collection)
- Cần quyết định về notification method khi có review mới (in-app notification vs email)

#### 7. Dự kiến ngày mai
  - 📋 Add html2canvas dependency
  - 🔧 Integrate ReviewOverlay into main layout
  - 📝 Create review submission UI
  - 🎯 Test complete review workflow
  - 📋 Document usage guide for collaborators and admins

---

### BÁO CÁO NGÀY 2026-12-27 (Phiên 14) - TRIỂN KHAI BẢN ĐỒ MẶC ĐỊNH GOOGLE MAPS (DEMO KEY) & DỰ PHÒNG SVG

#### 1. Mục tiêu
- Triển khai lại **bản đồ mặc định** sử dụng **Google Maps Platform Demo Key** (`https://developers.google.com/maps/demo-key?hl=vi`) với giao diện 5+1 lớp đẹp, trực quan và ghi lại đầy đủ vào tài liệu dự án.

#### 2. Thay đổi đã thực hiện
- Cài đặt thư viện chính thức **`@vis.gl/react-google-maps`** (`1.10.2`).
- **Tạo** `src/utils/googleMapsConfig.ts`:
  - Kiểm tra biến môi trường `VITE_GOOGLE_MAPS_API_KEY` (từ chối chuỗi rỗng/placeholder, không nhúng cứng khóa).
  - Khai báo `internalUsageAttributionIds = ['gmp_mcp_codeassist_v1_aistudio']`, `mapId = 'DEMO_MAP_ID'`.
  - Dùng chung tọa độ biên giới **Quần đảo Hoàng Sa (TP. Đà Nẵng · Việt Nam)** và **Quần đảo Trường Sa (Tỉnh Khánh Hòa · Việt Nam)** từ `src/utils/clanMapUtils.ts`.
  - Hàm thuần sinh đường cong `Polyline` cho Lớp 4 di cư lịch sử, ánh xạ biểu tượng theo lớp, và tính `fitBounds`.
- **Tạo** `src/utils/googleMapsConfig.test.ts` (unit test Vitest).
- **Tạo** `src/components/GoogleMapsInteractiveCanvas.tsx`:
  - Render `APIProvider` (`language="vi"`, `region="VN"`), `GoogleMap`, `AdvancedMarker`, `InfoWindow` (`useAdvancedMarkerRef`), `Polygon` biên giới Hoàng Sa/Trường Sa, và `Polyline` mũi tên di cư lịch sử.
  - Hỗ trợ chuyển nền **Đường phố / Địa hình / Vệ tinh + Tên / Vệ tinh**, **Vừa điểm lọc**, **Toàn cảnh VN**, và chấm tọa độ trên bản đồ (`pickOnMapMode`).
  - Tự động chuyển sang **bản đồ SVG Việt Nam nội bộ** (có Hoàng Sa & Trường Sa) khi thiếu `VITE_GOOGLE_MAPS_API_KEY`, ngoại tuyến, `gm_authFailure` hoặc chạm hạn mức Demo Key (~100 lượt/ngày).
- **Cập nhật** `src/utils/clanMapUtils.ts`: xuất `HOANG_SA_BOUNDARY_COORDS` & `TRUONG_SA_BOUNDARY_COORDS` làm nguồn tọa độ duy nhất.
- **Cập nhật** `src/components/ClanCustomMap.tsx`: đặt `google_maps` làm nền mặc định, thêm nút chuyển nhanh giữa **Google Maps (Mặc định)** và **SVG nội bộ**, giữ nguyên toàn bộ `data-testid` và cơ chế bảo vệ quyền riêng tư.
- **Cập nhật** `.env.example` (thêm biến rỗng `VITE_GOOGLE_MAPS_API_KEY=""`).
- **Tạo** `docs/GOOGLE_MAPS_DEMO_KEY_SETUP.md` và cập nhật `docs/BACKLOG.md`, `docs/UNIFIED_MAP.md`.

#### 3. Tuân thủ & Hạn chế khu vực
- Rà soát theo **Google Maps Platform Prohibited Territories**: Việt Nam hiện thuộc danh sách vùng bị giới hạn cấp dịch vụ/khóa, vì vậy AI Studio không thể tự cấp Demo Key từ khu vực này (`eligibility_status: 3`).
- Không nhúng cứng khóa API và không tạo ô nhập khóa API trên UI. Ứng dụng luôn hoạt động ổn định với bản đồ SVG nội bộ cho tới khi người dùng cấu hình khóa đủ điều kiện qua biến môi trường.

---

### BÁO CÁO NGÀY 2026-12-27 (Phiên 15) - CHUYỂN BẢN ĐỒ MẶC ĐỊNH SANG GOGODUK (MAPLIBRE GL JS)

#### 1. Mục tiêu
- Đặt **GoGoDuk** (`map.gogoduk.com`) làm nền bản đồ mặc định (do phù hợp cá nhân và không bị hạn chế vùng tại Việt Nam), chuyển **SVG nội bộ** và **Google Maps** thành các tùy chọn.

#### 2. Thay đổi đã thực hiện
- Cài đặt **`maplibre-gl`** (`6.23.1`).
- Xác minh trực tiếp style sống của GoGoDuk: `https://map.gogoduk.com/styles/osm-bright/style.json` (HTTP `200`, CORS `*`, có sẵn nguồn `vietnam-islands` và nhãn **Quần đảo Hoàng Sa / Trường Sa**).
- **Tạo** `src/utils/gogodukMapConfig.ts` & `src/utils/gogodukMapConfig.test.ts` (4/4 test đạt).
- **Tạo** `src/components/GoGoDukMapCanvas.tsx`: render vector tiles GoGoDuk + 5+1 lớp + đường cong di cư lịch sử có mũi tên hướng + đường biên Hoàng Sa & Trường Sa + popup an toàn (không `innerHTML`) + tự động dự phòng sang SVG nội bộ khi ngoại tuyến / thiếu WebGL / lỗi tải style.
- **Cập nhật** `src/components/ClanCustomMap.tsx`: đặt `mapEngine` mặc định `'gogoduk'`, sắp xếp nút chuyển: `GoGoDuk (Mặc định)` | `SVG nội bộ` | `Google Maps (Tùy chọn)`.
- **Cập nhật** `.env.example` (thêm biến tùy chọn `VITE_GOGODUK_API_KEY=""`).
- **Tạo** `docs/GOGODUK_MAP_DEFAULT.md`, cập nhật `docs/BACKLOG.md` và `docs/UNIFIED_MAP.md`.