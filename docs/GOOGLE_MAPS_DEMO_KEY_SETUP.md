# Tích hợp Google Maps (Demo Key) cho Bản đồ Gia phả 5 Lớp

Tài liệu này ghi lại kiến trúc, cách cấu hình **Google Maps Platform Demo Key** (`https://developers.google.com/maps/demo-key?hl=vi`), chính sách tuân thủ, và cơ chế dự phòng ngoại tuyến cho phân hệ **Bản đồ Gia phả Địa lý 5 lớp + Di sản Từ đường**.

## 1. Kiến trúc triển khai

Bản đồ mặc định trong `ClanCustomMap.tsx` (`mapEngine = 'google_maps'`) sử dụng SDK chính thức **`@vis.gl/react-google-maps`** với cơ chế dự phòng an toàn về bản đồ **SVG Việt Nam nội bộ** (có đầy đủ bờ biển sát thực tế, **Quần đảo Hoàng Sa – TP. Đà Nẵng** và **Quần đảo Trường Sa – Tỉnh Khánh Hòa**).

- **Component bản đồ chính**: `src/components/GoogleMapsInteractiveCanvas.tsx`
- **Cấu hình & hàm thuần (có unit test)**: `src/utils/googleMapsConfig.ts` & `src/utils/googleMapsConfig.test.ts`
- **Tích hợp trong hệ thống**: `src/components/ClanCustomMap.tsx`
- **Bản đồ dự phòng nội bộ**: SVG địa lý chuẩn trong `src/utils/clanMapUtils.ts` + `ClanCustomMap.tsx`
- **Biểu mẫu/KML bổ trợ**: `src/components/GoogleMyMapsPanel.tsx` (chỉ để xuất/nhập KML, không làm CSDL chính)

### Nguyên tắc Zero-Legacy & Tuân thủ kỹ thuật
- Dùng **`@vis.gl/react-google-maps`** (`APIProvider`, `Map` được alias thành `GoogleMap`, `AdvancedMarker`, `InfoWindow`, `useAdvancedMarkerRef`, `useMap`, `useApiLoadingStatus`).
- **Không** dùng API cũ đã ngừng hỗ trợ (`google.maps.Marker`, `DirectionsService`, `DirectionsRenderer`, `PlacesService`, `AutocompleteService`).
- Khai báo `mapId="DEMO_MAP_ID"` (bắt buộc cho `AdvancedMarker`), `language="vi"`, `region="VN"`, và `internalUsageAttributionIds={["gmp_mcp_codeassist_v1_aistudio"]}`.
- Dùng `google.maps.Polyline` và `google.maps.Polygon` qua `useRef` để vẽ tuyến di cư lịch sử (Lớp 4) và đường biên quần đảo Hoàng Sa / Trường Sa.
- **Không** nhúng cứng khóa API trong mã nguồn và **không** tạo ô nhập khóa API trên giao diện người dùng.

## 2. Hỗ trợ 5+1 lớp dữ liệu & bảo vệ quyền riêng tư

| Lớp | Ký hiệu | Màu | Ghi chú bảo mật |
|---|---|---|---|
| Lớp 1 · Quê quán tổ tiên | `▲ [Q]` | `#B45309` | Dùng tọa độ dùng chung với bản đồ SVG |
| Lớp 2 · Nơi sinh | `● [N]` | `#0D9488` | Tôn trọng `fieldPrivacy.birthDate` |
| Lớp 3 · Nơi cư trú & công tác | `● [S/C]` | `#1D4ED8` | Làm mờ tọa độ (`province_approx`/`ward_approx`) với người chưa được cấp quyền; **không** lộ GPS nhà riêng |
| Lớp 4 · Nơi di cư lịch sử | `⇢ [D]` | `#7C3AED` | Đường cong `Polyline` có mũi tên chỉ hướng lịch sử (không suy diễn chặng thiếu dữ liệu) |
| Lớp 5 · Nơi an táng / Mộ phần | `◆ [M]` (`★` Liệt sĩ) | `#4B5563` | Giữ nguyên quyền riêng tư mộ phần & ảnh bia mộ |
| Di sản · Nhà thờ họ / Từ đường | `■ [T]` | `#991B1B` | Bật/tắt độc lập trên bản đồ |

