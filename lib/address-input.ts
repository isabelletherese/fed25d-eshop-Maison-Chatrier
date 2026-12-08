import { deliveryCountryCode } from "@/lib/order-details";

export function readAddress(body: Record<string, unknown> | null) {
  const readField = (field: string) => {
    const value = body?.[field];
    return typeof value === "string" ? value.trim() : "";
  };

  const fullName = readField("fullName");
  const streetAddress = readField("streetAddress");
  const countryCode = body?.countryCode === undefined ? deliveryCountryCode : readField("countryCode").toUpperCase();
  const region = readField("region") || null;
  const postcode = readField("postcode");
  const city = readField("city");
  const phoneNumber = readField("phoneNumber") || null;

  const fieldErrors: Record<string, string> = {};
  if (!fullName) fieldErrors.fullName = "Enter the recipient’s name.";
  if (!streetAddress) fieldErrors.streetAddress = "Enter the street address.";
  if (countryCode !== deliveryCountryCode) fieldErrors.countryCode = "We only deliver within Sweden.";
  if (!/^[0-9]{3} ?[0-9]{2}$/.test(postcode)) {
    fieldErrors.postcode = "Enter a five-digit Swedish postcode.";
  }
  if (!city) fieldErrors.city = "Enter the city.";
  const normalizedPostcode = postcode.replace(" ", "");
  return {
    fieldErrors,
    address: { fullName, streetAddress, postcode: normalizedPostcode, city, phoneNumber, countryCode, region },
  };
}
