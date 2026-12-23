# Portfolio James Tran Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Portfolio tĩnh dev-tech tối cho James Tran, deploy lên GitHub Pages.

**Architecture:** Astro site tĩnh. Token design nằm trong `src/styles/tokens.css` (CSS variables), Tailwind v4 map vào token qua `@theme`. Component `.astro` nhỏ, ghép thành section, ghép thành trang.

**Tech Stack:** Astro, Tailwind v4 (`@tailwindcss/vite`), `@fontsource` fonts, GitHub Actions + Pages.

**Spec:** `docs/superpowers/specs/2026-12-23-portfolio-design.md`

## Global Constraints

- Nền `#0b0d10`, accent `#39ff88`.
- Font: Space Grotesk (heading), JetBrains Mono (nhãn), Inter (body), cài qua `@fontsource`, không tải từ CDN.
- Thang chữ 12, 14, 16, 20, 24, 32, 48, 64. Lưới 4px. Bo góc 4px và 8px. Không bóng đổ.
- Motion 120/200/320ms, có `prefers-reduced-motion`.
- Breakpoint 640/1024/1280. Container tối đa 1120px.
- `astro.config.mjs`: `site: 'https://khaitrandinh.github.io'`, `base: '/portfolio-jamestran'`.
- Placeholder rõ ràng, không bịa thông tin thật về James.
- Thư mục dự án: thư mục gốc của repo.

## Review Focus

1. Link nội bộ bỏ qua `base` (`/portfolio-jamestran`) nên 404 trên Pages. Mọi link phải đi qua helper `url()`.
2. Contrast chữ xám trên nền tối dưới AA.
3. Caret đứng yên (đặc) khi bật reduced-motion.
4. Màn hình 360px bị tràn ngang.
5. Thiếu `alt`, `lang`, hoặc focus ring cho phím Tab.

---

### Task 1: Scaffold, token, layout

**Files:**
- Create: `package.json`, `astro.config.mjs`, `tsconfig.json`, `.gitignore`, `src/styles/tokens.css`, `src/styles/global.css`, `src/layouts/Base.astro`, `src/lib/url.ts`, `src/pages/index.astro`, `scripts/check-dist.mjs`
- Test: `scripts/check-dist.mjs` (kiểm `dist/`)

**Interfaces:**
- Produces: `url(path: string): string` trong `src/lib/url.ts` (nối `import.meta.env.BASE_URL` với path, không double slash). `Base.astro` nhận props `{ title: string; description?: string }`, có `<slot />`, `<html lang="vi">`. `tokens.css` định nghĩa `--color-bg`, `--color-fg`, `--color-muted`, `--color-accent`, `--color-border`, `--radius-sm` (4px), `--radius-md` (8px), `--ease`, `--dur-fast/base/slow`.

- [ ] **Step 1: Viết `scripts/check-dist.mjs`** — chạy sau build, assert: `dist/index.html` tồn tại, chứa `lang="vi"`, chứa `<title>`, không có link nội bộ `href="/` thiếu tiền tố `/portfolio-jamestran`. Exit 1 nếu sai, in lỗi cụ thể.
- [ ] **Step 2: Chạy `node scripts/check-dist.mjs`** — Expected: FAIL ("dist/index.html not found").
- [ ] **Step 3: Scaffold** — `npm create astro@latest . -- --template minimal --no-install --no-git --yes`, rồi `npm i`, `npm i tailwindcss @tailwindcss/vite @fontsource/inter @fontsource/space-grotesk @fontsource/jetbrains-mono`. Thêm plugin Tailwind vào `astro.config.mjs` cùng `site`/`base` ở Global Constraints. Thêm script `"check": "astro build && node scripts/check-dist.mjs"`.
- [ ] **Step 4: Viết `tokens.css`, `global.css`** (import font, `@import "tailwindcss"`, `@theme` map token, focus ring accent 2px, reduced-motion toàn cục chỉ tắt transition; caret tự tắt animation trong `Hero.astro`, đứng yên khi reduced-motion), `url.ts`, `Base.astro`, và `index.astro` tối thiểu có `<h1>James Tran</h1>`.
- [ ] **Step 5: Chạy `npm run check`** — Expected: PASS.
- [ ] **Step 6: Commit** — `git init -b main`, `git add -A`, `git commit -m "feat: scaffold astro site with design tokens"`.

### Task 2: Component nguyên tử + `/styleguide`

**Files:**
- Create: `src/components/Button.astro`, `Tag.astro`, `Link.astro`, `Container.astro`, `Section.astro`, `src/pages/styleguide.astro`
- Modify: `scripts/check-dist.mjs`

