export function resolve(specifier, context, nextResolve) {
  return nextResolve(
    specifier === "server-only" ? "next/dist/compiled/server-only/empty.js" : specifier,
    context,
  );
}
