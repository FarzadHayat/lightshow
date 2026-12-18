import { readAudioInfo } from "@/server/audio-info";
import {
  audioDirBytes,
  audioExtFor,
  maxAudioBytesFromEnv,
  maxTotalAudioBytesFromEnv,
  saveAudio,
} from "@/server/audio-store";
import { listRecentAudio, registerAudioFile } from "@/server/db";
import {
  errorResponse,
  readBodyWithLimit,
  guardApiRequest,
} from "@/server/http";
import { ensureOwner, withOwnerCookie } from "@/server/owner";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * The music used by this browser's saved shows, newest first:
 * `{ tracks: Show["audio"][] }`. A track saved without a title or artist gets
 * them from the file's tags.
 */
export async function GET(request: Request): Promise<Response> {
  const refused = guardApiRequest(request, { write: false });
  if (refused) return refused;
  const { ownerId, setCookie } = ensureOwner(request);
  const tracks = await Promise.all(
    listRecentAudio(ownerId).map(async (track) => {
      if (track.title && track.artist) return track;
      const tags = await readAudioInfo(track.fileId);
      const title = track.title ?? tags.title;
      const artist = track.artist ?? tags.artist;
      return {
        ...track,
        ...(title ? { title } : {}),
        ...(artist ? { artist } : {}),
      };
    }),
  );
  const res = Response.json(
    { tracks },
    { headers: { "Cache-Control": "private, no-store" } },
  );
  return withOwnerCookie(res, setCookie);
}

/**
 * Upload an audio file as multipart form data with the file in the `file`
 * field. Accepts mp3, wav and m4a up to MAX_AUDIO_BYTES. Replies 201 with
 * `{ fileId, url }`, where `url` is `/api/audio/<fileId>`. Store `fileId` in
 * `show.audio.fileId`.
 */
export async function POST(request: Request): Promise<Response> {
  const refused = guardApiRequest(request, { write: true });
  if (refused) return refused;

  const maxBytes = maxAudioBytesFromEnv();
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > maxBytes) return tooLarge(maxBytes);

  // Count bytes as they arrive: Content-Length may be absent (chunked) or
  // wrong, and request.formData() would buffer an unbounded body.
  const raw = await readBodyWithLimit(request.body, maxBytes);
  if (raw === null) return tooLarge(maxBytes);

  let form: FormData;
  try {
    form = await new Response(raw, {
      headers: { "content-type": request.headers.get("content-type") ?? "" },
    }).formData();
  } catch {
    return errorResponse(
      400,
      "expected multipart/form-data with a `file` field",
    );
  }
  const file = form.get("file");
  if (!(file instanceof File))
    return errorResponse(400, "missing `file` field");
  if (file.size === 0) return errorResponse(400, "file is empty");
  const ext = audioExtFor(file.name, file.type);
  if (!ext) {
    return errorResponse(415, "unsupported audio type; use mp3, wav or m4a");
  }
  const maxTotal = maxTotalAudioBytesFromEnv();
  if (maxTotal !== null && (await audioDirBytes()) + file.size > maxTotal) {
    return errorResponse(507, "audio storage limit reached");
  }
  const { ownerId, setCookie } = ensureOwner(request);
  const fileId = await saveAudio(new Uint8Array(await file.arrayBuffer()), ext);
  registerAudioFile(fileId, ownerId);
  return withOwnerCookie(
    Response.json({ fileId, url: `/api/audio/${fileId}` }, { status: 201 }),
    setCookie,
  );
}

function tooLarge(maxBytes: number): Response {
  return errorResponse(413, `upload is larger than ${maxBytes} bytes`);
}
