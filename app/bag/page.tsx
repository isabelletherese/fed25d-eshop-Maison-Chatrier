import ShoppingBag from "./ShoppingBag";

export default function BagPage() {
  return (
    <main className="mx-auto w-full max-w-screen-2xl px-5 pb-20 pt-12 sm:px-12 lg:pb-32">
      <p className="mb-7 text-[0.625rem] uppercase">Your selection</p>
      <ShoppingBag>
        <h1 className="font-serif text-5xl leading-none sm:text-6xl">Shopping bag</h1>
      </ShoppingBag>
    </main>
  );
}
