import {ImageResponse} from "next/og";
import {palettes} from "@/lib/palettes";

export const runtime = "edge";

async function loadFont(weight: number) {
  const css = await (await fetch(`https://fonts.googleapis.com/css2?family=Archivo:wght@${weight}&display=swap`)).text();
  const source = css.match(/src: url\((.+)\) format\('(opentype|truetype)'\)/);
  const response = source && (await fetch(source[1]));
  if (!response?.ok) throw new Error("failed to load font data");
  return response.arrayBuffer();
}

export async function GET() {
  try {
    const [regular, bold] = await Promise.all([loadFont(400), loadFont(600)]);
    return new ImageResponse(
      (
        <div style={{display: "flex", width: "100%", height: "100%", background: "#FFFFFF", color: "#101010", fontFamily: "Archivo"}}>
          <div style={{display: "flex", flexDirection: "column", justifyContent: "flex-end", width: 500, padding: 48}}>
            <div style={{fontSize: 92, fontWeight: 600, letterSpacing: -3}}>Palettes</div>
            <div style={{fontSize: 32, marginTop: 8}}>One color in, a readable theme out</div>
          </div>
          {palettes.map((palette) => (
            <div key={palette.id} style={{display: "flex", flexDirection: "column", width: 70}}>
              {palette.colors.map(({color}) => (
                <div key={color} style={{width: 70, height: 70, background: color}} />
              ))}
            </div>
          ))}
        </div>
      ),
      {
        width: 1200,
        height: 630,
        fonts: [
          {name: "Archivo", data: regular, weight: 400},
          {name: "Archivo", data: bold, weight: 600},
        ],
      }
    );
  } catch (error) {
    console.error(error);
    return new Response("Failed to generate the image", {status: 500});
  }
}
