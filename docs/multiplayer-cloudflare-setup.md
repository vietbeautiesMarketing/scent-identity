# Hướng dẫn bật Multiplayer (Cloudflare Workers + Durable Objects)

Mã nguồn game (`studio.vietbeauties.vn`) đã được tích hợp sẵn chế độ nhiều người chơi ở **cả Sân vườn & bên trong Xưởng**, kèm **mời bạn vào phòng riêng (`?room=...`)** và **bộ lọc chat tiếng Việt**.

Server WebSocket nằm trong thư mục `multiplayer-server/` (sử dụng Cloudflare Workers + Durable Objects WebSocket Hibernation API, tối đa 16 người/phòng).

---

## Bước 1: Deploy server WebSocket (`multiplayer-server/`)

> **Lưu ý gói Cloudflare:** Durable Objects cần tài khoản Cloudflare bật gói **Workers Paid (\$5/tháng)** để deploy lên production. *(Bạn có thể chạy `npm run dev` dưới máy local để test miễn phí trước.)*

Chạy các lệnh sau từ thư mục gốc dự án:

```bash
cd multiplayer-server
npm install
npm run typecheck
npx wrangler login
npx wrangler deploy
```

Sau khi deploy xong, terminal sẽ in ra URL của Worker, ví dụ:
`https://miyako-multiplayer.<ten-subdomain>.workers.dev`

Đổi `https://` thành `wss://` để dùng cho WebSocket:
`wss://miyako-multiplayer.<ten-subdomain>.workers.dev`

---

## Bước 2: Gắn URL WebSocket vào Cloudflare Pages

1. Vào **Cloudflare Dashboard → Workers & Pages → `scent-identity` → Settings → Variables and Secrets** (mục **Build** / **Environment variables**).
2. Thêm biến:
   - **Name**: `VITE_MULTIPLAYER_WS_URL`
   - **Value**: `wss://miyako-multiplayer.<ten-subdomain>.workers.dev`
3. Bấm **Save**, sau đó sang tab **Deployments** → bấm **Retry deployment** ở bản mới nhất để Vite nhúng URL WebSocket vào bản build.

*(Nếu chưa điền `VITE_MULTIPLAYER_WS_URL`, game vẫn chạy bình thường ở chế độ Offline/Local Bot mà không bị lỗi.)*

---

## Bước 3: Kiểm thử Multiplayer thực tế

1. Mở **`https://studio.vietbeauties.vn/`** trên 2 trình duyệt hoặc 1 máy tính + 1 điện thoại:
   - Kiểm tra nút **Online** trên thanh trên cùng chuyển sang chấm xanh (`Đang kết nối Online`) và đếm số người chơi `2/16`.
   - Di chuyển nhân vật ngoài **Sân vườn** và đi vào **trong Xưởng**: cả hai bên đều thấy nhân vật của nhau di chuyển mượt.
   - Gửi tin nhắn chat: tin nhắn xuất hiện realtime ở cả 2 máy, các từ nhạy cảm tự động bị che thành `***`.
2. Bấm nút **Phòng riêng** trong menu Online → link dạng `https://studio.vietbeauties.vn/?room=miyako-xxxxxx` tự được sao chép. Mở link này ở tab thứ 3 để kiểm tra phòng riêng tách biệt với phòng chung `public-1`.
