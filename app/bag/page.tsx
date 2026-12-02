import ServiceStrip from "../_components/ServiceStrip";
import ShoppingBag from "./ShoppingBag";

export default function BagPage() {
  return (
    <main className="flex flex-1 flex-col">
      <div className="mx-auto w-full max-w-screen-2xl flex-1 px-5 py-12 sm:px-12">
        <p className="mb-7 text-[0.625rem] uppercase">Your selection</p>
        <ShoppingBag>
          <h1 className="font-serif text-5xl leading-none sm:text-6xl">Shopping bag</h1>
        </ShoppingBag>
      </div>
      <ServiceStrip />
    </main>
  );
}
