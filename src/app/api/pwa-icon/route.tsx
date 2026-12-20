import { NextRequest } from "next/server";
import { ImageResponse } from "next/og";

export async function GET(req: NextRequest) {
  const sizeParam = Number(req.nextUrl.searchParams.get("size") || 192);
  const size = sizeParam === 512 ? 512 : 192;
  const svgSize = Math.round(size * 0.65);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0F172A",
        }}
      >
        <svg
          width={svgSize}
          height={svgSize}
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M10.5 29V12.5C10.5 11.6716 11.1716 11 12 11H14.6C15.172 11 15.695 11.325 15.948 11.838L23.5 27.1V29H19.4L14.5 19.1V29H10.5Z"
            fill="#FFFFFF"
          />
          <path
            d="M25.5 11H29.5V27.5C29.5 28.3284 28.8284 29 28 29H25.4C24.828 29 24.305 28.675 24.052 28.162L16.5 12.9V11H20.6L25.5 20.9V11Z"
            fill="#38BDF8"
          />
          <path d="M14.5 11L25.5 29H21.2L10.5 11H14.5Z" fill="#2563EB" />
        </svg>
      </div>
    ),
    {
      width: size,
      height: size,
    }
  );
}
