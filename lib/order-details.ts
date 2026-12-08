export const deliveryFields = [
  { name: "firstName", label: "First name", autoComplete: "given-name" },
  { name: "lastName", label: "Last name", autoComplete: "family-name" },
  { name: "streetAddress", label: "Street address", autoComplete: "street-address" },
  { name: "city", label: "City", autoComplete: "address-level2" },
  { name: "postcode", label: "Postcode", autoComplete: "postal-code" },
] as const;

export const sek = new Intl.NumberFormat("en-SE", { style: "currency", currency: "SEK" });
export const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const checkoutEmailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const giftNoteLimit = 500;
export const deliveryCountryCode = "SE";

export function paymentStatusLabel(status: string | null) {
  if (status === "pending") return "Pending";
  if (status === "paid") return "Paid";
  if (status === "cancelled") return "Cancelled";
  return null;
}
