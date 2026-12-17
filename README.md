# Từ vựng mỗi ngày (PWA)

Ứng dụng học từ vựng tiếng Anh hằng ngày, dùng dữ liệu crawl từ halaenglish.com: 1038 từ, 6 nhóm, 50 chủ đề.
Lý do chọn phương pháp học, giao diện và công nghệ: xem [PHAN-TICH.md](PHAN-TICH.md).

**Công nghệ:** React 19 · TypeScript · Vite · Tailwind CSS v4 · **Liquid Glass UI** · vite-plugin-pwa (Workbox) · ts-fsrs · Zustand · React Router

## Dữ liệu từ vựng không nằm trong repo

Từ vựng, ví dụ và ảnh là nội dung của halaenglish.com, nên **không đưa lên repo công khai này**: `public/data/` và `public/img/` đều nằm trong `.gitignore`.
Sau khi clone, cần tự tạo lại từ file `vocab.json` (kết quả của crawler, không có trong repo) thì app mới có dữ liệu:

```powershell
npm install
npm run images -- D:\duong-dan\vocab.json   # tải ảnh gốc và nén sang WebP -> public/img/
npm run data -- D:\duong-dan\vocab.json     # tạo public/data/*.json cho app
```

Không truyền đường dẫn thì hai lệnh trên mặc định đọc `../output/vocab.json`, tức thư mục `output/` nằm cạnh thư mục app.

## Chạy

```powershell
npm run dev        # chạy khi phát triển: http://localhost:5173
npm run build      # build vào dist/
npm run preview    # chạy bản build, có service worker và dùng offline được
```

## Cập nhật dữ liệu

Crawl lại để có `vocab.json` mới, sau đó chạy lại `npm run images` (chỉ tải ảnh mới) và `npm run data`.

## Ảnh từ vựng

- Ảnh gốc là PNG khá nặng (trung bình khoảng 780 KB) trên storage.googleapis.com, và server này không cho phép CORS.
  `npm run images` tải ảnh gốc một lần vào `.image-cache/` (không đưa vào git), rồi nén thành WebP tối đa 512px vào `public/img/`.
  Mỗi ảnh còn khoảng 15–30 KB, được phục vụ cùng server với app.
- Chạy lại an toàn: ảnh đã có thì bỏ qua. Ảnh nào tải lỗi thì app tự dùng URL gốc.
- PWA cache mỗi ảnh lần đầu xem (CacheFirst). Ảnh không nằm trong precache, để lúc cài app nhẹ.

## Liquid Glass UI

- Thư viện được cài bằng lệnh `npx shadcn@4.24.1 add https://liquidglass.onemorethink.dev/r/liquid-glass.json` vào `src/components/liquid-glass/`.
  **Không sửa các file trong thư mục này**: hiệu ứng kính phụ thuộc vào các hằng số shader. Chỉ tùy biến qua props và class.
- Cần alias `@/` trỏ tới `src/` (đã cấu hình trong `vite.config.ts` và `tsconfig.json`), cùng `@ui-sdk/core` và `@ui-sdk/react`, ghim đúng bản `0.1.0-beta.13`.
- Quy tắc trong app:
  - **Giữ nguyên màu mặc định của thư viện.** Không truyền `material="tinted"` kèm `bg-*`, `highlightClassName`, `color` hay `tint` vào component kính.
    Đúng/sai trong bài trắc nghiệm hiển thị bằng biểu tượng ✓/✗ và trạng thái `disabled` có sẵn của thư viện.
  - Chỉ chỉnh kích thước và bố cục (`size`, `w-*`, `rounded-*`), đúng như tài liệu cho phép.
  - Kính chỉ dùng cho các nút và điều khiển. Các khung chứa là phần tử thường (`Panel`).
  - Nút kính trong (`GlassButton`, `GlassDialogTrigger`) dùng `tint={0}`, giống ví dụ trong tài liệu: trong suốt hẳn, chỉ còn viền và độ cong, ở cả chế độ sáng lẫn tối.
    `GlassSelect` không có prop `tint` nên giữ mặc định của thư viện.
  - **Không dùng `position: fixed` cho nền gradient (`Backdrop`).** Ảnh chụp trang mà kính dùng để khúc xạ (`dom-snapshot.ts`) vẽ mọi phần tử fixed sau cùng, đè lên nội dung, bất kể z-index.
    Khi đó kính chỉ thấy gradient: đen kịt ở chế độ tối, trắng đục ở chế độ sáng. Nền đang là `absolute` trong khung bọc `relative` ở `App.tsx`.
