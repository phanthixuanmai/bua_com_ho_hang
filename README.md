# Sống Sót Bữa Cơm Với Họ Hàng

Dự án game web tiếng Việt về những tình huống trò chuyện vui vẻ trong bữa cơm gia đình. Mã nguồn được chia theo ba ứng dụng độc lập: `server/`, `client-customer/`, `client-admin/`.

## Tiến độ

Đã triển khai **Giai đoạn 1 — Server + MongoDB + Seed**, **Giai đoạn 2 — Client Customer** và **Giai đoạn 3 — Client Admin**.

## Yêu cầu

- Node.js 18 trở lên và npm.
- MongoDB cài tại máy hoặc MongoDB Atlas.

## Cài đặt và cấu hình

1. Tạo database MongoDB (local hoặc Atlas) và chép `server/.env.example` thành `server/.env`.
2. Điền `MONGODB_URI`, một `JWT_SECRET` ngẫu nhiên dài ít nhất 32 ký tự, `CUSTOMER_ORIGIN`, `ADMIN_ORIGIN`, `ADMIN_EMAIL` và `ADMIN_PASSWORD` riêng (ít nhất 12 ký tự).
3. Không đưa `.env` lên Git. Seed không thay mật khẩu tài khoản admin đã tạo ở lần đầu; muốn đổi, dùng API cập nhật tài khoản sau khi đăng nhập.
4. Cài dependencies và chạy server:

```sh
cd server
npm install
npm run seed
npm run dev
```

Server mặc định chạy tại `http://localhost:3000`. `GET /api/health` báo trạng thái API và MongoDB. CORS chỉ cho phép hai origin cấu hình; khi triển khai hãy đổi chúng thành đúng địa chỉ HTTPS của hai client.

## Chạy game người chơi (Giai đoạn 2)

Trong terminal khác:

```sh
cd client-customer
npm install
npm run dev
```

Vite mặc định mở game tại `http://localhost:5173`. Nếu cần đổi địa chỉ API, sao chép `client-customer/.env.example` thành `.env` và đặt `VITE_API_URL`. Khi API/MongoDB không hoạt động hoặc phản hồi quá 3 giây, game tự chuyển sang bộ câu hỏi dự phòng gồm 45 câu.

Tên cúng cơm và nhân vật chỉ lưu trong `localStorage`; không gửi lên server. API chỉ nhận session ẩn danh, danh hiệu do game cấp và thống kê câu hỏi/quảng cáo.

## Quản trị ngân hàng câu hỏi (Giai đoạn 3)

Trong terminal khác:

```sh
cd client-admin
npm install
npm run dev
```

Mở `http://localhost:5174`, đăng nhập bằng tài khoản admin/editor đã seed. Client Admin gọi API ở `http://localhost:3000` mặc định; nếu cần đổi, chép `client-admin/.env.example` thành `.env` và đặt `VITE_API_URL`.

Trang quản trị dùng React + Vite; có tổng quan, CRUD câu hỏi/họ hàng/chiêu/trang phục/từ cấm, cấu hình độ khó, thống kê tỷ lệ câu hỏi, theo dõi quảng cáo và quản lý tài khoản admin/editor. Mục Quảng cáo cho admin xem yêu cầu/lượt xem hoàn tất theo loại và ngày, xem lịch sử 100 sự kiện gần nhất, đồng thời sửa tiêu đề/nội dung/thời lượng của quảng cáo giả lập trong game. Role editor không truy cập được mục quảng cáo; server kiểm tra role cho mọi API. Tài khoản JWT được giữ trong `sessionStorage` và xóa khi đăng xuất.

Trình soạn câu hỏi có preview bong bóng, tự thay `{ten}` thành “Bống”, cho chỉnh lựa chọn và cảnh báo nội dung nhạy cảm/câu gần giống. Khi bật `active`, người soạn phải đánh dấu phép thử nội dung; server từ chối câu active nếu thiếu xác nhận và cũng tự lọc nội dung cấm. Mục **Nhập nhiều câu** nhận JSON tối đa 100 câu/lần (payload tối đa 64 KB; nên chia lô ở 60 KB). Câu hỏi được chuẩn hóa để chặn trùng khác dấu, hoa/thường, khoảng trắng, dấu câu trong cùng lô và toàn bộ ngân hàng; câu trùng bị bỏ qua và báo số lượng.

## Cấu trúc server

