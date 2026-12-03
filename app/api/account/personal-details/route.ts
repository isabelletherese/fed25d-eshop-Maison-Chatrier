import { sql } from "@/lib/db";
import { getSignedInShopper } from "@/lib/supabase/session";

export async function PATCH(request: Request) {
  const shopper = await getSignedInShopper();
  if (!shopper) return Response.json({ error: "Sign in to update your profile." }, { status: 401 });

  const { fullName, phoneNumber } = await request.json();
  const name = typeof fullName === "string" ? fullName.trim() : "";
  if (!name) return Response.json({ error: "Enter your name." }, { status: 400 });

  const phone = typeof phoneNumber === "string" ? phoneNumber.trim() || null : null;
  await sql`
    insert into shopper_profiles (user_id, full_name, phone_number)
    values (${shopper.id}, ${name}, ${phone})
    on conflict (user_id) do update
    set full_name = excluded.full_name, phone_number = excluded.phone_number
  `;

  return Response.json({ fullName: name, phoneNumber: phone });
}
