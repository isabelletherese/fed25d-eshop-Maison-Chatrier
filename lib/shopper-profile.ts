import { sql } from "@/lib/db";

export async function getShopperProfile(shopperId: string) {
  const [profile] = await sql<{ full_name: string; phone_number: string | null }[]>`
    select full_name, phone_number from shopper_profiles where user_id = ${shopperId}
  `;
  return profile;
}
