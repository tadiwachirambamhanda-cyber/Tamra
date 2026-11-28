import { runSync, SOURCES, type Source } from "@/lib/tamra/sync";

// A full sync is ~300 paced requests (~100/min); give the function room.
export const maxDuration = 300;
export const dynamic = "force-dynamic";

function pick(req: Request): Source[] | undefined {
  const q = new URL(req.url).searchParams.get("source");
  if (!q) return undefined;
  const list = q.split(",").filter((s): s is Source => (SOURCES as readonly string[]).includes(s));
  return list.length ? list : undefined;
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

/** Vercel Cron calls GET with `Authorization: Bearer ${CRON_SECRET}`. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const given = req.headers.get("authorization") ?? "";
  if (!secret || !safeEqual(given, `Bearer ${secret}`)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const r = await runSync(pick(req));
  return Response.json(r, { status: r.status === "ok" ? 200 : 500 });
}

/**
 * Manual trigger for the CEO.
 * TODO(ACCESS lane): guard this with the signed-in session and require profile.role === "ceo"
 * before calling runSync. Until that lands it refuses every request.
 */
export async function POST(req: Request) {
  void req;
  // TODO(ACCESS lane): replace this refusal with the CEO check, then `return Response.json(await runSync(pick(req)))`.
  return Response.json({ error: "not_implemented", message: "CEO guard pending (ACCESS lane)" }, { status: 501 });
}
