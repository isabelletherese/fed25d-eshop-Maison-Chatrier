import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Our story | Maison Chatrier",
  description: "The Maison Chatrier vision for a wardrobe made to be worn and cared for over time.",
};

export default function OurStoryPage() {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-5 py-12 sm:px-8 sm:py-16">
      <h1 className="font-serif text-4xl sm:text-6xl">Our story</h1>
      <div className="mt-6 space-y-5 text-base leading-relaxed">
        <p>
          At Maison Chatrier, we imagine a timeless wardrobe built around pieces you
          reach for season after season. We start with silhouette and proportion:
          the line of a shoulder, the fall of a hem, and the way layers sit together.
        </p>
        <p>
          We design garments to be worn and cared for over time. For us,
          sustainability begins with an ambition for long use, in pieces that still feel at home
          in your wardrobe after years of wear.
        </p>
      </div>
    </main>
  );
}
