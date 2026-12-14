# Quản lý địa điểm GoWhere

[Danh sách trên máy tính](danh-sach.png) · [Chi tiết và bản đồ](chi-tiet.png) · [Danh sách trên điện thoại](di-dong.png)

Đăng nhập bằng tài khoản có quyền quản trị và chọn **Quản lý địa điểm** ở thanh bên. Màn hình dùng tuyến `/admin/places` và các tuyến con trong ứng dụng React hiện có.

## Thử giao diện

- Tìm “may coffee” để thử tìm kiếm không dấu. Chọn Mây Coffee để xem ảnh, chỉnh lịch mở cửa hoặc xem lịch sử thay đổi.
- Chọn **Cần kiểm tra** để lọc các địa điểm còn báo cáo chờ xử lý hoặc đang xác minh. Mỗi địa điểm chỉ được tính một lần. Chỉ số này độc lập với trạng thái hiển thị.
- Dùng nút ba chấm để ẩn hoặc khôi phục một địa điểm. Lý do xuất hiện trong lịch sử thay đổi. Trạng thái kinh doanh được quản lý riêng.
- Trong **Báo cáo địa điểm**, mở báo cáo, đối chiếu dữ liệu và ghi chú trước khi xử lý hoặc từ chối.

## Giới hạn của bản mẫu

Dữ liệu mẫu nằm trong bộ nhớ của mô-đun. Tải lại trang hoặc rời khỏi khu vực quản lý địa điểm sẽ đặt lại các thay đổi. Trang công khai là bản xem trước. Thông báo xử lý báo cáo được mô phỏng. Tên, số điện thoại, tọa độ, giờ hoạt động và thông tin nguồn đều dùng để minh họa. Bản đồ sử dụng Leaflet và cần kết nối mạng để tải nền từ [OpenStreetMap](https://www.openstreetmap.org/copyright).

## Ảnh minh họa

Chín ảnh WebP trong [thư mục ảnh địa điểm](../../apps/frontend/public/images/places/) được tách từ một bảng ảnh tạo bằng công cụ ImageGen tích hợp. Các tệp từ `0.webp` đến `8.webp` theo thứ tự từ trái sang phải, từ trên xuống dưới. Ảnh cộng đồng minh họa sử dụng tệp có sẵn `images/home/cafe.jpg`.

<details>
<summary>Câu lệnh gốc tạo ảnh</summary>

A photographic contact sheet for a Hanoi travel guide, square 1:1 canvas, EXACTLY a regular 3 by 3 grid of NINE square photorealistic destination photos, full bleed with zero borders, zero gaps, NO text, no titles, no logos, no overlays or dividers. Each tile is an independent beautifully lit real lifestyle editorial photograph with rich distinct colours and a clear central subject, easily recognizable at thumbnail size, no people. Top left: inviting Hanoi artisan coffee shop storefront warm wooden window frames with lush trailing plants and cozy lights. Top middle: delicious colorful Vietnamese family meal on wood with terracotta pot and many side dishes overhead. Top right: green leafy outdoor adventure park with colorful yellow slide play tower in sunny gardens and grass. Middle left: dramatic red velvet cinema seats with movie screen in dark theater. Middle center: trendy rooftop music lounge at violet sunset with string lights and city skyline, inviting pink purple glow. Middle right: bright airy white Hanoi coffee shop serving latte art in a ceramic cup on table with plants. Bottom left: beautiful red arched bridge across Hanoi's green Hoan Kiem lake. Bottom middle: cozy Vietnamese restaurant interior with bamboo hanging basket lights. Bottom right: atmospheric modern neon blue and orange bowling lanes. Align perfectly at thirds both directions. Square image.

</details>
