# Backend

Ứng dụng Spring Boot duy nhất, dùng Java 21 và Maven Wrapper. Mã nguồn đặt dưới `com.gowhere`. Module sở hữu use case, model và adapter của mình. Module khác gọi hợp đồng application công khai.

```sh
bash mvnw -B -ntp test
bash mvnw -B -ntp verify
```

Trên Windows dùng `mvnw.cmd`. `verify` cần Docker cho Testcontainers. Flyway đọc SQL từ classpath `db/migration`, được Maven đóng gói từ `database/migrations`.

- `GET /api/v1/status` trả trạng thái HTTP của ứng dụng.
- `GET /api/v1/auth/me` trả subject và role từ JWT hợp lệ có role `USER` hoặc `ADMIN`.
- `/ws` chấp nhận STOMP qua WebSocket. Bearer token đi trong header STOMP `CONNECT`. Client đã xác thực có thể subscribe `/user/queue/events`. Đường ghi nghiệp vụ là REST.
- Actuator chạy ở cổng quản trị nội bộ `8081`. Readiness phụ thuộc PostgreSQL. Redis có probe riêng để cache có thể suy giảm mà API vẫn chạy.

JWT yêu cầu HS256, subject, expiration, issuer và audience. `JWT_SECRET` là khóa Base64 giải mã ra ít nhất 32 byte. JWT và khóa ký chỉ đi qua các kênh xác thực đã cấu hình.

Backend và JVM kiểm thử dùng UTC. Chuyển sang múi giờ người dùng ở lớp hiển thị.
