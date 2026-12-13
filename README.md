# PhotoConnect — Nền tảng Chia sẻ Ảnh Cộng đồng

Trang web tải lên, lưu trữ và kết nối cộng đồng nhiếp ảnh theo chủ đề (Thiên nhiên, Chim chóc & Động thực vật, Con người, Vũ trụ & Thiên văn).

## Tính năng chính
- Tải ảnh từ máy tính, điện thoại hoặc chụp trực tiếp bằng camera.
- Lưu trữ dữ liệu cục bộ tự động bằng `localStorage` (giữ lại ảnh, lượt thích và cộng đồng đã tham gia).
- Xuất toàn bộ dữ liệu ra file `photoconnect-db.json` để sao lưu hoặc đưa lên GitHub.
- Giao diện sạch, màu xanh nhạt, thân thiện trên cả máy tính và điện thoại.

## Hướng dẫn liên kết & đưa lên GitHub Pages
1. Tạo repository mới trên GitHub (ví dụ: `photoconnect`).
2. Mở terminal tại thư mục dự án và chạy:
   ```bash
   git init
   git add .
   git commit -m "Khoi tao PhotoConnect"
   git branch -M main
   git remote add origin https://github.com/<ten-tai-khoan>/photoconnect.git
   git push -u origin main
   ```
3. Vào **Settings → Pages** trên GitHub, chọn nhánh `main` để bật trang web trực tuyến miễn phí.
