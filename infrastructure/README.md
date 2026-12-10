# Infrastructure

`docker/` chứa Dockerfile multi-stage của hai ứng dụng, cấu hình SPA và script khởi động Redis. `nginx/` quản lý reverse proxy HTTP local và TLS trên VPS. `compose/` chứa các override cho native, staging và monitoring. `monitoring/` cấu hình Prometheus và Grafana. `backup/` chứa lệnh tạo và kiểm tra phục hồi archive PostgreSQL.

Hai entry point Compose nằm ở root. Khi kết hợp nhiều file bằng `-f`, đặt file root đầu tiên để đường dẫn mount được giải quyết từ repository. Local chỉ publish Nginx qua loopback, trừ khi nạp overlay native. Staging và production chỉ publish Nginx qua cổng 80/443. Prometheus và actuator ở mạng nội bộ. Grafana bind loopback và đi qua SSH tunnel.

Các giới hạn memory trong Compose là mức khởi điểm. Chạy k6 và quan sát JVM, PostgreSQL, Redis và host trước khi điều chỉnh theo tải thật. [Runbook deployment](../docs/deployment.md)
