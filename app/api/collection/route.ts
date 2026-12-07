import { collectionInput, searchCollection } from "@/lib/collection-search";

export async function GET(request: Request) {
  const input = collectionInput.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!input.success) {
    return Response.json({ error: "Invalid collection search." }, { status: 400 });
  }

  try {
    return Response.json(await searchCollection(input.data));
  } catch {
    return Response.json({ error: "Collection search is unavailable." }, { status: 503 });
  }
}
