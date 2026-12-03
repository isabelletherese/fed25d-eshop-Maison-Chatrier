import { addressCountryCodes } from "@/lib/address-countries";
import { sql } from "@/lib/db";
import { getSignedInShopper } from "@/lib/supabase/session";

export async function POST(request: Request) {
  const shopper = await getSignedInShopper();
  if (!shopper) return Response.json({ error: "Sign in to save an address." }, { status: 401 });

  const body: Record<string, unknown> | null = await request.json().catch(() => null);
  const readField = (field: string) => {
    const value = body?.[field];
    return typeof value === "string" ? value.trim() : "";
  };

  const fullName = readField("fullName");
  const streetAddress = readField("streetAddress");
  const countryCode = body?.countryCode === undefined ? "SE" : readField("countryCode").toUpperCase();
  const region = readField("region") || null;
  const postcode = readField("postcode");
  const city = readField("city");
  const phoneNumber = readField("phoneNumber") || null;

  const fieldErrors: Record<string, string> = {};
  if (!fullName) fieldErrors.fullName = "Enter the recipient’s name.";
  if (!streetAddress) fieldErrors.streetAddress = "Enter the street address.";
  if (!addressCountryCodes.includes(countryCode)) fieldErrors.countryCode = "Select a country or territory.";
  if (countryCode === "SE" && !/^[0-9]{3} ?[0-9]{2}$/.test(postcode)) {
    fieldErrors.postcode = "Enter a five-digit Swedish postcode.";
  }
  if (!city) fieldErrors.city = "Enter the city.";
  if (Object.keys(fieldErrors).length) return Response.json({ fieldErrors }, { status: 400 });

  const savedPostcode = countryCode === "SE" ? postcode.replace(" ", "") : postcode || null;
  const [address] = await sql<{ id: string }[]>`
    insert into shipping_addresses (user_id, full_name, street_address, postcode, city, phone_number, country_code, region)
    values (${shopper.id}, ${fullName}, ${streetAddress}, ${savedPostcode}, ${city}, ${phoneNumber}, ${countryCode}, ${region})
    returning id
  `;

  return Response.json({ id: address.id }, { status: 201 });
}
