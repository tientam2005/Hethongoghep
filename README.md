# Ở Cùng — Frontend đồ án Nguyễn Thị Tiến

Căn cứ: **BCC2_Nguyen_Thi_Tien_DacTa_Gon.docx**, phiên bản 5, bản cập nhật ngày 13/10/2026. Đề tài: Phân tích và thiết kế hỗ trợ tìm kiếm, kết nối và quản lý người ở ghép.

## Chạy mã nguồn

Không cần cài dependencies. Cần trình duyệt hiện đại và Python 3 (hoặc một static server hỗ trợ ES module).

```bash
npm start
```

Mở http://localhost:3000. Có thể dùng `python -m http.server 3000 --directory dist` trên Windows. Không mở index.html bằng file:// vì JavaScript dùng ES modules. HTTPS hoặc localhost được dùng cho Web Crypto.

```bash
npm run check
npm test
```

## Cấu trúc

- `dist/index.html`: entry HTML.
- `dist/styles.css`: hệ thống màu, giao diện responsive, minh họa không gian ở.
- `dist/app.js`: giao diện, điều hướng bằng hash, biểu mẫu, xác thực mô phỏng, thông báo.
- `dist/domain.js`: adapter dữ liệu mẫu, các quy tắc nghiệp vụ có thể kiểm tra độc lập.
- `tests/domain.test.mjs`: kiểm tra quy tắc quan trọng bằng Node test runner.
- `SPEC-COVERAGE.md`: đối chiếu Use Case với màn hình và giới hạn triển khai.

## Danh sách tài khoản kiểm thử (Test Accounts)

Tất cả các tài khoản sử dụng mật khẩu chung: **`Demo@123`**

### 1. Tài khoản FULL dữ liệu (Xem trọn vẹn sản phẩm & chức năng quản lý)
| Tên thành viên | Email | Vai trò & Dữ liệu có sẵn | Mục đích kiểm thử |
| --- | --- | --- | --- |
| **Nguyễn Hoài An** | `hoaian.dev@gmail.com` | **Thành viên nhóm** Nhà 40 Ngô Quyền, có bài đăng, có 4 nội quy, 3 công việc, 3 khoản chi phí chia tiền, tin nhắn với Huy | Test toàn diện chức năng **Nhóm ở ghép**: Quản lý nội quy, giao việc, tạo chi phí, chia tiền, xác nhận nhận tiền, chat |
| **Đặng Quốc Huy** | `quochuy.dut@gmail.com` | **Thành viên nhóm** Nhà 40 Ngô Quyền, có nhiệm vụ được giao, có khoản chi cần đóng tiền, tin nhắn với An | Test vai trò **Thành viên**: Xem nội quy, hoàn thành công việc, bấm "Báo đã thanh toán", trò chuyện nội bộ |
| **Nguyễn Thị Tiến** | `tien.nguyen@gmail.com` | Có bài đăng tìm phòng, có 1 yêu cầu kết nối chờ duyệt từ Linh, có cuộc trò chuyện chat trực tiếp với Mai | Test luồng **Kết nối & Nhắn tin**: Chấp nhận/từ chối kết nối, chat trao đổi trực tiếp, xác nhận ở cùng |

### 2. Tài khoản MỚI HOÀN TOÀN (Trắng dữ liệu để test luồng từ đầu)
| Tên thành viên | Email | Trạng thái dữ liệu | Mục đích kiểm thử |
| --- | --- | --- | --- |
| **Đỗ Minh Phương** | `minhphuong.due@gmail.com` | **Trắng dữ liệu 100%** (0 bài đăng, 0 kết nối, 0 nhóm, 0 tin nhắn) | Test trải nghiệm **Người dùng mới**: Đăng nhập lần đầu, khám phá Trang chủ, tạo bài đăng nhu cầu mới từ đầu, tìm kiếm và gửi yêu cầu kết nối |

### 3. Tài khoản Quản Trị Viên (Admin)
| Tên tài khoản | Email | Quyền hạn & Dữ liệu | Mục đích kiểm thử |
| --- | --- | --- | --- |
| **Ban Quản Trị** | `admin@ocung.vn` | Quyền Quản trị viên, có danh sách thành viên, toàn bộ bài đăng, và báo cáo vi phạm đang chờ xử lý | Test nghiệp vụ **Admin**: Khóa/mở khóa tài khoản, ẩn bài đăng vi phạm, tiếp nhận và xử lý báo cáo vi phạm |

