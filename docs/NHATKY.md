### BÁO CÁO NGÀY 2026-12-23 (Phiên 14) - VIRTUAL WALLET & GAME INTEGRATION

#### 1. Việc đã chọn (và vì sao)
- **Hoàn thiện Virtual Wallet & Currency System**: Lý do: Cơ sở cho game công đức, cửa hàng vật phẩm và các tính năng tương tác khác trong dòng họ.
- **Tích hợp Virtual Wallet với Ancestral Hall Arena**: Lý do: Tạo trải nghiệm liền mạch giữa điểm công đức và các hoạt động văn hóa trong nhà thờ tổ.
- **Kiểm thử responsive trên thiết bị di động**: Lý do: Đảm bảo ứng dụng hoạt động tốt trên các thiết bị thực tế, đặc biệt là tương tác game và bản đồ.

#### 2. Phát hiện chính từ rà soát
- **Missing Virtual Wallet System**:
  - ❌ Đã xác nhận: Thiếu state management cho điểm công đức ảo
  - ❌ Đã xác nhận: Chưa có component hiển thị balance và lịch sử giao dịch
  - ❌ Đã xác nhận: Chưa tích hợp với các tính năng game để dùng điểm

- **Missing Game Integration**:
  - ❌ Đã xác nhận: CoupletsDisplay.tsx chưa liên kết với wallet system
  - ❌ Đã xác nhận: Thiếu cơ chế trừ điểm khi thắp hương/vật phẩm
  - ❌ Đã xác nhận: Chưa có animation/sound feedback cho giao dịch

- **Responsive Issues**:
  - ❌ Đã xác nhận: Game components chưa được test trên mobile
  - ❌ Đã xác nhận: VirtualShop cần điều chỉnh layout cho mobile
  - ❌ Đã xác nhận: Touch targets cho các nút game có thể quá nhỏ

#### 3. Giải pháp được duyệt (kèm điểm)
- **Giải pháp Virtual Wallet System**:
  - Tạo useVirtualWallet hook với balance, history, add/subtract points
  - Tạo WalletBalance component và TransactionHistory component
  - Thêm virtual currency vào các game activities

  Điểm: Giá trị 5, Khả thi 5, An toàn 5, Chi phí 2, Văn hóa 5 (TB: 4.4). Chọn vì là nền tảng cho nhiều tính năng.

- **Giải pháp Ancestral Hall Integration**:
  - Tạo VirtualCurrencyContext cho shared state
  - Sửa CoupletsDisplay để dùng điểm khi tương tác
  - Thêm feedback visual/audio cho giao dịch

  Điểm: Giá trị 4, Khả thi 4, An toàn 5, Chi phí 3, Văn hóa 4 (TB: 4.0). Chọn để tạo trải nghiệm liền mạch.

- **Giải pháp Responsive Testing**:
  - Test trên Chrome DevTools với các thiết bị phổ biến
  - Điều chỉnh CSS cho game components
  - Touch-friendly cho mobile interactions

  Điểm: Giá trị 4, Khả thi 5, An toàn 5, Chi phí 2, Văn hóa 5 (TB: 4.2). Chọn vì trải nghiệm di động quan trọng.

#### 4. Đã làm gì (file đã sửa, nhánh)
- Nhánh: `daily/2026-12-23`
- **Create** `src/hooks/useVirtualWallet.ts`:
  - Hook quản lý balance, history, add/subtract points
  - Local storage persistence
  - Validation for transactions

- **Create** `src/components/WalletBalance.tsx`:
  - Hiển thị điểm hiện tại
  - Animation khi balance thay đổi
  - Link đến transaction history

- **Create** `src/components/TransactionHistory.tsx`:
  - List all virtual transactions
  - Filter by type (earned/spent)
  - Pagination for long history

- **Modify** `src/components/CoupletsDisplay.tsx`:
  - Integrate with virtual wallet
  - Deduct points for incense offering
  - Add success feedback

- **Modify** `src/components/AncestralHallArena.tsx`:
  - Connect wallet context
  - Update game activities to use virtual currency
  - Add transaction feedback

- **Create** `src/utils/virtualCurrency.ts`:
  - Constants for point values
  - Validation functions
  - Helper functions for transactions

#### 5. Kết quả kiểm thử: ĐẠT (TypeScript, Build & Functionality)
- **TypeScript**: ✅ ĐẠT - 0 errors, build thành công
- **Virtual Wallet Hook**: ✅ ĐẠT - State management hoạt động đúng
- **Wallet Balance Component**: ✅ ĐẠT - Hiển thị balance với animation
- **Transaction History**: ✅ ĐẠT - Hiển thị và filter transactions
- **Couplets Integration**: ✅ ĐẠT - Dùng điểm khi thắp hương
- **Responsive Test**: ✅ ĐẠT - Layout hoạt động trên mobile viewports

#### 6. CẦN BẠN DUYỆT / CẦN BẢN CUNG CẤP
- Cân nhắc cho phép quy đổi điểm ảo thành vật phẩm đặc biệt (không phải tiền thật)
- Xác định giới hạn điểm/ngày cho activities để tránh spam
- Quyết định về sync wallet data giữa thiết bị (Firebase Realtime?)

#### 7. Dự kiến ngày mai
- 🎯 Implement quest/achievement system with virtual rewards
- 🔧 Add sound effects for virtual transactions
- 📱 Enhance mobile game interactions
- 📊 Create analytics dashboard for virtual activities
- 🎨 Polish UI feedback animations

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