import { readAddress } from "@/lib/address-input";
import { sql } from "@/lib/db";
import { getSignedInShopper } from "@/lib/supabase/session";

export async function POST(request: Request) {
  const shopper = await getSignedInShopper();
  if (!shopper) return Response.json({ error: "Sign in to save an address." }, { status: 401 });

  const { address: values, fieldErrors } = readAddress(await request.json().catch(() => null));
  if (Object.keys(fieldErrors).length) return Response.json({ fieldErrors }, { status: 400 });

  const [address] = await sql<{ id: string }[]>`
    insert into shipping_addresses (user_id, full_name, street_address, postcode, city, phone_number, country_code, region)
    values (${shopper.id}, ${values.fullName}, ${values.streetAddress}, ${values.postcode}, ${values.city}, ${values.phoneNumber}, ${values.countryCode}, ${values.region})
    returning id
  `;

  return Response.json({ id: address.id }, { status: 201 });
}
