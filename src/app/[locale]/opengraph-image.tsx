import { ImageResponse } from "next/og";

export const alt = "Mona Rezaei: websites, bots and apps";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Latin-only text: the default OG font has no Persian glyphs.
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 80,
          background: "#f2eeff",
          color: "#1e1347",
          position: "relative",
        }}
      >
        <div style={{ position: "absolute", right: -60, top: -60, width: 360, height: 360, borderRadius: 999, background: "#14b8a2" }} />
        <div style={{ position: "absolute", right: 220, bottom: -90, width: 300, height: 260, borderRadius: 80, background: "#ffb21e", transform: "rotate(-12deg)" }} />
        <div style={{ fontSize: 40, fontWeight: 700 }}>Mona Rezaei</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 88, fontWeight: 800, lineHeight: 1.05, maxWidth: 820 }}>
            Tell me your idea. I&apos;ll build it.
          </div>
          <div style={{ display: "flex", gap: 16, fontSize: 32 }}>
            <span style={{ background: "#6a3df0", color: "#fff", padding: "10px 28px", borderRadius: 999 }}>Websites</span>
            <span style={{ background: "#14b8a2", color: "#1e1347", padding: "10px 28px", borderRadius: 999 }}>Bots</span>
            <span style={{ background: "#ffb21e", color: "#1e1347", padding: "10px 28px", borderRadius: 999 }}>Apps</span>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
