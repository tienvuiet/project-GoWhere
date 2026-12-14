# Kiến trúc GoWhere

```mermaid
flowchart LR
  Browser["React SPA"] -->|HTTPS / WSS| Nginx
  Nginx -->|static / SPA routes| Frontend["Frontend image"]
  Nginx -->|REST / STOMP| App["Spring Boot Java 21"]
  App --> PostgreSQL[("PostgreSQL + PostGIS")]
  App --> Redis[("Redis")]
  Prometheus -->|scrape| App
  Grafana --> Prometheus
```

GoWhere deploy một ứng dụng Spring Boot theo kiến trúc phân tầng truyền thống. Một tiến trình và một cơ sở dữ liệu giúp giảm chi phí vận hành và giữ transaction nhất quán. Frontend tổ chức theo feature để UI, API, validation và kiểu dữ liệu của cùng một luồng có thể thay đổi cùng nhau.

Base Project có trang trạng thái, API xác minh danh tính, migration PostGIS, cổng lưu trữ media và nền tảng phát realtime. Các module còn lại được triển khai theo từng use case.

## Nhóm chức năng và cấu trúc package

| Frontend | Nhóm chức năng backend | Trách nhiệm |
|---|---|---|
| auth, user | identity | Tài khoản, hồ sơ, xác thực và role |
| place | place | Địa điểm, tọa độ, danh mục và media |
| discovery | discovery | Bộ lọc và truy vấn gần vị trí qua hợp đồng đọc của place |
| social | social | Yêu thích, đánh giá và chia sẻ |
| group | group | Nhóm, lời mời và kiểm tra thành viên |
| voting | voting | Phiên, lựa chọn, phiếu và kết quả |
| planning | planning | Kế hoạch và lịch trình từ kết quả đã chốt |
| recommendation | recommendation | Chọn ứng viên và tính điểm theo trọng số |
| notification | notification | Thông báo bền vững, trạng thái đã đọc và cập nhật realtime |
| — | integration | Adapter cho S3-compatible, Cloudinary, affiliate và nhà cung cấp khác |

Các nhóm trong bảng mô tả chức năng, không phải cấu trúc package Java. Backend đi theo `controller` → `service` → `repository`. Controller nhận và validate DTO, service xử lý nghiệp vụ và transaction, repository truy cập dữ liệu; Identity hiện dùng `JdbcTemplate`. DTO nằm trong `model.dto`, mapper trong `mapper`. `config`, `security`, `exception`, `common`, `integration`, `websocket`, `redis` và `filter` chứa các thành phần theo trách nhiệm tương ứng.

Frontend dùng `app/` để ghép store và router, `services/` cho API transport và STOMP, `shared/` cho thành phần dùng chung. Feature bổ sung `api/`, `components/`, `hooks/`, `pages/`, `model/`, `schemas/` và `types/` khi cần, đồng thời công bố giao diện sử dụng qua `index.ts`.

## HTTP, phiên và realtime

1. Redux giữ access token trong bộ nhớ. RTK Query sở hữu server state, cache key và vòng đời request. Axios cung cấp base query chung cho URL, timeout, bearer token, tín hiệu hủy và lỗi. Khi phiên đổi, frontend hủy query đang chạy, reset cache rồi cập nhật kết nối STOMP. Phản hồi `401` chỉ kết thúc phiên nếu request dùng token hiện tại. Khi Identity có endpoint refresh, chỉ thực hiện một lần refresh cho các yêu cầu đồng thời.
2. Spring Security xác thực JWT, role và quyền tài nguyên. REST dưới `/api/v1` dùng HTTP status và cấu trúc thống nhất với `data`, `meta` khi phân trang và `error` khi thất bại. Khi thêm endpoint danh sách, dùng DTO đã validate, giới hạn kích thước trang, danh sách trường được sắp xếp và khóa phụ theo ID.
3. Application service ghi PostgreSQL trong transaction. Listener `AFTER_COMMIT` gửi loại sự kiện và ID đến queue riêng của subject được phép. Backend kiểm tra origin và bearer token lúc STOMP `CONNECT`, giới hạn destination có thể subscribe và đóng kết nối quá hạn xác thực hoặc khi token hết hạn. Khi phát theo nhóm, tính người nhận theo quyền thành viên hiện hành.
4. STOMP service invalidate tag RTK Query theo ID. Sau reconnect, frontend đọc lại dữ liệu qua REST. Broker trong tiến trình phục vụ một backend replica. Bổ sung transactional outbox khi cần bảo đảm giao nhận, cơ chế phân phối liên instance khi tăng replica và Kafka khi có nhu cầu phát lại, fanout hoặc xử lý nền.

## Quyết định về dữ liệu và tích hợp

| Hạng mục | Quyết định |
|---|---|
| Bình chọn và lập kế hoạch | Dùng unique constraint theo phiên và người dùng, idempotency cho retry và khóa hoặc optimistic version cho thao tác chốt phiên. Khi chuyển kết quả thành kế hoạch, đặt khóa nghiệp vụ duy nhất cho quan hệ này. |
| Tìm kiếm và gợi ý | Dùng PostgreSQL Full-Text Search và PostGIS. Lọc ứng viên trước rồi chấm điểm theo khoảng cách, ngân sách, sở thích và tiêu chí nhóm. Đánh giá OpenSearch dựa trên chất lượng và tải tìm kiếm đã đo. Xem [quy ước index](../database/README.md#quy-ước-truy-vấn). |
| Redis | PostgreSQL lưu trạng thái chính. Khi thêm cache địa điểm, dùng cache-aside, TTL, versioned keys và invalidation sau commit. Rate limit dùng thao tác atomic với chính sách lỗi theo endpoint. Trạng thái tạm có thời hạn riêng. |
| Media và affiliate | Place định nghĩa `MediaStorage` theo object key. Adapter đầu tiên sẽ cung cấp cấu hình và credential của S3-compatible hoặc Cloudinary. Affiliate redirect thuộc tầng tích hợp và cần danh sách đích hợp lệ. |

## Triển khai

Hai image ứng dụng build multi-stage. Frontend gọi API và WebSocket cùng origin để dùng nguyên digest từ staging lên production. Nginx kết thúc TLS trên VPS. Mỗi môi trường có Compose project, volume và secret riêng. GitHub Actions phát hành theo digest, Flyway chạy bằng role riêng và rollback dựa trên schema tương thích hai phiên bản. [Runbook vận hành](deployment.md)
