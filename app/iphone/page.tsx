import { headers } from "next/headers";
import Link from "next/link";
import { requireUser, shortcutToken } from "@/lib/auth";

export default async function IphonePage() {
  const user = await requireUser();
  const h = await headers();
  const host = h.get("host") ?? "";
  const proto = h.get("x-forwarded-proto")?.split(",")[0] ?? "http";
  return (
    <>
      <header><h1>Cài cho iPhone của {user}</h1><Link href="/">Về sổ</Link></header>
      <h2>iOS 27 trở lên: tự có số tiền</h2>
      <p>Ngân hàng báo trừ tiền là số tiền có sẵn trong ô ghi, chỉ còn điền mua gì.</p>
      <ol className="steps">
        <li>Mở app <b>Phím tắt</b>, bấm <b>+</b>, vào mục <b>Tự động hoá</b>, chọn <b>Thông báo</b>, rồi chọn app ngân hàng.</li>
        <li>Thêm <b>Lấy nội dung của URL</b>:<code>{proto}://{host}/api/bank</code></li>
        <li>Bấm mũi tên cạnh địa chỉ. Phương thức <b>POST</b>, tiêu đề <b>Authorization</b>:<code>Bearer {shortcutToken(user)}</code></li>
        <li>Nội dung yêu cầu <b>JSON</b>, thêm trường văn bản tên <b>text</b>, giá trị là <b>Đầu vào phím tắt</b>, phần <b>Nội dung</b> của thông báo.</li>
        <li>Thêm <b>Hiển thị thông báo</b> với kết quả vừa nhận. Cho chạy không cần hỏi, cả khi máy khoá.</li>
      </ol>
      <h2>iOS 18: tự mở sổ khi đóng app ngân hàng</h2>
      <ol className="steps">
        <li>Mở app <b>Phím tắt</b>, vào <b>Tất cả phím tắt</b>, bấm <b>+</b>, đặt tên Chi tiêu.</li>
        <li>Tìm và thêm tác vụ <b>Mở URL</b>, dán địa chỉ:<code>{proto}://{host}</code></li>
        <li>Bấm <b>Xong</b>, sang <b>Tự động hoá</b>, tạo mới, chọn <b>Ứng dụng</b>.</li>
        <li>Chọn app ngân hàng, tích <b>Bị đóng</b> và <b>Chạy ngay lập tức</b>, bấm <b>Tiếp</b>.</li>
        <li>Trong <b>Phím tắt của tôi</b>, chọn <b>Chi tiêu</b>. Làm lại bước 3 đến 5 cho từng ngân hàng.</li>
      </ol>
      <details>
        <summary>Cách khác: hiện ô hỏi, không cần mở sổ</summary>
        <ol className="steps">
          <li>Trong phím tắt, thay Mở URL bằng <b>Yêu cầu đầu vào</b>, kiểu Văn bản, câu hỏi: Vừa chi gì?</li>
          <li>Thêm <b>Lấy nội dung của URL</b>:<code>{proto}://{host}/api/quick</code></li>
          <li>Bấm mũi tên cạnh địa chỉ. Phương thức <b>POST</b>, tiêu đề <b>Authorization</b>:<code>Bearer {shortcutToken(user)}</code></li>
          <li>Nội dung yêu cầu <b>JSON</b>, thêm trường văn bản tên <b>text</b>, giá trị là đầu vào ở bước 1.</li>
          <li>Thêm <b>Hiển thị thông báo</b> với kết quả vừa nhận.</li>
        </ol>
        <p className="hint">Mã này ghi được vào sổ dưới tên {user}, đừng gửi cho người khác. Đổi mật khẩu chung thì mã cũng đổi.</p>
      </details>
    </>
  );
}
