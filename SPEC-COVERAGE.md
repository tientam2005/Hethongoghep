# Đối chiếu đặc tả và FE

| Đặc tả | Màn hình / hành vi FE |
| --- | --- |
| UC1.1–1.5 | Đăng ký, đăng nhập/đăng xuất, kích hoạt một lần trong 24h, gửi lại và vô hiệu liên kết cũ; trạng thái chờ kích hoạt/khóa. Hộp mail mẫu thay email thật. |
| UC1.6–1.7 | Đổi mật khẩu, quên/đặt lại qua token mẫu; version phiên đăng nhập thay đổi, kiểm tra mật khẩu hiện tại và xác nhận. |
| UC2.1–2.2 | Hồ sơ cá nhân: tên, giới tính, liên hệ, đặc điểm sinh hoạt. Email đăng nhập không sửa. |
| UC3.1–3.4 | Tạo hai loại nhu cầu bằng biểu mẫu tương ứng; danh sách/trạng thái; chỉnh sửa giữ nguyên loại và nhóm; đóng/xóa có xác nhận, hủy kết nối chưa hoàn tất. |
| UC4.1–4.2 | Chọn nhu cầu đối chiếu, tìm tiêu đề/mô tả, nhu cầu khác loại đang mở; lọc đồng thời khu vực/tiền/ngày/sinh hoạt, OR nhiều khu vực. |
| UC4.3 | Chi tiết và đối chiếu từng tiêu chí: Phù hợp, Khác biệt, Chưa đủ thông tin. |
| UC4.4 / BR-02 | Lọc giới tính/khu vực/ngân sách/ngày. Xếp hạng theo số tiêu chí khớp trên tiêu chí có dữ liệu, ngang trọng số; không hiện phần trăm; bằng điểm ưu tiên mới nhất. |
| UC5.1–5.4 | Gửi xác nhận cặp nhu cầu, chống cặp trùng hai chiều, nhận/gửi, chấp nhận/từ chối, người gửi hủy yêu cầu chờ; hết hạn sau 7 ngày. |
| UC5.5 / BR-03,08,09 | Xác nhận riêng từng người. Kiểm tra nhóm hiện có, tạo/thêm vào nhóm, đóng nhu cầu tìm chỗ, giảm số chỗ đúng một lần; hủy các kết nối chưa hoàn tất của nhu cầu vừa đóng. |
| UC5.6 / BR-04 | Tin nhắn văn bản, lịch sử, trạng thái gửi/đọc và thông báo. Kết nối hoàn tất vẫn nhắn; đã hủy chỉ xem lịch sử. |
| UC6.1 / BR-10–12 | Thành viên ngang hàng, một nhóm tại một thời điểm; rời nhóm có xác nhận và kiểm tra khoản phải trả/đang nhận; lưu lịch sử, công việc chưa xong chuyển Chờ phân công; nhóm rỗng lưu trữ. |
| UC6.2–6.3 | Xem/tạo nội quy và thông báo; chỉ người tạo sửa/xóa. |
| UC6.4.1–6.4.4 / BR-11 | Tạo/sửa/xóa chi phí; giữ người tạo là người nhận tiền; tổng phân bổ = tổng tiền, nguyên dương, ngày không sau hiện tại, thành viên hiện tại; khóa sửa/xóa khi đã phát sinh thanh toán theo BR-11. |
| UC6.4.5–6.4.6 | Người chịu chi báo thanh toán; người nhận xác nhận hoặc trả lại Chưa thanh toán; phần tự chịu hoàn tất; lịch sử thao tác. |
| UC6.5 | Tạo/phân công công việc, ngày và ghi chú. Người tạo sửa thông tin/xóa; chỉ người được phân công mới được cập nhật tiến độ công việc. |
| UC7.1–7.2 | Admin xem tài khoản không hiển thị mật khẩu, khóa với lý do/xác nhận, mở khóa khôi phục trạng thái trước khóa và không tự kích hoạt. |
| UC8.1–8.2 | Admin xem bài và ẩn với lý do, đóng nhu cầu/hủy kết nối chưa hoàn tất, giữ lịch sử/nhóm. |
| UC9.1–9.2 | Báo cáo bài/tài khoản, chống báo cáo chờ trùng; admin kết luận có/không vi phạm, thực hiện ẩn/khóa trước khi lưu kết quả xử lý. |
| NFR03–04 | Trường bắt buộc có dấu *, lỗi tại trường với HTML validation và lỗi nghiệp vụ trong biểu mẫu; giữ dữ liệu khi lỗi; lưu và đọc lại localStorage. |
| NFR01–02 | Chỉ mô phỏng FE. API server phải thực thi bảo mật/quyền, transaction và idempotency trong hệ thống thật. |

## Giao diện

Giao diện khách chưa đăng nhập giới thiệu quy trình và đường dẫn đăng ký/đăng nhập. Không công khai danh sách nhu cầu khi chưa đăng nhập, theo điều kiện tiên quyết UC4. Giao diện đã đăng nhập có điều hướng phù hợp; quản trị viên có không gian kiểm duyệt riêng. Không có vai trò trưởng nhóm (mô hình thành viên ngang hàng), không có nhãn xác thực khi chưa có quy trình xác thực tương ứng, không có nút xác nhận thay đối tác.
