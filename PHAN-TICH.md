# Phân tích trước khi xây dựng PWA học từ vựng hằng ngày

## 1. Dữ liệu đang có

- 1038 thẻ từ (969 từ/cụm từ khác nhau), 6 nhóm, 50 chủ đề; mỗi chủ đề 2–4 bài, mỗi bài khoảng 6–8 từ.
- Khoảng 2/3 là **cụm từ và collocation** ("meet a deadline", "turn a blind eye"). Đây là phần giúp người học đi từ B1 lên B2.
- Mỗi thẻ có từ, từ loại, IPA, nghĩa tiếng Việt, ảnh và các phần ví dụ (câu mẫu kèm bản dịch, tình huống, hội thoại, "Đến lượt bạn").
- Câu ví dụ đều có bản dịch đi kèm, nên app tự tạo được bài **điền từ vào câu** mà không phải soạn thêm.
- Dữ liệu không có file âm thanh. App dùng Web Speech API để đọc phát âm bằng giọng có sẵn trên máy.

## 2. Thị trường: mỗi app mạnh ở đâu

| App | Điểm mạnh | Điểm yếu | Học được gì |
|---|---|---|---|
| Duolingo | Thói quen hằng ngày: streak, mục tiêu ngày, bài ngắn | Ôn từ vựng chưa sâu | Có streak và mục tiêu ngày để người học quay lại |
| Anki | Thuật toán lặp lại ngắt quãng tốt nhất (FSRS) | Khó dùng, người học phải tự chấm "nhớ / quên" | Dùng FSRS, nhưng để app **tự chấm** thay người học |
| Quizlet | Dễ dùng, nhiều dạng bài | Lịch ôn đơn giản, nhiều tính năng phải trả phí | Kết hợp nhiều dạng bài: trắc nghiệm, nghe, gõ từ |
| Memrise | Tập trung vào ghi nhớ, có ngữ cảnh thật | Bị giới hạn trong kho từ có sẵn | Học từ **trong câu và tình huống**, không học từ đứng riêng |
| App Việt (TFlat, Học Vẹt…) | Giải nghĩa bằng tiếng Việt, gần gũi | Chủ yếu là flashcard lật thẻ | Giải nghĩa bằng tiếng Việt là lợi thế với người mới |

Lưu ý: phần lớn các bài so sánh tìm được là blog, nhiều bài do chính các app viết, nên chỉ dùng để định hướng.

## 3. Nghiên cứu nói gì về cách học hiệu quả

1. **Ôn ngắt quãng kèm tự nhớ lại** (spaced retrieval) hiệu quả hơn hẳn học dồn: một meta-analysis 29 nghiên cứu cho g = 0.74. Khoảng cách ôn tăng dần hay giữ đều thì kết quả không khác nhau đáng kể, quan trọng là có ngắt quãng.
2. **FSRS**, thuật toán mặc định mới của Anki, cần ít lượt ôn hơn SM‑2 để giữ cùng mức nhớ. Con số tiết kiệm khoảng 20–30% chủ yếu đến từ mô phỏng. Thư viện `ts-fsrs` đã cài đặt sẵn thuật toán này.
3. **Nhớ để nói/viết khác với nhận ra từ.** Trắc nghiệm giúp *nhận ra* từ khi gặp. Muốn *dùng* được từ thì phải tự nhớ ra và gõ lại. Luyện một chiều chỉ giúp được một phần cho chiều còn lại.
4. **Streak và mục tiêu ngày** giữ người học quay lại. Theo thử nghiệm A/B nội bộ của Duolingo, tách mục tiêu ngày khỏi streak làm tăng tỷ lệ quay lại sau 14 ngày. Đây là số liệu nội bộ, chỉ dùng để tham khảo.

## 4. Quyết định thiết kế

| Quyết định | Lý do |
|---|---|
| **Mỗi ngày khoảng 10 phút**: ôn các từ đến hạn trước, rồi học từ mới (mặc định 5 từ/ngày, chỉnh được) | Bài ngắn dễ duy trì; ưu tiên ôn để không quên từ cũ |
| **Từ mới học qua 4 bước**: xem thẻ (ảnh, IPA, nghe, câu ví dụ) → chọn nghĩa → nghe và chọn từ → gõ lại từ | Đi từ nhận ra đến tự nhớ ra |
| **Xen kẽ câu hỏi** của nhiều từ trong buổi học; câu sai được hỏi lại sau 3 câu | Tạo khoảng cách ôn ngay trong buổi học |
| **Dạng bài khó dần theo mức nhớ**: từ chưa vững → trắc nghiệm, nghe; từ đã vững → gõ từ, điền từ vào câu | Luyện cả nhận ra lẫn tự nhớ ra |
| **App tự chấm điểm FSRS**: sai → Quên; gần đúng, dùng gợi ý hoặc trả lời chậm → Khó; đúng → Tốt. Không dùng "Dễ" | Người mới thường tự đánh giá sai; mức "Dễ" đẩy lịch ôn ra quá xa |
| **Streak, vòng mục tiêu ngày, lịch hoạt động** | Tạo thói quen; mục tiêu ngày tách khỏi streak |
| **Lộ trình theo chủ đề**: người học chọn nhóm, app lấy từ mới theo thứ tự bài | Giữ nguyên cách sắp xếp chủ đề của dữ liệu gốc |
| **Chạy offline hoàn toàn**: dữ liệu được cache sẵn; ảnh được cache sau lần xem đầu; tiến độ lưu trên máy | PWA học được mọi lúc |
| **Xuất / nhập tiến độ** ra file JSON | Không có tài khoản nên cần cách sao lưu |

