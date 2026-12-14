# Chạy và vận hành GoWhere

## Local bằng Docker

Làm theo hướng dẫn [chạy local trong README](../README.md#chạy-local), sau đó chạy smoke test từ thư mục gốc.

```sh
bash scripts/verify-deploy.sh http://localhost:8088
```

Trên Windows dùng Git Bash cho script hoặc gọi `curl.exe http://localhost:8088/api/v1/status`.

## Local với hot reload

Phần này chỉ dành cho cấu hình PostgreSQL trong Docker. Nếu đang dùng Supabase dev, làm theo mục bên dưới; không dùng thông tin kết nối Supabase để khởi tạo PostgreSQL local. Để chọn PostgreSQL trong Docker trên checkout mới, chạy `node scripts/init-local-env.mjs` (không có `--supabase`). Khi chuyển chế độ trên checkout hiện có, sao lưu `.env` ra ngoài repo trước; script không ghi đè file đang có. Chạy PostgreSQL và Redis với các cổng loopback, rồi dùng Java 21 và Node.js 22 cho hai ứng dụng.

```sh
docker compose --env-file .env -f docker-compose.yml \
  -f infrastructure/compose/docker-compose.native.yml up -d --wait postgres redis
```

Trong PowerShell từ root, nạp cấu hình local và chạy backend.

```powershell
Get-Content .env | ForEach-Object {
  if ($_ -match '^([A-Z_][A-Z0-9_]*)=(.*)$') {
    [Environment]::SetEnvironmentVariable($Matches[1], $Matches[2], 'Process')
  }
}
$env:DATABASE_URL = "jdbc:postgresql://127.0.0.1:5432/$env:DATABASE_NAME"
$env:REDIS_HOST = '127.0.0.1'
Set-Location apps/backend
.\mvnw.cmd spring-boot:run
```

Trong terminal khác chạy `npm ci` rồi `npm run dev` tại `apps/frontend`. Mở `http://localhost:5173`. Trên Linux có thể export cùng biến môi trường và chạy `bash mvnw spring-boot:run`.

## Chạy local với Supabase

Dùng một project Supabase dành cho phát triển: khi backend khởi động, Flyway sẽ tạo schema `gowhere` nếu chưa có và áp dụng migration ở đó. Cấu hình này không chép dữ liệu từ PostgreSQL local và không thay đổi staging/production.

1. Trong Supabase Dashboard, mở **Database → Extensions**, bật `postgis` trong schema `extensions` nếu chưa được bật. Migration đầu tiên kiểm tra extension đã tồn tại.
2. Bấm **Connect → Session pooler** (cổng `5432`) và lấy chính xác host, port, tên database và user. Không dùng **Transaction pooler** (cổng `6543`) cho cấu hình này.
3. Từ thư mục gốc chạy `node scripts/init-local-env.mjs --supabase`. Mở `.env`, thay host và username mẫu bằng giá trị trong Dashboard, rồi điền mật khẩu database. Script không ghi đè file đã tồn tại. Ví dụ về định dạng:

   ```dotenv
   DATABASE_URL=jdbc:postgresql://POOLER-HOST:5432/postgres?sslmode=require
   DATABASE_USERNAME=postgres.PROJECT-REF
   DATABASE_PASSWORD='your-database-password'
   ```

   Điền mật khẩu gốc ở biến riêng, không URL-encode và không thêm vào JDBC URL. Dấu nháy đơn giúp giữ các ký tự như `$` và `#`; nếu mật khẩu chứa dấu nháy đơn, dùng một mật khẩu không có dấu đó để file đọc nhất quán trên cả hai chế độ. Không dùng API key Supabase ở đây. `.env` đã được Git bỏ qua; không chia sẻ nội dung file hoặc commit mật khẩu. `COMPOSE_FILE` trong `.env` chọn stack Supabase; giữ cả hai đường dẫn Compose và `COMPOSE_PATH_SEPARATOR=;`. Role kết nối cần có quyền để Flyway tạo/cập nhật schema `gowhere`.

### Toàn bộ stack bằng Docker Compose

Cần Docker Compose 2.24.4 trở lên. Dừng stack local trước nếu nó đang dùng cùng cổng gateway (`8088` mặc định). Từ thư mục gốc chạy:

```sh
docker compose --env-file .env up -d --build --wait
curl http://localhost:8088/api/v1/status
```

Stack `gowhere-supabase` không khởi động PostgreSQL local. Redis, frontend và gateway vẫn chạy trong Docker. Trên Windows dùng `curl.exe`.

### Backend bằng IntelliJ hoặc Maven Wrapper

Chỉ chạy Redis trong Docker, mở cổng loopback `127.0.0.1:6379`:

```sh
docker compose --env-file .env -f docker-compose.yml -f infrastructure/compose/docker-compose.supabase.yml -f infrastructure/compose/docker-compose.native.yml up -d --wait redis
```

- **Terminal:** Dùng Java 21, chạy `node scripts/run-supabase-backend.mjs` từ thư mục gốc. Script nạp `.env` cho Maven Wrapper mà không in mật khẩu.
- **IntelliJ:** Tạo **Maven Run Configuration** với working directory `<repo>/apps/backend`, goal `spring-boot:run`, Java 21 và chọn `<repo>/.env` ở **Environment variables**. Với Redis chạy qua cổng loopback, cấu hình `REDIS_HOST=127.0.0.1`. Dùng cấu hình Maven để các migration SQL ngoài module được đưa vào classpath như quy định trong `pom.xml`.

Kiểm tra API ở `http://localhost:8080/api/v1/status` và trạng thái kết nối database ở `http://localhost:8081/actuator/health/readiness`. Dùng terminal sạch nếu trước đó đã export `DATABASE_*`, `REDIS_*` hoặc `SPRING_PROFILES_ACTIVE` của môi trường khác: biến đã có trong shell có thể ghi đè giá trị trong file.

## Biến môi trường

| Nhóm | Các biến |
|---|---|
| Frontend | `VITE_API_BASE_URL`, `VITE_WS_URL` là tùy chọn build public. Mặc định dùng `/api/v1` và `/ws` cùng origin. |
| Backend và JWT | `DATABASE_URL`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`, `DATABASE_POOL_SIZE`, `JWT_SECRET`, `JWT_ISSUER`, `JWT_AUDIENCE`, `CORS_ALLOWED_ORIGINS`. Compose chọn Spring profile theo môi trường. |
| Redis | `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD`. Dùng `openssl rand -hex 32` cho mật khẩu Redis. |
| VPS và migration | `POSTGRES_ADMIN_USERNAME`, `POSTGRES_ADMIN_PASSWORD`, `MIGRATION_USERNAME`, `MIGRATION_PASSWORD`, `DATABASE_NAME`, `PUBLIC_HOST`, `TLS_CERT_DIR`. Digest ứng dụng lấy từ release manifest. |
| Monitoring | `GRAFANA_ADMIN_PASSWORD` và `GRAFANA_PORT`. |
| Storage | Adapter đầu tiên sẽ bổ sung cấu hình provider, endpoint/bucket hoặc Cloudinary account và credential. |

Tạo `.env.staging` và `.env.production` riêng từ `.env.example` trên từng VPS, quyền `0600`. Dùng `DATABASE_USERNAME=gowhere_app`, `MIGRATION_USERNAME=gowhere_migrate` và một admin riêng. `DATABASE_URL` dùng JDBC URL vào service `postgres`. `PUBLIC_HOST` là hostname TLS không có scheme, port hoặc dấu nháy. `CORS_ALLOWED_ORIGINS` dùng HTTPS origin đầy đủ. `TLS_CERT_DIR` là đường dẫn tuyệt đối chứa `fullchain.pem` và `privkey.pem`. Cấp và gia hạn chứng chỉ tại VPS, rồi reload Nginx sau khi cập nhật file.

## Chuẩn bị VPS và GitHub

1. Dùng VPS Ubuntu Linux amd64 với Docker và Compose, DNS của từng môi trường, chứng chỉ TLS, và cổng 80/443 được mở. Dùng VPS riêng cho staging và production nếu cả hai cần bind cùng cặp cổng.
2. Tạo deploy user có quyền truy cập Docker và ghi dưới `/opt/gowhere/staging` hoặc `/opt/gowhere/production`. Tạo thư mục `releases` và đặt file env tương ứng dưới root này. Quyền Docker tương đương quyền quản trị máy, nên giới hạn quyền đó ở tài khoản deploy của môi trường.
3. Cấu hình quyền pull GHCR cho deploy user bằng credential chỉ đọc. Dùng `docker login ghcr.io --password-stdin` với secret từ kho của môi trường.
4. Trong GitHub, cấu hình environment `staging` và `production`. Đặt biến `VPS_HOST`, `VPS_USER` và secret `SSH_PRIVATE_KEY`, `SSH_KNOWN_HOSTS`. Thu thập SSH host key qua kênh quản trị tin cậy. Bảo vệ `main` bằng kiểm tra PR và giới hạn môi trường production theo branch, kèm required reviewers khi gói GitHub hỗ trợ.

## Phát hành

- Merge vào `main` để build, push và deploy staging. CI tag theo Git SHA, ghi hai digest vào artifact và lưu artifact 30 ngày. Nginx kiểm tra HTTPS sau khi ứng dụng báo healthy.
- Chạy workflow **Deploy production** từ `main`, điền run ID của workflow staging đã thành công và duyệt environment production nếu cấu hình. Workflow lấy đúng artifact và digest từ run đó.
- VPS nhận cấu hình release trong thư mục mới, khóa để mỗi môi trường chỉ deploy một release tại một thời điểm, pull image, chạy Flyway với role migration, khởi động ứng dụng rồi xác minh HTTPS, API và SPA. Symlink `current` chỉ đổi sau xác minh. Nếu release lỗi, script thử đưa frontend, backend và gateway của release trước trở lại và chạy smoke test.

## Migration và rollback

Dùng expand–contract. Trước hết thêm cấu trúc tương thích ngược, sau đó deploy code và backfill theo lô. Chỉ loại bỏ cấu trúc cũ ở release sau khi hết cửa sổ rollback. Rollback ứng dụng giữ schema PostgreSQL sau migration. Thay đổi PostgreSQL/PostGIS hoặc schema không tương thích cần backup đã kiểm thử và quy trình bảo trì riêng.

Với rollback thủ công, chọn thư mục release cũ đã kiểm chứng, export hai image digest từ `release.env`, dùng đúng Compose project và env file rồi chạy `up` cho frontend, backend và gateway. Ví dụ trên VPS production:

```bash
cd /opt/gowhere/production/releases/<verified-release>
set -a
. ./release.env
set +a
docker compose -p gowhere-production --env-file /opt/gowhere/production/.env.production \
  -f docker-compose.prod.yml up -d --wait --no-deps --force-recreate backend frontend gateway
bash scripts/verify-deploy.sh https://gowhere.example.com gowhere.example.com
```

Sau khi xác minh, cập nhật `current` tới thư mục release đã khôi phục bằng symlink thay thế nguyên tử. Chạy rollback thủ công dưới cùng `.deploy.lock` để tránh va chạm với CI.

## Backup và restore

Từ thư mục release đang chạy, export digest và ba biến Compose. Nếu dùng PostgreSQL trong Docker tại máy dev, dùng `COMPOSE_ENV_FILES=.env` và `COMPOSE_FILE=docker-compose.yml` với cấu hình local, không áp dụng cho PostgreSQL trên Supabase.

```bash
set -a
. ./release.env
set +a
export COMPOSE_FILE=docker-compose.prod.yml
export COMPOSE_ENV_FILES=/opt/gowhere/production/.env.production
export COMPOSE_PROJECT_NAME=gowhere-production
bash infrastructure/backup/backup-db.sh /srv/gowhere-backups
bash infrastructure/backup/restore-db.sh /srv/gowhere-backups/<archive> gowhere_restore_drill
```

Backup dùng `pg_dump` custom format kèm SHA-256 và chỉ công bố thư mục archive sau khi dump hoàn tất. Lịch vận hành chạy backup hằng ngày, sao chép bản mã hóa ra ngoài VPS, theo dõi lần backup cuối và diễn tập restore định kỳ. Restore tạo database mới, kiểm tra checksum và dùng một transaction. Kiểm tra PostGIS, Flyway history, dữ liệu và quyền sở hữu trên DB phục hồi trước khi đổi datasource. Khi phục hồi sang host mới, provision role, extension package và phiên bản PostgreSQL tương thích trước.

## Logs và monitoring

Chạy `docker compose logs --tail=100 gateway backend postgres redis` với cùng bộ file Compose của môi trường. Tìm `requestId` trong log Nginx và Spring. Đọc readiness từ container backend qua `http://127.0.0.1:8081/actuator/health/readiness`.

Thêm `-f infrastructure/compose/docker-compose.monitoring.yml` sau các file Compose môi trường và chạy `up -d prometheus grafana`. Trên Linux VPS có thể thêm `--profile host-metrics` và chạy thêm `node-exporter` để có CPU, RAM của host. Truy cập Grafana bằng SSH tunnel:

```sh
ssh -L 3000:127.0.0.1:3000 deploy@gowhere.example.com
```

Dashboard theo dõi scrape, độ trễ API, lỗi 5xx, DB pool, Redis reachability, STOMP session, JVM và CPU/RAM. Bổ sung cache hit/miss theo từng cache khi triển khai cache nghiệp vụ.
