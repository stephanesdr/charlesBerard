import { readFile } from "node:fs/promises";
import { join } from "node:path";

/**
 * Sert la vidéo de test (`tests/fixtures/sample.mp4`) à la page `/dev/media`.
 * Développement uniquement : 404 en production.
 * Gère les requêtes partielles (`Range`), que Safari exige pour lire une vidéo.
 */
export async function GET(request: Request) {
  if (process.env.NODE_ENV === "production") {
    return new Response(null, { status: 404 });
  }

  const { searchParams } = new URL(request.url);
  // `?file=missing` simule un fichier introuvable.
  if (searchParams.get("file") === "missing") {
    return new Response(null, { status: 404 });
  }

  const file = await readFile(
    join(process.cwd(), "tests", "fixtures", "sample.mp4"),
  );
  const headers = {
    "Content-Type": "video/mp4",
    "Accept-Ranges": "bytes",
    "Cache-Control": "no-store",
  };

  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "");
  if (!range) {
    return new Response(new Uint8Array(file), {
      headers: { ...headers, "Content-Length": String(file.length) },
    });
  }

  const last = file.length - 1;
  // `bytes=-N` : les N derniers octets.
  const start = range[1] ? Number(range[1]) : Math.max(0, file.length - Number(range[2]));
  const end = range[1] && range[2] ? Math.min(Number(range[2]), last) : last;

  if (start > end || start > last) {
    return new Response(null, {
      status: 416,
      headers: { "Content-Range": `bytes */${file.length}` },
    });
  }

  const chunk = file.subarray(start, end + 1);
  return new Response(new Uint8Array(chunk), {
    status: 206,
    headers: {
      ...headers,
      "Content-Range": `bytes ${start}-${end}/${file.length}`,
      "Content-Length": String(chunk.length),
    },
  });
}
