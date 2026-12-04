# YÊU CẦU SẢN PHẨM — GIA PHẢ SỐ DÒNG HỌ ĐỖ TỰ HUY

## 1. Mục đích và cách dùng

Tài liệu này lưu các yêu cầu sản phẩm đã biết, các mặc định an toàn tạm thời và những quyết định còn thiếu. Mỗi phiên làm việc phải đọc tài liệu này cùng `docs/MASTER_PROMPT.md`, `docs/BACKLOG.md`, nhật ký hiện có và trạng thái git. Khi có quyết định mới từ chủ dự án, cập nhật tài liệu này để không hỏi lại cùng một việc.

Chủ dự án đã ủy quyền cho Claude chủ động tiếp tục phát triển và kiểm thử local cho đến khi sản phẩm đạt tiêu chí ổn định được ghi trong `docs/MASTER_PROMPT.md`. Không yêu cầu chủ dự án thao tác code hoặc xác nhận lặp lại các lựa chọn kỹ thuật thông thường, an toàn và có thể đảo ngược. Báo cáo tiến độ trong repo; chỉ yêu cầu quyết định khi một ranh giới an toàn bên dưới thực sự chặn phần việc đó.

## 2. Yêu cầu đã biết

- Sản phẩm là nền tảng gia phả số dòng họ Đỗ Tự Huy tại Thanh Hóa.
- Các phân hệ mục tiêu: phả đồ/hồ sơ/quan hệ gia phả; tư liệu và sự kiện; bản đồ, thông tin mồ mả và chỉ đường; thông tin người đang sống/đang công tác; đề xuất chỉnh sửa có kiểm duyệt; tưởng niệm/quỹ; trải nghiệm tương tác khuôn viên nhà thờ họ.
- Các tương tác game mong muốn gồm câu đối có thông tin, thắp hương, công đức, cửa hàng vật phẩm, ví cá nhân và QR công đức online.
- Thứ tự ưu tiên: dữ liệu chính xác và an toàn; trang nghiêm, đúng văn hóa; hoàn thiện tính năng; sau đó tối ưu.
- Thông tin công nghệ trong repo là định hướng để kiểm tra, không phải cam kết về tính năng đã hoàn thành. Trạng thái thực tế phải xác minh từ mã nguồn và test.

## 3. Quyền tự chủ đã được ủy quyền

Claude được tự chủ:
- Chọn thứ tự và chia nhỏ các việc theo backlog; sửa lỗi, triển khai tính năng đã mô tả, cải thiện khả năng truy cập, kiểm thử và tài liệu trong phạm vi repo.
- Chọn giải pháp kỹ thuật thông thường, nhỏ, dễ đảo ngược và phù hợp kiến trúc hiện tại mà không hỏi lại.
- Tạo/điều chỉnh test, chạy lint/typecheck/test/build và ứng dụng local; sửa lỗi phát hiện được trong phạm vi an toàn.
- Dùng dữ liệu giả/đã khử định danh cho phát triển, kiểm thử, ví dụ và log.
- Tiếp tục các phần không bị chặn nếu một quyết định nhạy cảm còn thiếu; ghi rõ phần bị tạm hoãn và dùng mặc định an toàn.
- Chia việc lớn hơn giới hạn mỗi phiên/ngày thành các bước nhỏ kế tiếp nhau, không cần xin ngoại lệ chỉ vì cần thêm bước.
- Thực hiện cấu hình cron GitHub Actions và triển khai sản phẩm qua GitHub trong phạm vi repo này theo workflow hiện có/được kiểm thử. Nếu lịch phù hợp đã tồn tại, không tạo lịch trùng.

Không cần hỏi lại về quyết định đã được ghi trong tài liệu này. Nếu một yêu cầu mới mâu thuẫn với yêu cầu cũ, ghi nhận mâu thuẫn và dùng lựa chọn an toàn hơn cho phần không bị chặn; chỉ hỏi khi không thể tiến hành an toàn.

