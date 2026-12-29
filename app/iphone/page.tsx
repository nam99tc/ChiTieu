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
      <p>Mỗi lần đóng app ngân hàng, iPhone sẽ hỏi vừa chi gì rồi ghi thẳng vào sổ. Không phải khoản chi thì bấm Huỷ.</p>
      <ol className="steps">
        <li>Mở app <b>Phím tắt</b>, vào <b>Tự động hoá</b>, tạo mới, chọn <b>Ứng dụng</b>.</li>
        <li>Chọn app ngân hàng, tích <b>Được đóng</b>, chọn <b>Chạy ngay</b>.</li>
        <li>Thêm tác vụ <b>Yêu cầu đầu vào</b>, kiểu Văn bản, câu hỏi: Vừa chi gì?</li>
        <li>Thêm tác vụ <b>Lấy nội dung của URL</b> với địa chỉ:<code>{proto}://{host}/api/quick</code></li>
        <li>Phương thức <b>POST</b>. Thêm tiêu đề <b>Authorization</b> với giá trị:<code>Bearer {shortcutToken(user)}</code></li>
        <li>Nội dung yêu cầu <b>JSON</b>, thêm trường văn bản tên <b>text</b>, giá trị là <b>Đầu vào được cung cấp</b>.</li>
        <li>Thêm tác vụ <b>Hiển thị thông báo</b> với kết quả vừa nhận.</li>
      </ol>
      <p className="hint">Mã này ghi được vào sổ dưới tên {user}, đừng gửi cho người khác. Đổi mật khẩu chung thì mã cũng đổi.</p>
    </>
  );
}