**Interfaces:**
- Consumes: `url()`, `Base.astro`, token ở Task 1.
- Produces: `Button` props `{ href: string; variant?: 'primary' | 'ghost' }`. `Tag` props `{}` với slot. `Link` props `{ href: string; external?: boolean }` (external thêm `rel="noopener noreferrer"` và `target="_blank"`). `Container` (max 1120px, padding ngang 16px, 24px từ 640px). `Section` props `{ id: string; title: string }`, tiêu đề có nhãn mono dạng `// title`.

- [ ] **Step 1: Mở rộng `check-dist.mjs`** — assert `dist/styleguide/index.html` tồn tại và chứa `id="colors"`, `id="type"`, `id="components"`.
- [ ] **Step 2: Chạy `npm run check`** — Expected: FAIL (thiếu styleguide).
- [ ] **Step 3: Implement các component và `styleguide.astro`** hiển thị bảng màu, thang chữ, mọi biến thể Button/Tag/Link. Link nội bộ đều qua `url()`.
- [ ] **Step 4: Chạy `npm run check`** — Expected: PASS.
- [ ] **Step 5: Commit** — `git commit -m "feat: add atomic components and styleguide"`.

### Task 3: Section và trang Home

**Files:**
- Create: `src/components/Nav.astro`, `Hero.astro`, `ProjectCard.astro`, `Footer.astro`, `src/data/site.ts`
- Modify: `src/pages/index.astro`, `scripts/check-dist.mjs`

**Interfaces:**
- Consumes: component Task 2.
- Produces: `site.ts` export `site: { name: string; role: string; tagline: string; email: string; links: { label: string; href: string }[] }`, `projects: { title: string; blurb: string; tags: string[]; href?: string }[]` (3 mục), `experience: { period: string; place: string; role: string }[]`. `ProjectCard` props `{ project: Project }`. Placeholder dạng "Tên dự án 1", `email@example.com`.

- [ ] **Step 1: Mở rộng `check-dist.mjs`** — assert `index.html` chứa `id="projects"`, `id="about"`, `id="experience"`, `id="contact"`, đúng 3 thẻ `data-project`, và `<a href="mailto:`.
- [ ] **Step 2: Chạy `npm run check`** — Expected: FAIL.
- [ ] **Step 3: Implement** — Hero có caret nhấp nháy (CSS animation; caret đứng yên khi reduced-motion), Nav sticky với anchor, grid dự án 1 cột (mobile) và 3 cột (từ 1024px), chống tràn ngang ở 360px.
- [ ] **Step 4: Chạy `npm run check`** — Expected: PASS. Chạy `npm run dev`, mở ở 360px và 1280px, xác nhận không tràn ngang và Tab thấy focus ring.
- [ ] **Step 5: Commit** — `git commit -m "feat: build home page sections"`.

### Task 4: Deploy GitHub Pages

**Files:**
- Create: `.github/workflows/deploy.yml`, `README.md`

- [ ] **Step 1: Viết workflow** — trigger `push` lên `main` và `workflow_dispatch`; dùng `actions/checkout`, `actions/setup-node` (Node 20), `npm ci`, `npm run check`, `actions/upload-pages-artifact` (path `dist`), job `deploy` dùng `actions/deploy-pages`; permissions `contents: read`, `pages: write`, `id-token: write`.
- [ ] **Step 2: README** — cách chạy, cách gắn domain (CNAME DNS trỏ `khaitrandinh.github.io`, thêm `public/CNAME`, đổi `base` thành `/`).
- [ ] **Step 3: Commit** — `git commit -m "ci: deploy to github pages"`.
- [ ] **Step 4: Tạo repo và push** — `gh repo create khaitrandinh/portfolio-jamestran --public --source=. --remote=origin --push`. (Hành động công khai: đã được người dùng duyệt.)
- [ ] **Step 5: Bật Pages** — `gh api -X POST repos/khaitrandinh/portfolio-jamestran/pages -f build_type=workflow`. Nếu trả 409 (đã bật) thì bỏ qua.
- [ ] **Step 6: Xác nhận deploy** — lần deploy đầu phải kích hoạt thủ công bằng `gh workflow run deploy.yml` (hoặc rerun run bị lỗi), vì run do push chạy trước khi Pages tồn tại. Sau đó `gh run watch` đến khi xanh, rồi `curl -sI https://khaitrandinh.github.io/portfolio-jamestran/` — Expected: `HTTP/2 200`.