- Ảnh từ vựng giờ cùng server với app (xem mục "Ảnh từ vựng"), nên kính đọc được ảnh để khúc xạ và không còn lỗi CORS.
- `html, body { overflow-x: clip }`: canvas của `GlassInput` rộng hơn ô nhập 44px mỗi bên. Nếu không cắt, phần thò ra làm điện thoại thu nhỏ cả trang.

## Font

- **Be Vietnam Pro** cho toàn app, cài từ gói `@fontsource/be-vietnam-pro` và đóng gói cùng app, không gọi Google Fonts.
  Chỉ nạp các độ đậm app dùng (400, 400 nghiêng, 500, 600, 700, 800) trong `src/main.tsx`; đặt làm font chính qua `--font-sans` trong `src/index.css`.
- File `.woff2` (khoảng 320 KB) nằm trong precache của PWA, nên chạy được offline.

## Giao diện sáng / tối

- Mặc định **sáng**. Bật "Chế độ tối" trong Cài đặt (lưu cùng tiến độ, trong `settings.theme`).
- Dark mode chạy theo class `dark` trên `<html>` (`@custom-variant dark` trong `src/index.css`), không theo hệ điều hành.
  CSS đặt `color-scheme` theo class. Liquid Glass tự đổi màu theo đúng hai thứ này nên không cần chỉnh gì trong thư viện.
- Một đoạn script nhỏ trong `index.html` áp giao diện đã lưu trước khi trang vẽ, để không bị nháy sáng khi mở ở chế độ tối.
- **Hiệu ứng đổi giao diện** giống trang tài liệu Liquid Glass: `turnTheme()` trong `src/lib/theme.ts` gọi `sweepPage` với bộ số `TURN`, lấy nguyên từ tài liệu (docs/sweep, mục "A turn of its own").
  Trang nghiêng về phía trên trong 620 ms, rồi một dải sáng chạy xuống trong 2,7 s, giao diện mới hiện ra phía sau.
  Khi bật giảm chuyển động, hoặc trình duyệt không có WebGL2/View Transitions, giao diện đổi ngay, không có hiệu ứng.
  Thư viện không cho chạy chồng hai làn sóng (một làn kéo dài khoảng 4–6 s). Vì vậy nếu gạt ngược lại trong lúc làn trước chưa xong, công tắc vẫn đổi ngay, còn làn sóng ngược lại chạy khi làn trước kết thúc. Gạt nhiều lần liên tiếp thì chỉ lấy lựa chọn cuối cùng.

## Cấu trúc

- `scripts/build-data.mjs`: chuyển dữ liệu crawl thành dữ liệu cho app và tự tạo câu điền từ (1009/1038 từ có câu).
- `src/lib/srs.ts`: lịch ôn FSRS. App tự chấm điểm: sai → Again; gần đúng, dùng gợi ý hoặc trả lời chậm → Hard; đúng → Good.
- `src/lib/session.ts`: tạo buổi học (ôn từ đến hạn trước, sau đó học từ mới) và chọn dạng bài theo mức nhớ.
- `src/pages/Session.tsx`: màn học. Từ mới đi qua 4 bước: xem thẻ → chọn nghĩa → nghe → gõ lại. Câu sai được hỏi lại sau 3 câu.
- Tiến độ lưu trong localStorage (khóa `tu-vung-moi-ngay`). Có thể xuất/nhập file sao lưu trong Cài đặt.

## Triển khai

`dist/` là site tĩnh, đưa lên Netlify, Vercel, Cloudflare Pages hoặc GitHub Pages là chạy được. App dùng HashRouter nên không cần cấu hình rewrite.
PWA chỉ cài được khi chạy qua HTTPS hoặc localhost. Kính cần WebGL2; không có WebGL2 thì các nút vẫn hiện bằng CSS thường.

> Nội dung và hình ảnh thuộc halaenglish.com. Chỉ dùng cho học cá nhân. Muốn công khai app thì cần xin phép chủ nội dung.
