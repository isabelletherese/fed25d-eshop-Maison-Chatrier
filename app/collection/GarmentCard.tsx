import Image from "next/image";

const priceInSek = new Intl.NumberFormat("en-SE", {
  style: "currency",
  currency: "SEK",
});

export default function GarmentCard({
  imageSrc,
  name,
  color,
  priceOre,
}: {
  imageSrc: string;
  name: string;
  color: string;
  priceOre: number;
}) {
  return (
    <li>
      <Image
        src={imageSrc}
        alt={name}
        width={318}
        height={424}
        sizes="(min-width: 1024px) 25vw, 50vw"
        className="aspect-[3/4] w-full bg-stone-200 object-cover"
      />
      <div className="mt-2 flex flex-wrap justify-between gap-x-3 text-sm">
        <h2>{name}</h2>
        <span>{priceInSek.format(priceOre / 100)}</span>
      </div>
      <p className="mt-1 text-xs text-stone-600">{color}</p>
    </li>
  );
}