**Chưa làm:** nhắc học bằng push notification (cần server), chấm phát âm, đồng bộ nhiều máy.

## 5. Công nghệ và giao diện

- **React 19 + TypeScript + Vite**, **Tailwind CSS v4**, `vite-plugin-pwa` (Workbox), `ts-fsrs`, Zustand (lưu vào localStorage), React Router.
- **Liquid Glass UI** (https://liquidglass.onemorethink.dev): các component kính vẽ bằng WebGL2, cài bằng shadcn CLI vào `src/components/liquid-glass/` và **không sửa** các file này (đúng quy tắc của thư viện). Cách dùng:
  - Kính chỉ dùng cho **nút và các điều khiển**. Các khung chứa (thẻ thống kê, danh sách) là phần tử thường. `GlassCard` chỉ dùng cho thẻ nhỏ đặt trên nền màu.
  - Nền app là dải màu gradient, để kính "trong" có màu phía sau mà khúc xạ.
  - Mỗi hàng nút cao 40 hoặc 48 px, các nút cách nhau ít nhất 8 px. `GlassBadge` chỉ chứa một từ ngắn.

| Nhu cầu trong app | Component |
|---|---|
| Thanh điều hướng dưới (Hôm nay / Chủ đề / Thống kê / Cài đặt) | `GlassTabs` (chuyển trang) |
| Nút chính "Bắt đầu học", chuyển trang có hiệu ứng | `GlassButton` + `sweepPage` |
| Nút nghe, gợi ý, kiểm tra, các đáp án trắc nghiệm | `GlassButton` |
| Ô gõ từ (gõ lại từ, điền từ vào câu) | `GlassInput` |
| Chọn số từ/ngày, nhóm chủ đề | `GlassTabs`, `GlassSelect` |
| Tự động phát âm, tốc độ đọc | `Switch`, `RangeSlider` |
| Xuất / nhập tiến độ | `GlassButtonGroup` |
| Chi tiết từ, xác nhận xóa dữ liệu | `GlassDialog` |
| Thông báo ngắn | `GlassToaster` / `toast()` |
| Nhãn "Mới" trên thẻ từ | `GlassBadge` |

## 6. Bản quyền

Nội dung và ảnh thuộc halaenglish.com. App dùng cho **học cá nhân**. Muốn công khai hoặc phát hành, cần xin phép chủ nội dung. Ảnh hiện đang lấy trực tiếp từ storage của họ.

## Nguồn

- [Latimier et al. 2021 – meta-analysis spaced retrieval](https://link.springer.com/10.1007/s10648-020-09572-8)
- [Kim – L2 spacing meta-analysis (thesis)](https://ir.lib.uwo.ca/etd/8600/)
- [Anki FAQ – FSRS](https://docs.ankiweb.net/faqs/what-spaced-repetition-algorithm)
- [Diane – FSRS vs SM-2](https://www.diane.app/en/guides/fsrs-vs-sm2)
- [Duolingo – improving the streak](https://blog.duolingo.com/improving-the-streak)
- [Duolingo – how streaks keep learners committed](https://making.duolingo.com/how-streaks-keep-duolingo-learners-committed-to-their-language-goals)
- [Receptive vs productive retrieval (Kate Journal 2016)](https://www.jstage.jst.go.jp/article/katejournal/30/0/30_11/_article)
- [Webb – receptive and productive vocabulary learning](https://cambridge.org/core/journals/studies-in-second-language-acquisition/article/receptive-and-productive-vocabulary-learning-the-effects-of-reading-and-writing-on-word-knowledge/DDF362AE7B13D1949B1CD591DA2F3414)
- [So sánh app từ vựng 2026](https://learnenglish.life/compare/best-english-vocabulary-apps/), [Migaku – what actually works](https://migaku.com/blog/language-fun/language-learning-apps-comparison)
- [IDP Việt Nam – app học từ vựng](https://ielts.idp.com/vietnam/about/news-and-articles/article-english-vocabulary-learning-app)
- [Liquid Glass UI – tài liệu](https://liquidglass.onemorethink.dev/docs)
