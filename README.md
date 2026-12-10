# GoWhere

GoWhere là nền tảng khám phá địa điểm và lập kế hoạch cùng bạn bè. Base Project cung cấp một monorepo với React, TypeScript, Java 21, Spring Boot, PostgreSQL/PostGIS, Redis và STOMP. Code hiện tại có trang trạng thái, API xác minh danh tính bằng JWT và các điểm tích hợp để phát triển nghiệp vụ theo module.

## Chạy local

Cần Node.js 22.12+ trong dòng 22, Docker Engine và Docker Compose v2 hoặc mới hơn. Image PostGIS đã pin dùng Linux amd64.

```sh
node scripts/init-local-env.mjs
docker compose --env-file .env.local up -d --build --wait
curl http://localhost:8088/api/v1/status
```

Script khởi tạo giữ nguyên `.env.local` nếu file đã tồn tại. Mở `http://localhost:8088`. Trang `/account` kiểm tra phiên và role. API `/api/v1/auth/me` yêu cầu bearer token do issuer tin cậy cấp. Đăng ký, đăng nhập và cấp JWT sẽ triển khai trong module Identity.

```sh
docker compose --env-file .env.local ps
docker compose --env-file .env.local logs -f --tail=100
docker compose --env-file .env.local down
```

`down` giữ các volume dữ liệu. Nếu đổi cổng local, cập nhật cả `LOCAL_HTTP_PORT` và origin tương ứng trong `.env.local`.

## Tài liệu

- [Kiến trúc, ranh giới module và quyết định kỹ thuật](docs/architecture.md)
- [Chạy native, deployment, migration và phục hồi](docs/deployment.md)
- [Kiểm thử và tiêu chí CI](docs/testing.md)
- [Database, seed, index](database/README.md)
- [Cấu hình hạ tầng](infrastructure/README.md)
- [Frontend](apps/frontend/README.md) và [Backend](apps/backend/README.md)
