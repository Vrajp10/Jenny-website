import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Jenny Digital Studio — Photography and videography studio in Raopura, Vadodara";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const logoBuffer = await readFile(
    path.join(process.cwd(), "public", "images", "logo.png")
  );
  const logoSrc = `data:image/png;base64,${logoBuffer.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0B1F3A",
          padding: "56px 64px",
          color: "#FFFFFF",
          borderTop: "12px solid #0a9bdc",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            backgroundColor: "#FFFFFF",
            borderRadius: "16px",
            padding: "16px 28px",
            alignSelf: "flex-start",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={logoSrc}
            alt="Jenny Digital Studio"
            height={68}
            style={{ objectFit: "contain" }}
          />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: "58px",
              fontWeight: 700,
              lineHeight: 1.12,
              maxWidth: "900px",
            }}
          >
            Photos and films for the days you want to keep
          </div>
          <div
            style={{
              fontSize: "28px",
              color: "#cde9f9",
            }}
          >
            Photography & videography studio in Raopura, Vadodara
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid rgba(255,255,255,0.2)",
            paddingTop: "22px",
            fontSize: "24px",
            color: "#e2e8f0",
          }}
        >
          <div>Phone: 98257 41686</div>
          <div style={{ color: "#0a9bdc", fontWeight: 600 }}>
            Raopura, Vadodara 390001
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
