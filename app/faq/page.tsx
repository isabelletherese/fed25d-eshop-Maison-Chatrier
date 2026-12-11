import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "FAQ | Maison Chatrier",
  description: "Answers about delivery, returns, checkout, orders, and garment care.",
};

const questions = [
  {
    question: "Where do you deliver?",
    answer: "Delivery is complimentary within Sweden. Your pieces arrive in our signature packaging.",
    href: "/delivery-and-returns#delivery",
    linkText: "Read about delivery",
  },
  {
    question: "How long do I have to make a return?",
    answer: "Maison Chatrier offers a 30-day return window.",
    href: "/delivery-and-returns#returns",
    linkText: "Read about returns",
  },
  {
    question: "Can I place an order without an account?",
    answer: "You can check out as a guest. Enter your contact and delivery details at checkout.",
  },
  {
    question: "Where can I find my order confirmation?",
    answer: "After checkout, the confirmation page shows your order number and payment status. If you ordered as a guest, use the same browser to view it.",
  },
  {
    question: "How should I care for my garments?",
    answer: "Follow each garment’s care label. Our guide explains how to air and store garments and care for wool and knits.",
    href: "/care-guide",
    linkText: "Read our care guide",
  },
];

export default function FaqPage() {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-5 py-12 sm:px-8 sm:py-16">
      <h1 className="font-serif text-4xl sm:text-6xl">FAQ</h1>
      <div className="mt-8 divide-y divide-stone-300 border-y border-stone-300 text-sm">
        {questions.map(({ question, answer, href, linkText }) => (
          <details key={question} className="group py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 [&::-webkit-details-marker]:hidden">
              {question}
              <span aria-hidden="true">
                <span className="group-open:hidden">+</span>
                <span className="hidden group-open:inline">−</span>
              </span>
            </summary>
            <p className="mt-2 leading-relaxed text-stone-600">{answer}</p>
            {href && (
              <Link href={href} className="mt-2 inline-block underline underline-offset-2">
                {linkText}
              </Link>
            )}
          </details>
        ))}
      </div>
    </main>
  );
}
