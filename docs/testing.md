# Kiểm thử

| Lớp | Cách chạy | Kiểm tra ở Base Project |
|---|---|---|
| Frontend unit và component | `npm test` trong `apps/frontend` | Auth state, guard khi thiếu token hoặc role, đăng ký lại STOMP và cleanup |
| Frontend API integration | `npm test` | Axios qua RTK Query, mock HTTP bằng MSW và kiểm tra cache |
| Backend unit và API security | `bash mvnw -B -ntp test` | JWT hợp lệ, thiếu token, sai audience, role và phát sự kiện chỉ sau commit |
| Backend integration | `bash mvnw -B -ntp verify` | Flyway/PostGIS bằng Testcontainers, fixture theo bán kính và kiểm tra security trên WebSocket thực |
| Smoke HTTP | `bash scripts/verify-deploy.sh http://localhost:8088` | API status, SPA fallback, yêu cầu xác thực và che Actuator sau Nginx |
| Load | `k6 run -e BASE_URL=http://localhost:8088 scripts/load/status.js` | Tỷ lệ lỗi, p95 và tính đúng của status endpoint với tải nhỏ |

PR cần frontend lint, typecheck, test, build và backend verify. Chạy `npm audit` để kiểm tra dependency frontend và `mvn dependency:tree` để rà dependency backend khi cập nhật phiên bản.

## Khi thêm nghiệp vụ

- Geospatial và repository test dùng PostgreSQL/PostGIS thực và kiểm tra bán kính, thứ tự, phân trang và index với dữ liệu đại diện.
- Group test kiểm tra role và tư cách thành viên, lời mời trùng và thu hồi quyền.
- Concurrency test chạy nhiều transaction độc lập cho cùng một phiếu hoặc thao tác chốt. Kiểm tra idempotency khi retry, rollback khi có lỗi và kết quả nhất quán.
- WebSocket/Redis test kiểm tra mất kết nối, reconnect, cache invalidation và đồng bộ lại từ REST.
- Thêm bài tải cho endpoint nghiệp vụ có ngưỡng xuất phát từ số đo staging. Script status hiện kiểm tra đường đi của hệ thống.
