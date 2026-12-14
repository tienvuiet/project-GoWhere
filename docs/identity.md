# GoWhere Identity

Hợp đồng OpenAPI: `D:/Project-GoWhere/apps/backend/src/main/resources/static/api/v1/openapi/identity.yaml` (GET `/api/v1/openapi/identity.yaml`, có thể import vào Postman hoặc Swagger). Không cần dependency Swagger UI trên server.

## Cơ sở dữ liệu và triển khai

- Backend dùng JDBC cho các truy vấn Identity cần khóa hàng, `RETURNING` và trạng thái tức thời. Các phần khác giữ Spring Data JPA. Identity sử dụng `public.users`, `public.user_roles`, `public.group_members`, và `public.user_sessions` / `public.refresh_tokens` từ Flyway `V002`. Không dùng Supabase Auth.
- Với PostgreSQL mới, provision schema nghiệp vụ tương đương từ DDL/backup đã review trước. `V001` chỉ kiểm tra PostGIS; `V002` không tạo lại `public.users`. Fixture trong `D:/Project-GoWhere/database/test-data/identity-existing-schema.sql` chỉ dành cho test, không dùng như bootstrap production.
- Cấp quyền theo role JDBC thực tế: `SELECT, INSERT, UPDATE` trên ba bảng `users`, `user_sessions`, `refresh_tokens`; `SELECT, INSERT, DELETE` trên `user_roles`; `SELECT` trên `group_members`. Nếu role chịu RLS thì provision policy phù hợp với chính role backend tin cậy; không cấp cho các role truy cập API trực tiếp. Kiểm tra lại quyền hiệu lực trước khi mở traffic. Bootstrap admin đầu tiên là thao tác vận hành riêng; đăng ký luôn là `USER`.
- Ở production/staging, chạy migration job trước backend. Không phát hành token với định dạng cũ: JWT cũ không có `sid`/`authorities` sẽ bị từ chối, cần login lại.
- Gateway phải ghi đè forwarding headers và backend không được public trực tiếp khi bật `SERVER_FORWARD_HEADERS_STRATEGY=native` như Compose. Với backend trực tiếp giữ mặc định không tin header proxy.

## Các biến môi trường

| Biến | Giá trị mặc định / yêu cầu |
|---|---|
| `JWT_SECRET` | Base64 của ít nhất 32 byte ngẫu nhiên; secret riêng từng môi trường |
| `JWT_ISSUER`, `JWT_AUDIENCE` | `gowhere`, `gowhere-web` |
| `JWT_ACCESS_EXPIRATION` | `10m` (tối đa `1h`) |
| `REFRESH_TOKEN_EXPIRATION` | `7d` (sliding, tối đa `7d`) |
| `REFRESH_SESSION_MAX_LIFETIME` | `30d` (tối đa `30d`) |
| `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD` | Theo môi trường; local mặc định `127.0.0.1:6379`, Compose dùng service Redis |
| `COOKIE_SECURE`, `COOKIE_SAME_SITE` | Local HTTP: `false`, `Lax`; staging/production bắt buộc cookie secure. Cross-site dùng `None` + HTTPS. |
| `CORS_ALLOWED_ORIGINS` | Danh sách origin chính xác, gồm scheme và port nếu có, phân tách bằng dấu phẩy. |

## Postman

1. Import file OpenAPI, đặt server là `http://localhost:8088/api/v1` (hoặc port backend nếu chạy trực tiếp). Tạo `X-GoWhere-CSRF: 1` cho register, login, refresh và logout. Nếu gửi `Origin`, chọn đúng origin đã cấu hình. Không bật log body/header chứa token.
2. `POST /auth/register` với JSON `{ "email": "example@example.test", "username": "example_one", "password": "a-test-password-123!" }` → `201`. Không gửi `role`. Sau đó `POST /auth/login` với email/password → `200`, access token trong `data.accessToken`, refresh chỉ trong cookie `gowhere_refresh`. Để Postman quản lý cookie; frontend gửi credentials cho request cookie và giữ access token trong memory.
3. `GET /auth/me` và `GET /auth/sessions` với `Authorization: Bearer <accessToken>`. `POST /auth/refresh` dùng cookie và CSRF header, không cần Bearer; thay access token bằng giá trị mới. Client cần **single-flight refresh** (kể cả nhiều tab chia sẻ cookie): gửi lại refresh token đã rotate thu hồi cả phiên.
4. `DELETE /auth/sessions/{sessionId}` thu hồi một thiết bị; `POST /auth/logout` dùng cookie (hoặc bearer hợp lệ); `POST /auth/logout-all` yêu cầu bearer và thu hồi tất cả thiết bị. `POST /auth/password` với `currentPassword`, `newPassword` yêu cầu login lại trên mọi thiết bị.
5. `PUT`/`DELETE /admin/users/{userId}/roles/{role}` và `PUT /admin/users/{userId}/suspension` chỉ cho `ADMIN` và không thao tác lên chính mình. Role toàn hệ thống không thay thế `OWNER`/`MEMBER` theo nhóm. STOMP `/topic/groups/{groupId}/events` kiểm tra membership `ACTIVE` và trạng thái phiên, bao gồm khi gửi dữ liệu; client không có quyền gửi message trực tiếp đến broker.

## Lỗi và kiểm thử

- PostgreSQL là nguồn chính thức. Redis chỉ cache chiều thu hồi và giới hạn tần suất. Khi Redis hỏng, login/register/refresh trả `503`; token đã thu hồi không được chấp nhận. Logout vẫn có thể ghi tình trạng thu hồi ở PostgreSQL. `429` là giới hạn tạm thời, không phải khoá tài khoản.
- Chạy `mvnw.cmd -B -ntp verify` từ `D:/Project-GoWhere/apps/backend` với Java 21 và Docker Engine.
- Chưa có luồng forgot/reset qua email hoặc nghiệp vụ moderation/chat/poll trong phạm vi Identity; service cung cấp guard membership cho module nghiệp vụ. Lần hoạt động phiên là lần login/refresh gần nhất, không phải từng request Bearer. Dọn dữ liệu phiên đã hết hạn là công việc vận hành riêng; không xóa lịch sử rotation của phiên còn hiệu lực.