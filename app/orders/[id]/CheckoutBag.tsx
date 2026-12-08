"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { readBag, saveBag, type BagItem } from "@/lib/bag";

export default function CheckoutBag({ confirmationUrl, paymentStatus, purchasedItems }: {
  confirmationUrl: string;
  paymentStatus: string | null;
  purchasedItems: BagItem[];
}) {
  const router = useRouter();

  useEffect(() => {
    if (localStorage.getItem(confirmationUrl) !== "checkout") return;
    if (paymentStatus === "pending") {
      const refresh = window.setInterval(() => router.refresh(), 2_000);
      return () => window.clearInterval(refresh);
    }

    localStorage.removeItem(confirmationUrl);
    if (paymentStatus !== "paid") return;

    const bag = readBag();
    const matchesOrder = bag.length === purchasedItems.length && bag.every((item) =>
      purchasedItems.some((purchased) =>
        purchased.productSizeId === item.productSizeId && purchased.quantity === item.quantity
      )
    );
    if (matchesOrder) saveBag([]);
  }, [confirmationUrl, paymentStatus, purchasedItems, router]);

  return null;
}
