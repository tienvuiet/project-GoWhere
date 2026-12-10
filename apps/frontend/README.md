# Frontend

React và TypeScript strict. Vite proxy đường dẫn `/api` và `/ws` đến `DEV_BACKEND_URL` khi chạy dev. Mặc định là `http://127.0.0.1:8080`. Image build dùng `/api/v1` và `/ws` cùng origin. Hai biến `VITE_API_BASE_URL` và `VITE_WS_URL` là cấu hình public tại thời điểm build.

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run build
```

`app/` ghép router, Redux và vòng đời phiên. `features/` sở hữu endpoint, UI, hook và model theo feature. `services/api/` quản lý cache và hợp đồng lỗi. `services/websocket/` tách quản lý STOMP khỏi UI. `shared/` chứa thành phần dùng chung. Khi triển khai issuer đăng nhập, dispatch `sessionStarted` sau khi nhận access token hợp lệ. Token chỉ tồn tại trong bộ nhớ. Logout hủy query đang chạy, reset cache và ngắt WebSocket.
