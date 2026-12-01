import "server-only";
import { createHash, randomBytes } from "node:crypto";

export function guestOrderCookieName(orderId: string) {
  return `maison-order-${orderId.toLowerCase()}`;
}

export function makeGuestOrderToken() {
  return randomBytes(32).toString("hex");
}

export function hashGuestOrderToken(token: string | undefined) {
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return null;
  return createHash("sha256").update(token).digest("hex");
}