## 4. Ranh giới cần dừng phần việc liên quan

Các mục sau chưa được ủy quyền tự quyết. Dừng đúng phần bị ảnh hưởng, ghi câu hỏi cụ thể vào backlog và tiếp tục phần độc lập an toàn:

- Dùng dữ liệu cá nhân thật, bí mật hoặc gửi dữ liệu nhạy cảm ra dịch vụ bên ngoài.
- Công khai dữ liệu người đang sống, địa chỉ/liên hệ, hay tọa độ chính xác mồ mả; thay đổi đối tượng/nhóm được quyền xem dữ liệu đó.
- Khẳng định dữ kiện gia phả hoặc nội dung câu đối, chữ Hán, phiên âm, tên húy, nghi thức chưa có nguồn xác nhận. Nội dung này phải để nháp/ẩn và ghi `CẦN TRƯỞNG TỘC XÁC NHẬN`.
- Chọn nhà cung cấp thanh toán, tài khoản nhận tiền, xử lý tiền thật, bật luồng quyên góp/QR thật, xác nhận đối soát hoặc cho phép quy đổi điểm ảo thành tiền.
- Sửa hoặc triển khai bất kỳ thay đổi nào đối với `firestore.rules`.
- Xóa/chuyển đổi dữ liệu thật hoặc thực hiện thao tác khó khôi phục.
- Mở rộng GitHub Actions permissions, thay đổi/công bố secrets, force-push, xóa nhánh/tag/release hoặc tác động sang repo/tổ chức khác. Ủy quyền GitHub không bao gồm các thao tác này.
- Triển khai ứng dụng tới môi trường production có dữ liệu thật hoặc dịch vụ thanh toán thật; triển khai GitHub Pages/preview không xử lý dữ liệu thật được phép trong phạm vi ủy quyền ở mục 3.

Các cổng dừng này không ngăn phát triển mô phỏng/local bằng dữ liệu giả, xây UI ở trạng thái tắt/nháp, kiểm thử adapter giả lập, hoặc củng cố bảo mật ứng dụng mà không sửa Firestore Rules hay làm lộ dữ liệu.

## 5. Mặc định an toàn khi yêu cầu còn thiếu

- Người dùng/nhóm quyền: chưa xác định đầy đủ. Không cấp quyền mới; dữ liệu nhạy cảm mặc định không hiển thị công khai.
- Dữ liệu người sống và mồ mả chính xác: mặc định ẩn; phát triển bằng dữ liệu tổng hợp, không đưa dữ liệu thật vào fixture/log.
- Nội dung gia phả/văn hóa: không bịa; nội dung chưa xác minh để nháp/ẩn với nhãn `CẦN TRƯỞNG TỘC XÁC NHẬN`.
- Tiền thật và QR nhận tiền: mặc định tắt, không tích hợp hoặc tự chọn nhà cung cấp/tài khoản; không tạo giao dịch thật.
- Ví/điểm/vật phẩm: chỉ là mô phỏng/giá trị ảo; không quy đổi hoặc gắn với thanh toán thật.
- Thiết bị ưu tiên: chưa có quyết định; giữ trải nghiệm responsive và tiếp tục kiểm tra trên các kích thước/thiết bị mà môi trường local hỗ trợ.
- Ngôn ngữ: tiếng Việt là mặc định đang thể hiện trong sản phẩm; không suy diễn yêu cầu ngôn ngữ khác.
- Phát hành: GitHub Actions, cron và triển khai preview/GitHub được ủy quyền như mục 3; production có dữ liệu thật, thanh toán thật và thao tác vượt ranh giới mục 4 chưa được ủy quyền.

## 6. Điều kiện “ổn định, đã kiểm thử”

Không tự tuyên bố sản phẩm hoàn tất chỉ vì hết một lượt sửa. Đích ổn định được đánh giá theo từng mốc, với bằng chứng trong nhật ký:

