import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

const bar = (width: number) => <div style={{ width, height: 14, borderRadius: 7, background: "#fff" }} />;

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", background: "#1d5c48", display: "flex", flexDirection: "column", justifyContent: "center", gap: 20, paddingLeft: 50 }}>
        {bar(80)}{bar(80)}{bar(46)}
      </div>
    ),
    size,
  );
}
