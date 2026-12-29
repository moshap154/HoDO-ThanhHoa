# Bản đồ mặc định GoGoDuk (MapLibre GL JS) & Các nền tùy chọn

Cập nhật ngày **2026-12-27**: theo yêu cầu chủ dự án, **GoGoDuk** (`map.gogoduk.com`) trở thành nền bản đồ mặc định cho phân hệ **Bản đồ Gia phả Địa lý 5 lớp + Di sản Từ đường**. Hai nền còn lại (**SVG nội bộ** và **Google Maps**) được giữ làm tùy chọn chuyển đổi.

## 1. Kiến trúc & tệp mã nguồn
- **Component mặc định**: `src/components/GoGoDukMapCanvas.tsx` (dùng `maplibre-gl` `^6.23.1`)
- **Cấu hình & hàm thuần**: `src/utils/gogodukMapConfig.ts` (được kiểm thử bởi `src/utils/gogodukMapConfig.test.ts`)
- **Điều phối chuyển nền**: `src/components/ClanCustomMap.tsx` (`mapEngine`: `'gogoduk'` mặc định | `'svg_vietnam'` | `'google_maps'`)
- **Nền tùy chọn**:
  - `SVG nội bộ`: hoạt động ngoại tuyến hoàn toàn, dùng tọa độ chuẩn Việt Nam + Hoàng Sa & Trường Sa.
  - `Google Maps (Tùy chọn)`: `src/components/GoogleMapsInteractiveCanvas.tsx` (xem thêm `docs/GOOGLE_MAPS_DEMO_KEY_SETUP.md`).
  - `Google My Maps & KML`: tab bổ trợ nhập/xuất KML, **không** dùng làm cơ sở dữ liệu chính.

## 2. Nguồn tile GoGoDuk đã xác minh trực tiếp
- **Style JSON**: `https://map.gogoduk.com/styles/osm-bright/style.json` (CORS `*`, Cloudflare CDN).
- **Vector tiles Việt Nam**: `https://map.gogoduk.com/tiles/{z}/{x}/{y}.pbf` (không cần API key để hiển thị bản đồ nền).
- **Fonts/Glyphs**: `https://map.gogoduk.com/fonts/{fontstack}/{range}.pbf`.
- **Biển đảo Việt Nam**: Style của GoGoDuk có sẵn nguồn `vietnam-islands` và `vietnam-islands-labels` bao gồm **Quần đảo Hoàng Sa** và **Quần đảo Trường Sa**. Hệ thống đồng thời phủ thêm đường biên nét đứt và nhãn hành chính `(TP. Đà Nẵng · Việt Nam)` / `(Tỉnh Khánh Hòa · Việt Nam)` từ hằng số dùng chung (`HOANG_SA_BOUNDARY_COORDS`, `TRUONG_SA_BOUNDARY_COORDS`).
- **Tùy chọn REST API (`VITE_GOGODUK_API_KEY`)**: chỉ cần khi mở rộng tính năng gọi `/v1/suggest`, `/v1/reverse`, `/v1/directions` (gói miễn phí 500 req Live/ngày + 200 Sandbox/ngày). Không gửi địa chỉ nhạy cảm của thành viên đang sống lên API ngoài khi chưa được đồng ý.

## 3. Tính năng 5+1 lớp & bảo vệ quyền riêng tư
- Đầy đủ **5 lớp gia phả + 1 lớp Từ đường** với biểu tượng đồng nhất: `▲ [Q]`, `● [N]`, `● [S/C]`, `⇢ [D]`, `◆ [M]` (`★` Liệt sĩ), `■ [T]`.
- Tuyến di cư lịch sử (Lớp 4) vẽ bằng GeoJSON `LineString` cong có mũi tên chỉ hướng, bấm chọn để xem chi tiết.
- Popup xây dựng bằng DOM API (`textContent`), không dùng `innerHTML`.
- Nút **Vừa điểm lọc (`fitBounds`)**, **Toàn cảnh VN**, **Chuyển SVG**, hỗ trợ chế độ chấm tọa độ trên bản đồ (`pickOnMapMode`).
- Tự động dự phòng sang **bản đồ SVG Việt Nam nội bộ** khi: ngoại tuyến (`isOffline`), trình duyệt không hỗ trợ WebGL, hoặc style tile GoGoDuk không tải được sau 10 giây / lỗi khởi tạo.
