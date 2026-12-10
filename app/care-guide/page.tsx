import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Care guide | Maison Chatrier",
  description: "How to air and store your garments and care for wool and knits.",
};

export default function CareGuidePage() {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-5 py-12 sm:px-8 sm:py-16">
      <h1 className="font-serif text-4xl sm:text-6xl">Care guide</h1>
      <p className="mt-4 leading-relaxed">
        Always follow the garment’s care label if it differs from this guide.
      </p>
      <section className="mt-8">
        <h2 className="font-serif text-2xl">Airing</h2>
        <p className="mt-3 leading-relaxed">
          Air garments between wears in a ventilated place away from direct sunlight.
          Let them dry completely before putting them away.
        </p>
      </section>
      <section className="mt-8">
        <h2 className="font-serif text-2xl">Storage</h2>
        <p className="mt-3 leading-relaxed">
          Store clean, dry garments in a cool, dry wardrobe. Use broad hangers for
          tailored pieces and fold knitwear to help it hold its shape.
        </p>
      </section>
      <section className="mt-8">
        <h2 className="font-serif text-2xl">Wool and knits</h2>
        <p className="mt-3 leading-relaxed">
          If the label allows washing, use a detergent suitable for wool. Press out
          excess water with a towel without wringing, then reshape the garment and
          dry it flat.
        </p>
      </section>
    </main>
  );
}
