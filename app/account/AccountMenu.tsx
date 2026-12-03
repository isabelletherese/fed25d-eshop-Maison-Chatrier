import Link from "next/link";
import SignOutButton from "@/app/sign-in/SignOutButton";

const links = [
  { href: "/account", label: "Account overview" },
  { href: "/orders", label: "My orders" },
  { href: "/account/personal-details", label: "Personal details" },
];

export default function AccountMenu({ currentPath }: { currentPath: string }) {
  return (
    <nav aria-label="Account" className="flex flex-col items-stretch gap-3 text-xs md:col-start-1 md:row-start-1">
      {links.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={currentPath === href ? "page" : undefined}
          className={currentPath === href
            ? "border-l-2 border-[#532632] bg-[#ebe9e1] px-5 py-4 text-[#532632]"
            : "px-5 py-4 hover:underline"}
        >
          {label}
        </Link>
      ))}
      <button type="button" disabled className="px-5 py-4 text-left text-stone-600">Address book</button>
      <button type="button" disabled className="px-5 py-4 text-left text-stone-600">Wishlist</button>
      <div className="px-5 py-4 text-left"><SignOutButton /></div>
    </nav>
  );
}
