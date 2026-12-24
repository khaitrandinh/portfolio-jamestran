# James Tran – Portfolio

Website portfolio cá nhân, build tĩnh bằng Astro và deploy lên GitHub Pages.

## Chạy local

Yêu cầu Node 22 (>= 22.23.4).

```bash
npm ci
npm run dev      # dev server
npm run check    # unit test + build + kiểm tra dist
```

## Stack

Astro 7, Tailwind CSS 4, Fontsource (Inter, Space Grotesk, JetBrains Mono).

## Cấu trúc

- `src/pages/` – các trang
- `src/components/`, `src/layouts/` – UI
- `src/data/`, `src/lib/` – nội dung và helper
- `src/styles/` – CSS toàn cục
- `public/` – file tĩnh (favicon; thêm `CNAME` khi gắn domain riêng)
- `scripts/check-dist.mjs` – kiểm tra output build
- `.github/workflows/deploy.yml` – CI deploy

## Deploy

Push lên `main` sẽ chạy workflow build và deploy lên GitHub Pages
(`https://khaitrandinh.github.io/portfolio-jamestran/`).

## Gắn domain riêng

Dùng `example.com` làm ví dụ, thay bằng domain thật.

1. Tại nhà cung cấp DNS, thêm 4 bản ghi A cho `@`:
   `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
2. Thêm bản ghi CNAME `www` trỏ về `khaitrandinh.github.io`.
3. Tạo `public/CNAME` chứa đúng một dòng: `example.com`.
4. Trong `astro.config.mjs`, đặt `site: 'https://example.com'` và `base: '/'`. `scripts/check-dist.mjs` mặc định kiểm tra base `/`; nếu deploy dưới đường dẫn con, đặt biến môi trường `BASE_PATH=/ten-duong-dan` (ví dụ `BASE_PATH=/portfolio-jamestran npm run check`) để kiểm tra đúng base.
5. Trên GitHub: Settings -> Pages -> Custom domain, nhập domain, bật Enforce HTTPS.
