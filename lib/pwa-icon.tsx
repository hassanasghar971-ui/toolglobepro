import { ImageResponse } from "next/og";

/* Draws the app icon. Maskable icons keep the letters smaller so Android can crop the edges safely. */
export function makeIcon(size: number, maskable: boolean) {
  const fontSize = Math.round(size * (maskable ? 0.32 : 0.42));
  const barWidth = Math.round(size * (maskable ? 0.22 : 0.3));
  const barHeight = Math.max(4, Math.round(size * 0.04));
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0f172a",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize,
              fontWeight: 800,
              color: "#ffffff",
              lineHeight: 1,
            }}
          >
            TG
          </div>
          <div
            style={{
              display: "flex",
              width: barWidth,
              height: barHeight,
              marginTop: Math.round(size * 0.05),
              borderRadius: barHeight,
              background: "#22c55e",
            }}
          />
        </div>
      </div>
    ),
    { width: size, height: size },
  );
}
