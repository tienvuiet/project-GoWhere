# GoWhere

GoWhere là nền tảng khám phá địa điểm và lập kế hoạch cùng bạn bè. Base Project cung cấp một monorepo với React, TypeScript, Java 21, Spring Boot, PostgreSQL/PostGIS, Redis và STOMP. Code hiện tại có trang trạng thái, API xác minh danh tính bằng JWT và các điểm tích hợp để phát triển nghiệp vụ theo module.

## Chạy local

Cần Node.js 22.12+ trong dòng 22, Docker Engine và Docker Compose v2 hoặc mới hơn. Image PostGIS đã pin dùng Linux amd64.

```sh
node scripts/init-local-env.mjs --supabase
# Fill in the Supabase dev connection in .env before starting.
docker compose --env-file .env up -d --build --wait
curl http://localhost:8088/api/v1/status
```

File `.env` ở gốc repo là cấu hình chạy dev duy nhất; `.env.example` chỉ là mẫu. Script không ghi đè `.env` nếu đã tồn tại. Mở `http://localhost:8088` sau khi stack khởi động.

```sh
docker compose --env-file .env ps
docker compose --env-file .env logs -f --tail=100
docker compose --env-file .env down
```

`down` giữ các volume dữ liệu. Nếu đổi cổng local, cập nhật cả `LOCAL_HTTP_PORT` và origin tương ứng trong `.env`.

Xem [cấu hình Supabase cho Docker Compose và IntelliJ/Maven](docs/deployment.md#chạy-local-với-supabase). Nếu muốn dùng PostgreSQL trong Docker thay thế, chọn cấu hình local như hướng dẫn trong tài liệu triển khai; vẫn chỉ dùng một `.env`.

## Tài liệu

- [Kiến trúc, ranh giới module và quyết định kỹ thuật](docs/architecture.md)
- [Chạy native, deployment, migration và phục hồi](docs/deployment.md)
- [Kiểm thử và tiêu chí CI](docs/testing.md)
- [Database, seed, index](database/README.md)
- [Cấu hình hạ tầng](infrastructure/README.md)
- [Frontend](apps/frontend/README.md) và [Backend](apps/backend/README.md)