1. Các việc P1 hiện có trong `docs/BACKLOG.md` được xử lý hoặc có lý do rõ ràng vì sao bị chặn; các lỗi bảo mật đã xác nhận được khắc phục hoặc cô lập an toàn.
2. Các luồng trong phạm vi mốc có tiêu chí chấp nhận và test phù hợp; không dùng test giả lập để tuyên bố đã xác minh tích hợp bên ngoài.
3. Typecheck/lint, test và production build hiện có chạy thành công; test mới được thêm cho hành vi trọng yếu. Nếu lệnh hoặc môi trường chưa có, ghi rõ và bổ sung khi có thể.
4. Luồng đăng nhập/phân quyền, dữ liệu người sống, vị trí mồ mả, tiền/QR/ví và nội dung văn hóa được rà soát theo phạm vi áp dụng; không có lỗi chặn chưa xử lý.
5. Ứng dụng được chạy local và kiểm tra đường đi chính cùng các trạng thái lỗi/trống/quyền bị từ chối trên giao diện nếu môi trường hỗ trợ. Không khẳng định đã kiểm tra trình duyệt/thiết bị nếu chưa thực sự chạy.
6. Diff sạch, không vô tình đưa bí mật/dữ liệu thật vào thay đổi; backlog và nhật ký phản ánh đúng kết quả.

Đạt các điều kiện này chỉ có nghĩa là mốc local đã kiểm chứng trong giới hạn ghi nhận; không đồng nghĩa đã được chủ dự án duyệt nội dung văn hóa, tích hợp tiền thật, kiểm thử người dùng thực tế, triển khai production có dữ liệu thật hay các hành động ngoài phạm vi ủy quyền.

## 7. Quyết định còn mở — không được tự suy đoán

Các điểm này cần câu trả lời trước khi bật tính năng tương ứng; không chặn công việc độc lập:
- Ma trận vai trò cụ thể cho dữ liệu người đang sống và vị trí mồ mả; người có thẩm quyền phê duyệt quyền truy cập.
- Người/nhóm xác minh dữ liệu gia phả, câu đối, chữ Hán, tên húy, nghi lễ và nguồn tư liệu được chấp thuận.
- Có triển khai công đức/QR thật hay không; đơn vị nhận tiền, phương thức, tài khoản, quy trình đối soát và người có thẩm quyền xác nhận.
- Chính sách ví/điểm ảo và cửa hàng; hiện mặc định không quy đổi.
- Thiết bị/nhóm người dùng ưu tiên và tiêu chí phát hành cho người dùng thực.
- Có cho phép dùng dịch vụ AI bên ngoài với tài liệu gia phả hay không; mặc định không gửi dữ liệu thật/nhạy cảm.

## 8. Cập nhật quyết định

2026-12-02 — Chủ dự án xác nhận cho phép bỏ qua các hạn chế trước đó đối với triển khai GitHub và tạo cron. Phạm vi: cấu hình/chỉnh cron GitHub Actions, push nhánh làm việc, tạo Pull Request và triển khai sản phẩm qua GitHub trong repo này theo quy trình đã kiểm thử; không push thẳng lên `main` hoặc tự merge. Workflow `.github/workflows/daily-bot.yml` hiện đã có lịch `0 23 * * *` UTC hằng ngày và `workflow_dispatch`, nên không tạo lịch trùng nếu lịch đó đáp ứng yêu cầu. Ủy quyền này không bao gồm force-push, xóa refs, sửa secrets hoặc mở rộng permissions, tác động repo/tổ chức khác, xử lý dữ liệu thật/tiền thật hay deploy production có dữ liệu nhạy cảm/thanh toán thật.

Khi chủ dự án đưa thêm yêu cầu, ghi ngày và quyết định vào phần phù hợp; không lưu bí mật hoặc dữ liệu cá nhân vào đây. Khi một quyết định đã được thay thế, đánh dấu rõ trạng thái cũ thay vì âm thầm xóa lịch sử. Mặc định tạm thời chỉ được nâng thành quyết định chính thức khi có chỉ thị rõ ràng từ chủ dự án.
