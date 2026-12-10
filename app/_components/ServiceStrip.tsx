import Link from "next/link";

const services = [
  {
    heading: "Complimentary Delivery",
    href: "/delivery-and-returns#delivery",
    description: "On every order, beautifully packaged.",
  },
  {
    heading: "Thoughtful Returns",
    href: "/delivery-and-returns#returns",
    description: "Within 30 days, at your leisure.",
  },
  {
    heading: "Personal Assistance",
    description: "A dedicated advisor, just for you.",
  },
];

export default function ServiceStrip() {
  return (
    <section
      aria-label="Boutique services"
      className="mx-auto w-full max-w-screen-2xl px-5 sm:px-12">
      <div className="grid gap-6 border-t border-stone-300 px-4 pb-12 pt-12 md:grid-cols-3 lg:gap-24">
        {services.map(({ heading, description, href }, index) => (
          <div
            key={heading}
            className={`text-center pb-4 md:pb-0 ${
              ["md:text-left", "md:text-center", "md:text-right"][index] ?? ""
            }`}>
            <h2 className="text-[0.6875rem] uppercase">
              {href ? <Link href={href} className="hover:underline">{heading}</Link> : heading}
            </h2>
            <p className="mt-3 text-xs text-stone-600">{description}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
