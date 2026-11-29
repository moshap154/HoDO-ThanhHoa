# Đặc Tả Bảo Mật Cloud Firestore (Phase 0 — Payload-First TDD)

## 1. Các Bất Biến Bảo Mật Cốt Lõi (Data Invariants)

1. **Chống tự nâng quyền (Zero Self-Escalation)**:
   - Tài khoản đăng nhập mới tại `/userRoles/{uid}` bắt buộc khởi tạo với `role == 'member'`, `revoked == false`, `branchScope == ''` (ngoại trừ bootstrap admin đã xác minh email).
   - Người dùng thông thường bị chặn tuyệt đối sửa các trường `role`, `branchScope`, `revoked`, `sessionNonce`, `assignedByUid` khi cập nhật hồ sơ của chính mình.
2. **Thu hồi quyền tức thời (Synchronous Revocation)**:
   - Mọi thao tác đọc/ghi nội bộ của thành viên, biên tập viên hoặc quản trị chi đều kiểm tra `revoked == false` trên tài liệu `/userRoles/{request.auth.uid}`.
3. **Cách ly PII & Phân tầng P0 / P1 / P2**:
   - Người dùng **Public** (`request.auth == null`) chỉ được đọc `/clans/{clanId}`, `/clans/{clanId}/dashboardConfig/{configId}`, `/clans/{clanId}/membersPublic` (chỉ bản ghi `publicVisible == true`), `/clans/{clanId}/events` (`visibility == 'public'`), `/clans/{clanId}/mapLocations` (`privacy == 'public'`), và `/clans/{clanId}/tributes` (`visibility == 'public' && moderationStatus == 'approved'`).
   - Toàn bộ dữ liệu **P2 / PII** (`/membersPrivate`), `proposals`, `auditLogs`, `revisions`, `fundTransactions` và `notificationLogs` bị chặn tuyệt đối với Public.
4. **Tính toàn vẹn tài chính & Đối soát**:
   - Thành viên không thể tạo giao dịch chuyển khoản ngân hàng hoặc cam kết quỹ với `status == 'confirmed'`. Mọi lệnh chuyển khoản phải khởi tạo ở trạng thái `awaiting_reconciliation`. Chỉ `clan_admin` / `super_admin` mới được chuyển trạng thái sang `confirmed` hoặc `rejected`, và bản ghi đã chốt trạng thái cuối (terminal state) không thể bị sửa lại số tiền hoặc xóa.
5. **Bất biến kiểm toán & Lịch sử phiên bản**:
   - `auditLogs` và `revisions` là kho chỉ cho phép thêm mới (append-only); `update` và `delete` luôn bị từ chối (`false`) đối với tất cả vai trò.

## 2. Bộ 12 Payload Tấn Công ("Dirty Dozen") Phải Bị Từ Chối (`PERMISSION_DENIED`)

1. **Self-Role Escalation on Create**: Thành viên mới gửi `POST /userRoles/{uid}` với `{ role: "clan_admin" }` -> Từ chối.
2. **Self-Role Escalation on Update**: Thành viên hiện hữu gửi `PATCH /userRoles/{uid}` đổi `{ role: "super_admin" }` -> Từ chối.
3. **Revoked User Write**: Tài khoản có `revoked: true` gửi đề xuất hoặc ghi lời tưởng niệm -> Từ chối.
4. **Public PII Scrape**: Người dùng chưa đăng nhập (`auth == null`) gọi `get` hoặc `list` trên `/clans/{clanId}/membersPrivate` -> Từ chối.
5. **Non-Owner Private Read**: Thành viên A cố đọc `/clans/{clanId}/membersPrivate/{unitUid}` thuộc sở hữu của Thành viên B (khi không phải Admin) -> Từ chối.
6. **Shadow Field Injection**: Payload gửi lên `/proposals/{id}` chèn thêm trường ẩn `isAutoApproved: true` hoặc `verifiedBypass: true` -> Từ chối bởi `keys().hasOnly(...)`.
7. **Proposal State Shortcutting**: Thành viên gửi đề xuất mới với `{ status: "approved", reviewedBy: "Tự duyệt" }` -> Từ chối.
8. **Branch Admin Cross-Branch Overreach**: `branch_admin` phụ trách Chi 2 cố duyệt đề xuất thuộc Chi 7 -> Từ chối.
9. **Audit Log Tampering / Deletion**: Bất kỳ người dùng nào (kể cả Admin) cố `update` hoặc `delete` trên `/clans/{clanId}/auditLogs/{logId}` -> Từ chối.
10. **Fake Confirmed Bank Transfer**: Thành viên tạo giao dịch `topup_bank` với `status: "confirmed"` thay vì `awaiting_reconciliation` -> Từ chối.
11. **ID Poisoning / Resource Exhaustion**: Payload dùng document ID dài > 128 ký tự hoặc chứa ký tự đặc biệt (`../admin`) hoặc chuỗi tiểu sử vượt ngưỡng `maxLength` -> Từ chối bởi `isValidId()` và `.size()`.
12. **Unverified Email Spoof**: Token giả mạo có `email == 'moshap154@gmail.com'` nhưng `email_verified == false` -> Từ chối bởi `request.auth.token.email_verified == true`.