Ngoài 5+1 lớp gia phả, bản đồ luôn hiển thị **Quần đảo Hoàng Sa (TP. Đà Nẵng · Việt Nam)** và **Quần đảo Trường Sa (Tỉnh Khánh Hòa · Việt Nam)** cùng các đảo tiêu biểu từ cùng một nguồn tọa độ (`HOANG_SA_BOUNDARY_COORDS`, `TRUONG_SA_BOUNDARY_COORDS` trong `src/utils/clanMapUtils.ts`).

## 3. Tính năng giao diện Google Maps
- Chuyển đổi nền bản đồ: **Đường phố (`roadmap`)**, **Địa hình (`terrain`)**, **Vệ tinh + Tên (`hybrid`)**, **Vệ tinh (`satellite`)**.
- Nút **Vừa điểm lọc (`fitBounds`)** và **Toàn cảnh VN** (đưa góc nhìn về đất liền Việt Nam + Biển Đông).
- Chế độ **chấm tọa độ trực tiếp trên bản đồ** (`pickOnMapMode`) đồng bộ với biểu mẫu `SmartLocationWizard`.
- Pop-up `InfoWindow` neo vào `AdvancedMarker` qua `useAdvancedMarkerRef`, đồng bộ với bảng chi tiết bên phải.
- Nút **SVG nội bộ** cho phép chuyển đổi tức thì giữa Google Maps và bản đồ SVG ngoại tuyến.

## 4. Cấu hình Google Maps Demo Key (`VITE_GOOGLE_MAPS_API_KEY`)

Theo trang chính thức: https://developers.google.com/maps/demo-key?hl=vi

1. **Giới hạn của Demo Key**:
   - Chỉ dành cho **học tập / nguyên mẫu / kiểm thử** (không dùng cho sản xuất thương mại).
   - Không yêu cầu thẻ thanh toán (tài khoản Google cá nhân `@gmail.com` đủ điều kiện).
   - Hạn mức khoảng **~100 lượt gọi/ngày** cho mỗi API hỗ trợ; khi vượt hạn mức sẽ tự dừng mà không phát sinh phí.
2. **Cách bật trong dự án**:
   - Thêm biến môi trường vào `.env` (local) hoặc bảng **Secrets** của môi trường triển khai:
     ```env
     VITE_GOOGLE_MAPS_API_KEY="AIza..."
     ```
   - Không commit khóa thật vào git. Tệp `.env.example` chỉ giữ giá trị rỗng `""`.
3. **Khuyến nghị bảo mật khóa**:
   - Giới hạn **HTTP referrer** theo đúng domain của ứng dụng và giới hạn **API restriction** chỉ cho **Maps JavaScript API**.
   - Xem hướng dẫn chính thức: https://developers.google.com/maps/api-security-best-practices?utm_campaign=gmp_mcp_codeassist_v1_aistudio

## 5. Lưu ý quan trọng về hạn chế lãnh thổ (Prohibited Territories)

Theo kiểm tra điều khoản **Google Maps Platform Prohibited Territories**:
- Hiện Google Maps Platform **giới hạn cấp khóa và dịch vụ tại Việt Nam** (cùng một số vùng lãnh thổ bị cấm khác).
- Khi kiểm tra tự động trên AI Studio, hệ thống trả về trạng thái không đủ điều kiện cấp Demo Key tự động từ vùng này (`eligibility_status: 3`).
- Chi tiết điều khoản: https://cloud.google.com/maps-platform/terms/maps-prohibited-territories?utm_campaign=gmp_mcp_codeassist_v1_aistudio
- Điều khoản chung: https://cloud.google.com/maps-platform/terms?utm_campaign=gmp_mcp_codeassist_v1_aistudio

**Vì lý do trên**, hệ thống luôn giữ **cơ chế tự động chuyển sang bản đồ SVG Việt Nam nội bộ** (có Hoàng Sa & Trường Sa) trong mọi trường hợp sau:
1. Chưa cấu hình `VITE_GOOGLE_MAPS_API_KEY` (hoặc giá trị rỗng/placeholder).
2. Thiết bị đang ngoại tuyến (`isOffline`).
3. Khóa bị từ chối xác thực (`gm_authFailure`), bị giới hạn vùng/referrer, hoặc đã hết hạn mức ~100 lượt/ngày.

Điều này đảm bảo người dùng luôn thấy bản đồ đẹp, đầy đủ 5+1 lớp và không bị màn hình xám lỗi.
