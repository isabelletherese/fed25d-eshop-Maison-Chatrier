"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { readBag, subscribeToBagChanges } from "@/lib/bag";

function getPieceCount() {
  return readBag().reduce((count, item) => count + item.quantity, 0);
}

function getServerPieceCount() {
  return 0;
}

export default function BagLink() {
  const count = useSyncExternalStore(subscribeToBagChanges, getPieceCount, getServerPieceCount);

  return <Link href="/bag" className="hover:underline">Bag{count > 0 && ` (${count})`}</Link>;
}