## Thử luồng đầy đủ

1. Đăng nhập Tiến. Mở Kết nối → Đã nhận. Có yêu cầu mẫu từ Linh.
2. Chấp nhận. Cuộc trò chuyện mở; nhóm chưa được tạo.
3. Nhắn tin, xác nhận ở cùng. Hệ thống chờ Linh xác nhận.
4. Đổi tài khoản sang Linh → Kết nối → Đã gửi → Xác nhận ở cùng.
5. Nhóm hình thành, nhu cầu của Tiến đóng; nhu cầu của Linh còn cần 1 người.
6. Trong nhóm tạo nội quy, thông báo, phân công công việc.
7. Thêm khoản chi: chọn người nhận, chọn người chịu chi, nhập tổng tiền rồi Chia đều. Có thể phân bổ thủ công. Phần tự chịu của người nhận là Hoàn tất.
8. Đổi sang người phải trả → Đã thanh toán. Đổi sang người nhận → Đã nhận tiền hoặc Chưa nhận.
9. Thử rời nhóm trước khi khoản chi hoàn tất: bị chặn và thấy các khoản cần xử lý.
10. Báo cáo bài đăng/tài khoản từ chi tiết nhu cầu. Đổi sang admin, xem và xử lý báo cáo.
11. Đăng ký tài khoản mới. Mở Hộp mail mẫu, mở liên kết kích hoạt. Sau đó đăng nhập.

## Phạm vi FE và điểm nối backend

Đây là **frontend chạy thử đầy đủ các màn hình và luồng với adapter local**. Không có backend thật, email thật, WebSocket hay thanh toán qua cổng ngân hàng. Chi phí chung là ghi nhận đã trả và xác nhận đã nhận theo đặc tả; không phải chức năng tích hợp cổng thanh toán.

Mật khẩu demo được băm SHA-256 qua Web Crypto để tránh lưu trực tiếp; đây không thay thế password hashing phía server (Argon2/bcrypt với salt) và không có bảo mật production. Người có DevTools vẫn có thể sửa dữ liệu/quyền trong localStorage. Phân quyền FE chỉ phục vụ giao diện/demo; API phải kiểm tra quyền độc lập.

Trước khi triển khai thực tế, thay adapter local bằng API có xác thực, bỏ tiện ích đổi vai/hộp mail mẫu, dùng session server hoặc cookie HttpOnly, xử lý lỗi theo phản hồi API, gửi mail thật và thêm realtime chat. Việc hoàn tất kết nối, tạo nhóm, giảm chỗ và đóng nhu cầu phải được backend thực hiện trong transaction; FE local chỉ mô phỏng thay đổi đồng thời và hoàn tác khi lưu lỗi. Chống trùng qua khóa nghiệp vụ trong adapter không đảm bảo cạnh tranh đồng thời giữa nhiều trình duyệt.

Hết hạn kết nối được cập nhật khi tải màn hình. Trong production cần backend xử lý thời hạn tự động. Cập nhật trạng thái đã đọc chỉ khi mở đúng cuộc trò chuyện. Không tự giả lập người nhận đã đọc, không tự chấp nhận hoặc xác nhận thay đối tác.

Các lựa chọn thói quen và tên mặc định của nhóm là chi tiết FE để minh họa vì Chương 3 chưa có thiết kế UI và từ điển dữ liệu hoàn chỉnh. Không thêm ngưỡng ±15%, ±7 ngày cho gợi ý hoặc điểm phần trăm. Thời hạn link reset demo dùng 24 giờ; backend cần thống nhất chính sách token reset khi triển khai.

## Kiểm tra

Các kiểm tra Node bao gồm bộ lọc, thứ tự gợi ý, chống trùng kết nối, xác nhận hai bên, giới hạn một nhóm, chi phí và quyền thanh toán, rời nhóm, hết hạn, khóa tài khoản và ẩn bài. Kiểm tra cú pháp ES modules chạy bằng `npm run check`.

Không thực hiện kiểm tra hiển thị bằng trình duyệt tự động trong môi trường tạo mã này. Cần kiểm tra trực quan desktop/mobile và nghiệm thu FE với đặc tả trước khi nộp bản triển khai cuối cùng.
