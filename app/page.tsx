import Image from "next/image";
import Link from "next/link";

export default function Home() {
  return (
    <main className="flex-1">
      <section className="relative isolate overflow-hidden bg-ink text-white md:flex md:min-h-[min(58vw,47rem)] md:items-center">
        <div className="relative aspect-[905/705] md:absolute md:inset-y-0 md:right-0 md:aspect-auto md:w-2/3">
          <Image
            src="/catalog/home-hero.jpg"
            alt=""
            fill
            sizes="(min-width: 768px) 67vw, 100vw"
            className="object-cover"
          />
        </div>
        <div className="pointer-events-none absolute inset-0 hidden bg-linear-to-r from-ink via-ink/80 to-transparent md:block" />
        <div className="relative px-5 py-10 sm:px-12 md:max-w-[55%] md:py-20">
          <h1 className="max-w-[9ch] font-serif text-5xl leading-none md:text-7xl lg:text-8xl">
            The art of restraint.
          </h1>
          <p className="mt-4 text-sm">A study in silhouette, texture and quiet confidence.</p>
          <Link
            href="/collection"
            className="mt-7 inline-flex border border-white/60 bg-ink px-6 py-4 text-xs uppercase tracking-widest hover:bg-white hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            Explore the collection
          </Link>
        </div>
      </section>
      <section className="px-5 py-14 text-center sm:py-20">
        <h2 className="font-serif text-3xl sm:text-4xl">
          Essential by design. Exceptional by nature.
        </h2>
        <p className="mx-auto mt-4 max-w-lg text-sm">
          Maison Chatrier brings precise tailoring and effortless form together
          in pieces made to be lived in, kept, and loved.
        </p>
      </section>
    </main>
  );
}
