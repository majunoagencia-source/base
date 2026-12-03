/** Mercado Pago signs the resource/request/timestamp manifest, not the JSON body. */
export async function verifyMercadoPagoSignature(
  resourceId: string,
  requestId: string,
  header: string,
  secret: string,
  nowSeconds = Math.floor(Date.now() / 1000),
): Promise<boolean> {
  if (
    !secret ||
    !/^[a-z0-9-]{1,120}$/i.test(resourceId) ||
    !/^[a-z0-9-]{1,160}$/i.test(requestId)
  ) {
    return false;
  }
  const parts = header.split(",").map((p) => p.trim());
  const times = parts.filter((p) => p.startsWith("ts="));
  const hashes = parts.filter((p) => p.startsWith("v1="));
  if (times.length !== 1 || hashes.length !== 1) {
    return false;
  }
  const timestamp = times[0]?.slice(3) ?? "";
  const signature = hashes[0]?.slice(3) ?? "";
  if (!/^\d{1,13}$/.test(timestamp) || !/^[a-f0-9]{64}$/i.test(signature)) {
    return false;
  }
  const seconds = Number(timestamp) > 1e12 ? Number(timestamp) / 1000 : Number(timestamp);
  if (!Number.isFinite(seconds) || Math.abs(nowSeconds - seconds) > 300) {
    return false;
  }
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const manifest = `id:${resourceId.toLowerCase()};request-id:${requestId};ts:${timestamp};`;
  const digest = new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(manifest)));
  let difference = 0;
  for (const [i, byte] of digest.entries()) {
    difference |= byte ^ parseInt(signature.slice(i * 2, i * 2 + 2), 16);
  }
  return difference === 0;
}

export async function limitedBody(request: Request, maxBytes = 1_048_576): Promise<string> {
  if (Number(request.headers.get("content-length") ?? 0) > maxBytes) {
    throw new Error("Payload too large");
  }
  const reader = request.body?.getReader();
  if (!reader) {
    return "";
  }
  const chunks: Array<Uint8Array> = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    size += value.length;
    if (size > maxBytes) {
      await reader.cancel();
      throw new Error("Payload too large");
    }
    chunks.push(value);
  }
  const joined = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    joined.set(chunk, offset);
    offset += chunk.length;
  }
  return new TextDecoder().decode(joined);
}
