import Image from "next/image";
import Link from "next/link";
import HeroFilm from "./_components/HeroFilm";
import ServiceStrip from "./_components/ServiceStrip";

export default function Home() {
  return (
    <main className="flex-1">
      <section
        aria-label="Maison Chatrier"
        className="relative isolate aspect-square overflow-hidden bg-ink text-white md:max-[1301px]:aspect-auto md:max-[1301px]:min-h-[min(58vw,47rem)] min-[1301px]:aspect-video">
        <HeroFilm />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-ink/60 to-transparent" />
        <Link
          href="/collection"
          className="absolute bottom-10 left-5 inline-flex border border-white/60 bg-ink px-6 py-4 text-xs uppercase tracking-widest hover:bg-taupe-900 focus-visible:outline-2 focus-visible:outline-offset-4 sm:left-12">
          Explore the collection
        </Link>
      </section>
      <section className="px-5 py-14 text-center sm:py-20">
        <h1 className="font-serif text-3xl sm:text-4xl">
          Essential by design. Exceptional by nature.
        </h1>
        <p className="mx-auto mt-4 max-w-lg text-sm">
          Maison Chatrier brings precise tailoring and effortless form together
          in pieces made to be lived in, kept, and loved.
        </p>
      </section>
      <section
        aria-labelledby="atelier-title"
        className="mx-5 mb-10 grid bg-[#ebe9e1] md:grid-cols-[3fr_2fr] lg:mx-[3.4%]">
        <Image
          src="/catalog/atelier-worktable.jpg"
          alt="An artisan working with dark cloth at an atelier worktable"
          width={1440}
          height={960}
          sizes="(min-width: 768px) 56vw, 100vw"
          className="h-full w-full object-cover"
        />
        <div className="flex flex-col justify-center px-6 py-10 md:px-[12%] lg:py-14">
          <p className="text-[0.625rem] uppercase tracking-wide">The Maison / Savoir-faire</p>
          <h2 id="atelier-title" className="mt-6 font-serif text-3xl leading-tight lg:mt-10 lg:text-5xl">
            The hand behind the silhouette.
          </h2>
          <p className="mt-3 max-w-sm text-sm leading-snug">
            From the first line on paper to the final hand-finished seam, every
            piece begins with a belief: true luxury is felt, not announced.
          </p>
          <Link
            href="/savoir-faire"
            className="mt-8 self-start text-[0.625rem] uppercase tracking-wide hover:underline lg:mt-14">
            Inside the atelier <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </section>
      <ServiceStrip />
      <section
        aria-labelledby="newsletter-title"
        className="bg-[#191f21] text-white">
        <div className="mx-auto grid max-w-screen-2xl gap-8 px-5 pb-20 pt-12 sm:px-16 lg:grid-cols-[5fr_3fr]">
          <div>
            <h2
              id="newsletter-title"
              className="font-serif text-4xl sm:text-[2.5rem]">
              A letter from Maison
            </h2>
            <p className="mt-3 text-[0.8125rem]">
              New collections, intimate stories, and invitations. Occasionally,
              thoughtfully.
            </p>
          </div>
          <div className="lg:pt-6">
            <div className="flex items-center justify-between gap-4 border-b border-white/60 pb-5">
              <input
                type="email"
                aria-label="Your email address"
                placeholder="Your email address"
                disabled
                className="min-w-0 flex-1 text-[0.8125rem] placeholder:text-white"
              />
              <button
                type="button"
                disabled
                className="pr-3 text-[0.625rem] uppercase">
                Subscribe <span aria-hidden="true">→</span>
              </button>
            </div>
            <p className="mt-5 text-[0.625rem]">
              By subscribing, you agree to our Privacy Policy.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
