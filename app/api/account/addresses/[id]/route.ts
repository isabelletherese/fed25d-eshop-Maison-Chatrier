import { readAddress } from "@/lib/address-input";
import { sql } from "@/lib/db";
import { deliveryCountryCode, uuidPattern } from "@/lib/order-details";
import { getSignedInShopper } from "@/lib/supabase/session";

type AddressRoute = { params: Promise<{ id: string }> };
const unavailable = { error: "This address is no longer available." };

export async function PATCH(request: Request, { params }: AddressRoute) {
  const shopper = await getSignedInShopper();
  if (!shopper) return Response.json({ error: "Sign in to edit an address." }, { status: 401 });

  const { id } = await params;
  if (!uuidPattern.test(id)) return Response.json(unavailable, { status: 404 });

  const body = await request.json().catch(() => null);
  if (body && Object.hasOwn(body, "isPreferred")) {
    if (typeof body.isPreferred !== "boolean" || Object.keys(body).length !== 1) {
      return Response.json({ error: "Send only the preferred address checkbox state." }, { status: 400 });
    }
    const isPreferred: boolean = body.isPreferred;
    return sql.begin(async (transaction) => {
      // Serialize preference changes from different tabs for the same shopper.
      await transaction`select pg_advisory_xact_lock(hashtext(${shopper.id}))`;
      const [address] = await transaction<{ id: string }[]>`
        select id from shipping_addresses
        where id = ${id} and user_id = ${shopper.id} and country_code = ${deliveryCountryCode}
        for update
      `;
      if (!address) return Response.json(unavailable, { status: 404 });

      if (!isPreferred) {
        const [other] = await transaction`
          select id from shipping_addresses
          where user_id = ${shopper.id} and country_code = ${deliveryCountryCode} and id <> ${id}
          limit 1
        `;
        if (!other) {
          return Response.json({ error: "Your only saved address is preferred." }, { status: 409 });
        }
      }

      if (isPreferred) {
        await transaction`
          update shipping_addresses set is_preferred = false
          where user_id = ${shopper.id} and is_preferred and id <> ${id}
        `;
      }
      await transaction`update shipping_addresses set is_preferred = ${isPreferred} where id = ${id}`;
      return Response.json({ id: address.id, isPreferred });
    });
  }

  const { address, fieldErrors } = readAddress(body);
  if (Object.keys(fieldErrors).length) return Response.json({ fieldErrors }, { status: 400 });

  const [updated] = await sql<{ id: string }[]>`
    update shipping_addresses
    set full_name = ${address.fullName}, street_address = ${address.streetAddress}, postcode = ${address.postcode},
      city = ${address.city}, phone_number = ${address.phoneNumber}, country_code = ${address.countryCode},
      region = case when ${body?.region !== undefined} then ${address.region} else region end
    where id = ${id} and user_id = ${shopper.id}
    returning id
  `;

  if (!updated) return Response.json(unavailable, { status: 404 });
  return Response.json(updated);
}

export async function DELETE(_request: Request, { params }: AddressRoute) {
  const shopper = await getSignedInShopper();
  if (!shopper) return Response.json({ error: "Sign in to delete an address." }, { status: 401 });

  const { id } = await params;
  if (!uuidPattern.test(id)) return Response.json(unavailable, { status: 404 });

  const deleted = await sql.begin(async (transaction) => {
    await transaction`select pg_advisory_xact_lock(hashtext(${shopper.id}))`;
    const [address] = await transaction`
      delete from shipping_addresses
      where id = ${id} and user_id = ${shopper.id}
      returning id
    `;
    return address;
  });

  if (!deleted) return Response.json(unavailable, { status: 404 });
  return new Response(null, { status: 204 });
}
