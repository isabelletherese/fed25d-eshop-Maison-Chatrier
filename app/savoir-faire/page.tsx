import type { Metadata } from "next";
import Image from "next/image";

export const metadata: Metadata = {
  title: "Savoir-faire | Maison Chatrier",
  description: "From the first choice of cloth to the final stitch, discover how a garment takes shape.",
};

export default function SavoirFaire() {
  return (
    <main className="mx-auto w-full max-w-screen-2xl flex-1 px-5 pb-16 sm:px-12">
      <header className="mx-auto max-w-xl py-12 text-center sm:py-16">
        <h1 className="font-serif text-4xl sm:text-6xl">Savoir-faire</h1>
        <p className="mt-4 text-sm leading-relaxed">
          A garment takes shape through a series of quiet decisions, from the
          first choice of cloth to the final stitch.
        </p>
      </header>
      <section aria-label="Cloth and pattern" className="grid bg-[#ebe9e1] md:grid-cols-2">
        <Image
          src="/catalog/atelier-worktable.jpg"
          alt="An artisan working with dark cloth at an atelier worktable"
          width={1440}
          height={960}
          sizes="(min-width: 768px) 50vw, 100vw"
          className="h-full w-full object-cover"
        />
        <div className="space-y-7 self-center px-6 py-10 lg:px-14">
          <div>
            <h2 className="font-serif text-3xl">Materials</h2>
            <p className="mt-2 text-sm leading-relaxed">
              The weight and drape of the cloth guide the silhouette. A firm weave
              can hold a clean shoulder, while a softer cloth falls more freely.
            </p>
          </div>
          <div>
            <h2 className="font-serif text-3xl">Patternmaking</h2>
            <p className="mt-2 text-sm leading-relaxed">
              The design is drawn as flat pieces, then cut and fitted in a first
              sample. Small adjustments to seams and balance refine the way it hangs.
            </p>
          </div>
        </div>
      </section>
      <section aria-label="Construction and finishing" className="mt-8 grid bg-[#ebe9e1] md:grid-cols-2">
        <Image
          src="/catalog/atelier-stitching.jpg"
          alt="Close-up of hand stitching along a seam in charcoal wool"
          width={1440}
          height={960}
          sizes="(min-width: 768px) 50vw, 100vw"
          className="h-full w-full object-cover md:order-last"
        />
        <div className="space-y-7 self-center px-6 py-10 lg:px-14">
          <div>
            <h2 className="font-serif text-3xl">Sewing</h2>
            <p className="mt-2 text-sm leading-relaxed">
              The cut pieces are joined in sequence. Pressing each seam as it
              is sewn helps give the finished garment its shape.
            </p>
          </div>
          <div>
            <h2 className="font-serif text-3xl">Finishing</h2>
            <p className="mt-2 text-sm leading-relaxed">
              Hems, linings and fastenings receive the final attention. The
              garment is pressed once more and checked inside and out.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