- `src/index.js`: Express, middleware bảo mật, API công khai/quản trị, auth và thống kê.
- `src/models.js`: Mongoose schemas và index.
- `src/validation.js`: Zod schemas và quy tắc nội dung.
- `seed.js`: upsert dữ liệu mẫu, 45 câu hỏi (9 mỗi tầng), 6 họ hàng/chiêu, cosmetics, từ cấm, cấu hình và admin.

Seed có thể chạy lặp lại. Tài khoản admin được tạo từ biến môi trường; mật khẩu không nằm trong source code. Mật khẩu admin phải được thay/đặt riêng và không sử dụng mặc định trước khi đưa lên mạng.

## API chính

Tất cả endpoint có tiền tố `/api`; JSON tối đa 64 KB. API công khai chịu rate limit; route `/api/admin/*` cần `Authorization: Bearer <JWT>` (JWT hết hạn sau 8 giờ) và có rate limit nghiêm hơn.

| Method | Endpoint | Quyền / tác dụng |
|---|---|---|
| GET | `/health` | Trạng thái server/database |
| GET | `/config` | Cấu hình, chiêu, họ hàng, cosmetics active, từ cấm |
| GET | `/questions?lang=vi&tier=1&exclude=id1,id2&limit=8` | Câu hỏi active ngẫu nhiên theo tầng |
| POST | `/sessions` | Ghi kết quả ẩn danh; không nhận tên người chơi tùy chọn |
| POST | `/events` | Thống kê kết quả câu hỏi hoặc sự kiện quảng cáo |
| POST | `/admin/login` | Đăng nhập admin/editor |
| GET | `/admin/me` | Thông tin tài khoản hiện tại |
| GET/POST/PUT/DELETE | `/admin/questions[/:id]` | CRUD câu hỏi; admin/editor; chặn nội dung trùng đã chuẩn hóa |
| POST/GET | `/admin/questions/import`, `/admin/questions/export` | Nhập tối đa 100 câu/lần, trả số câu bỏ qua do trùng / xuất JSON; admin/editor |
| GET/POST/PUT/DELETE | `/admin/relatives`, `/admin/moves`, `/admin/cosmetics`, `/admin/badwords` | CRUD dữ liệu; editor chỉ được quản lý cosmetics |
| GET/PUT | `/admin/settings` | Cấu hình; chỉ admin |
| GET | `/admin/ads` | Thống kê quảng cáo và lịch sử sự kiện 30 ngày; chỉ admin |
| PUT | `/admin/ads/config` | Thay tiêu đề, nội dung và thời lượng quảng cáo giả lập; chỉ admin |
| GET | `/admin/stats` | Thống kê ván, quảng cáo và câu hỏi |
| GET/POST/PUT/DELETE | `/admin/users` | Quản lý tài khoản; chỉ admin |

Role `editor` được quản lý câu hỏi và cosmetics; không được quản lý cấu hình, tài khoản, họ hàng, chiêu hay từ cấm. Mọi nội dung câu hỏi được xác thực cấu trúc và lọc chủ đề cấm cả khi nhập từ admin.

## Ví dụ curl

```sh
curl http://localhost:3000/api/health
curl 'http://localhost:3000/api/questions?lang=vi&tier=1&limit=3'
curl -X POST http://localhost:3000/api/admin/login -H 'Content-Type: application/json' -d '{"email":"admin@example.com","password":"YOUR_ADMIN_PASSWORD"}'
curl http://localhost:3000/api/admin/questions -H 'Authorization: Bearer YOUR_JWT'
curl http://localhost:3000/api/admin/stats -H 'Authorization: Bearer YOUR_JWT'
```

Kết nối MongoDB phải hoạt động trước khi khởi động server hoặc seed. Khi client/game được triển khai ở giai đoạn sau, client sẽ có thể dự phòng ngân hàng câu hỏi cục bộ nếu API mất kết nối; API ở giai đoạn này không phụ thuộc vào client.

## Checklist triển khai an toàn

- Thay mật khẩu admin bằng mật khẩu mạnh, riêng biệt; đặt `JWT_SECRET` ngẫu nhiên dài.
- Giới hạn CORS đúng hai origin client, bật HTTPS và sao lưu MongoDB.
- Kiểm tra các biến môi trường và quyền editor/admin.
- Không commit `.env`; không lưu tên cúng cơm, avatar tùy chỉnh, IP thô hoặc dữ liệu nhận dạng cá nhân vào database.
- `showRewardedAd`/SDK quảng cáo thuộc phần client ở giai đoạn sau; mọi sự kiện quảng cáo gửi đến API hiện được lưu theo session ID ngẫu nhiên.
