# Backend

Ứng dụng Spring Boot duy nhất, dùng Java 21 và Maven Wrapper. Mã nguồn dưới `com.gowhere` được tổ chức theo tầng: `controller` xử lý HTTP, `service` xử lý nghiệp vụ và transaction, `repository` truy cập dữ liệu. DTO nằm trong `model.dto`, mapper trong `mapper`. Cấu hình và tích hợp nằm trong các package riêng như `config`, `security`, `redis`, `websocket` và `integration`.

```powershell
.\mvnw.cmd clean test
.\mvnw.cmd clean verify
```

Trên Linux dùng `./mvnw`. `verify` cần Docker cho Testcontainers. Flyway đọc SQL từ classpath `db/migration`, được Maven đóng gói từ `database/migrations` ở gốc repo. Dockerfile trong backend dùng build context là gốc repo. File môi trường duy nhất cho dev là `D:/Project-GoWhere/.env`. Chạy lệnh Compose từ gốc repo để `COMPOSE_FILE` trong `.env` chọn đúng stack; xem [hướng dẫn chạy backend](../../docs/deployment.md#backend-bằng-intellij-hoặc-maven-wrapper).

`service/IdentityService.java` là interface; `service/impl/IdentityServiceImpl.java` giữ nghiệp vụ và transaction. Các thư mục dành cho chức năng chưa triển khai để trống; Git không lưu thư mục trống.

- `GET /api/v1/status` trả trạng thái HTTP của ứng dụng.
- `GET /api/v1/auth/me` trả hồ sơ của phiên đã xác thực, với role `USER`, `MODERATOR` hoặc `ADMIN`.
- `/ws` chấp nhận STOMP qua WebSocket. Bearer token đi trong header STOMP `CONNECT`. Client đã xác thực có thể subscribe `/user/queue/events`. Đường ghi nghiệp vụ là REST.
- Actuator chạy ở cổng quản trị nội bộ `8081`. Readiness phụ thuộc PostgreSQL. Redis có probe riêng để cache có thể suy giảm mà API vẫn chạy.

JWT yêu cầu HS256, subject, expiration, issuer và audience. `JWT_SECRET` là khóa Base64 giải mã ra ít nhất 32 byte. JWT và khóa ký chỉ đi qua các kênh xác thực đã cấu hình.

Backend và JVM kiểm thử dùng UTC. Chuyển sang múi giờ người dùng ở lớp hiển thị.
