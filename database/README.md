# Database

Mỗi module sở hữu dữ liệu mà nó ghi. Bên ngoài module dùng ID và hợp đồng application. Production tạo PostGIS bằng init script của image và provision role bằng `scripts/bootstrap-roles.sql`.

## Migration và quyền

- File Flyway có dạng `VNNN__mo_ta.sql`. Thêm phiên bản mới cho mỗi thay đổi đã phát hành. CI kiểm tra checksum và migration trên PostgreSQL có PostGIS.
- `V001` kiểm tra PostGIS và cấp quyền đọc lịch sử migration trong cấu hình VPS. Schema `gowhere` thuộc `gowhere_migrate`. Migration thêm bảng phải cấp cho `gowhere_app` quyền đúng theo use case.
- Seed local và fixture test nằm ngoài đường dẫn Flyway. Seed dùng bảng tạm trong một transaction để kiểm tra truy vấn dữ liệu địa điểm.

```sh
docker compose --env-file .env -f docker-compose.yml exec -T postgres sh -c \
  'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -f /opt/gowhere/seeds/local_places.sql'
```

## Quy ước truy vấn

- Dùng UUID cho định danh public của aggregate khi phù hợp. Đặt FK, unique và check constraint theo bất biến của module. Chọn khóa tự nhiên hoặc khóa ghép khi chúng mô tả chính xác quan hệ.
- GiST trên `geography(Point, 4326)` hỗ trợ truy vấn `ST_DWithin` theo mét. Tạo điểm theo thứ tự kinh độ rồi vĩ độ. Lọc trong bán kính trước khi tính khoảng cách chính xác hoặc xếp hạng.
- GIN trên `tsvector` hỗ trợ Full-Text Search. Đánh giá cấu hình từ điển với dữ liệu tiếng Việt có dấu và không dấu.
- B-tree hỗ trợ FK thường dùng, lookup theo ID và truy vấn theo thứ tự ổn định. Thứ tự cột trong index ghép bám theo điều kiện lọc và sắp xếp thực tế.
- Dùng `EXPLAIN (ANALYZE, BUFFERS)` trên dữ liệu đại diện để đo truy vấn địa lý, tìm kiếm và phân trang.

[Runbook backup và restore](../docs/deployment.md#backup-và-restore)
