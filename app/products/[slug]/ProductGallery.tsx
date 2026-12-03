"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

type ProductGalleryProps = {
  name: string;
  photos: string[];
};

export default function ProductGallery({ name, photos }: ProductGalleryProps) {
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(0);
  const thumbnailRow = useRef<HTMLDivElement>(null);
  const [canScrollBack, setCanScrollBack] = useState(false);
  const [canScrollForward, setCanScrollForward] = useState(false);
  const showArrows = canScrollBack || canScrollForward;

  useEffect(() => {
    const row = thumbnailRow.current;
    if (!row) return;

    const updateArrows = () => {
      setCanScrollBack(row.scrollLeft > 1);
      setCanScrollForward(row.scrollLeft + row.clientWidth < row.scrollWidth - 1);
    };

    const observer = new ResizeObserver(updateArrows);
    observer.observe(row);
    row.addEventListener("scroll", updateArrows);
    updateArrows();

    return () => {
      observer.disconnect();
      row.removeEventListener("scroll", updateArrows);
    };
  }, [photos.length]);

  function scrollPhotos(direction: number) {
    const row = thumbnailRow.current;
    if (row) row.scrollBy({ left: direction * row.clientWidth });
  }

  const current = String(selectedPhotoIndex + 1).padStart(2, "0");
  const total = String(photos.length).padStart(2, "0");

  return (
    <section aria-label="Product photos" className="w-full min-w-0 max-w-[650px] self-start">
      <Image
        src={photos[selectedPhotoIndex]}
        alt={selectedPhotoIndex === 0 ? name : `${name}, view ${selectedPhotoIndex + 1}`}
        width={650}
        height={850}
        sizes="(min-width: 1445px) 650px, (min-width: 768px) 45vw, (min-width: 690px) 650px, calc(100vw - 2.5rem)"
        className="aspect-[13/17] w-full bg-stone-200 object-cover"
      />
      {photos.length > 1 && (
        <div className="mt-[15px] flex items-start justify-between gap-4 sm:pr-[45px]">
          <div className="relative min-w-0 flex-1">
            <div
              ref={thumbnailRow}
              className="flex gap-4 overflow-x-auto [scrollbar-width:none]"
            >
              {photos.map((photo, index) => (
                <button
                  key={`${photo}-${index}`}
                  type="button"
                  aria-label={`Show photo ${index + 1}`}
                  aria-pressed={selectedPhotoIndex === index}
                  onClick={() => setSelectedPhotoIndex(index)}
                  className="w-[72px] shrink-0 cursor-pointer border-b-2 border-transparent pb-0.5 aria-pressed:border-[#692e38] focus-visible:outline-2 focus-visible:-outline-offset-2 sm:w-[92px]"
                >
                  <Image
                    src={photo}
                    alt=""
                    width={92}
                    height={110}
                    sizes="(min-width: 640px) 92px, 72px"
                    className="aspect-[46/55] w-full bg-stone-200 object-cover"
                  />
                </button>
              ))}
            </div>
            {showArrows && (
              <>
                <button
                  type="button"
                  aria-label="Scroll photos backward"
                  disabled={!canScrollBack}
                  onClick={() => scrollPhotos(-1)}
                  className="absolute left-0 top-1/2 grid size-8 -translate-y-1/2 place-items-center border border-stone-300 bg-white text-ink disabled:opacity-40"
                >
                  <span aria-hidden="true">‹</span>
                </button>
                <button
                  type="button"
                  aria-label="Scroll photos forward"
                  disabled={!canScrollForward}
                  onClick={() => scrollPhotos(1)}
                  className="absolute right-0 top-1/2 grid size-8 -translate-y-1/2 place-items-center border border-stone-300 bg-white text-ink disabled:opacity-40"
                >
                  <span aria-hidden="true">›</span>
                </button>
              </>
            )}
          </div>
          <p aria-live="polite" className="mt-4 shrink-0 text-[10px] tabular-nums">
            {`${current} / ${total}`}
          </p>
        </div>
      )}
    </section>
  );
}
