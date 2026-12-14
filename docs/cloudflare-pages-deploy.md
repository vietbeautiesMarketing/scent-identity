# Hướng dẫn Deploy & Chuyển từ Vercel sang Cloudflare Pages (`studio.vietbeauties.vn`)

Dự án đã được cấu hình sẵn cho Cloudflare (`public/_headers`, `wrangler.jsonc` với `not_found_handling: "single-page-application"`, thẻ SEO/Open Graph cho `https://studio.vietbeauties.vn/`, và hệ thống tracking GA4 / TikTok Pixel / Meta Pixel qua biến môi trường).

---

## Bước 1: Đẩy code mới nhất lên GitHub

Kiểm tra các file thay đổi và push lên nhánh `main` của `vietbeautiesMarketing/scent-identity`:

```bash
git status
git add .
git commit -m "chore: configure Cloudflare Pages, OG tags, and analytics pixels"
git push origin main
```

---

## Bước 2: Tạo Project trên Cloudflare Pages

1. Đăng nhập **Cloudflare Dashboard** → chọn **Workers & Pages** → **Create** → tab **Pages** → **Connect to Git**.
2. Chọn repository **`vietbeautiesMarketing/scent-identity`**, nhánh **`main`**.
3. Điền cấu hình Build:
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. Mở mục **Environment variables** và thêm:
   - `NODE_VERSION` = `20`
   - `VITE_GA4_MEASUREMENT_ID` = `G-XXXXXXXXXX` *(ID đo lường Google Analytics 4 của bạn)*
   - `VITE_TIKTOK_PIXEL_ID` = `...` *(TikTok Pixel ID)*
   - `VITE_META_PIXEL_ID` = `...` *(Meta/Facebook Pixel ID)*
   - *(Tùy chọn)* `VITE_CHECKOUT_BASE_URL` = URL đích mặc định nếu muốn thay đổi khỏi link BST Zodiac trên `vietbeauties.vn`.
5. Bấm **Save and Deploy**.

> **Lưu ý quan trọng:** Các biến `VITE_*` được Vite nhúng trực tiếp vào bundle lúc build. Nếu sau này bạn thêm hoặc sửa ID Pixel trong Cloudflare Pages, hãy vào **Deployments** → bấm **Retry deployment** để bản build mới nhận ID.

---

## Bước 3: Chuyển tên miền `studio.vietbeauties.vn` từ Vercel sang Cloudflare Pages

1. **Nếu đã gắn `studio.vietbeauties.vn` bên Vercel**:
   - Vào **Vercel Dashboard** → Project cũ → **Settings → Domains** → **Remove** `studio.vietbeauties.vn` (để tránh xung đột SSL/DNS).
2. **Gắn vào Cloudflare Pages**:
   - Vào **Cloudflare Pages** → Project mới → **Custom domains** → **Set up a custom domain** → nhập `studio.vietbeauties.vn`.
   - Nếu domain `vietbeauties.vn` đang dùng DNS của Cloudflare: Cloudflare sẽ tự tạo bản ghi `CNAME` cho `studio` trỏ về `<project>.pages.dev` và bật **Proxied** (đám mây cam).
   - Nếu DNS `vietbeauties.vn` đang đặt ở nhà cung cấp khác (Mắt Bão, Nhân Hòa, Tenten, GoDaddy...): tạo bản ghi `CNAME`:
     - **Host / Name**: `studio`
     - **Value / Target**: `<ten-project>.pages.dev` (lấy đúng chuỗi Cloudflare hiển thị).
3. Chờ 5–15 phút để Cloudflare cấp chứng chỉ **SSL (HTTPS)**. Sau khi xong, bạn có thể tạm dừng hoặc xóa project cũ trên Vercel.

---

## Bước 4: Kích hoạt Auto-Coupon trên `vietbeauties.vn`

1. Mở file `docs/vietbeauties-auto-coupon-php.php` trong repo này.
2. Cài vào WordPress của `vietbeauties.vn` bằng plugin **Code Snippets** (tạo snippet mới → dán code từ dòng `if ( ! defined( 'ABSPATH' ) )` trở xuống → chọn **Run everywhere** → **Save & Activate**) hoặc dán vào cuối `wp-content/themes/flatsome-child/functions.php`.
3. Đảm bảo trong **WooCommerce → Marketing → Coupons** đã tạo đủ các mã `miyako50`, `miyako50k`, `miyako20k`.

---

## Bước 5: Checklist kiểm thử sau khi Go-Live

- [ ] **Cache model 3D**: Mở `https://studio.vietbeauties.vn/` bằng Chrome DevTools → tab **Network**, tải lại trang lần 2 và kiểm tra các file `/models/*.glb` có `Cache-Control: public, max-age=31536000, immutable` (từ `disk cache` / `memory cache`).
- [ ] **Pixel & Analytics**: Kiểm tra bằng **Google Analytics 4 DebugView**, **Meta Pixel Helper**, và **TikTok Pixel Helper**:
  - Mở trang: có `page_view` (GA4), `PageView` (Meta), `Page` (TikTok).
  - Bấm nhận hộp quà voucher: có `voucher_claimed` (GA4), `VoucherClaimed` (Meta), `AddToWishlist` (TikTok).
  - Bấm nút mua hàng sang `vietbeauties.vn`: có `outbound_checkout_click` (GA4), `InitiateCheckout` (Meta), `ClickButton` (TikTok).
- [ ] **In-App Browser (Zalo / Messenger / TikTok)**: Gửi link `https://studio.vietbeauties.vn/` vào Zalo và Messenger để kiểm tra ảnh thumbnail `og:image` hiển thị đúng, sau đó mở trực tiếp trong app để kiểm tra WebGL 3D & điều khiển cảm ứng trên điện thoại.
- [ ] **Luồng Auto-Coupon**: Bấm từ game sang `vietbeauties.vn?coupon=miyako50&...` và kiểm tra giỏ hàng WooCommerce tự động áp mã giảm giá.
