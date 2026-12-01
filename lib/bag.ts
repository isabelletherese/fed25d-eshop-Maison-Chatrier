export type BagItem = {
  productSizeId: string;
  quantity: number;
};

export type BagQuote = {
  lines: (BagItem & {
    name: string;
    size: string;
    color: string;
    photoPath: string;
    stock: number;
    unitPriceOre: number;
    lineTotalOre: number;
  })[];
  totalOre: number;
};

export function bagStockMessage(line: { stock: number; quantity: number }) {
  if (line.quantity <= line.stock) return null;
  return line.stock === 0 ? "Sold out." : `Only ${line.stock} available.`;
}

const storageKey = "maison-chatrier-bag";
const promoStorageKey = "maison-chatrier-bag-promo";
const giftStorageKey = "maison-chatrier-bag-gift";

export function readBag(): BagItem[] {
  return JSON.parse(localStorage.getItem(storageKey) ?? "[]");
}

export function saveBag(items: BagItem[]) {
  localStorage.setItem(storageKey, JSON.stringify(items));
  if (items.length === 0) {
    saveBagPromo(null);
    saveBagGift(false);
  }
  window.dispatchEvent(new Event("bag-change"));
}

export function readBagGift() {
  return localStorage.getItem(giftStorageKey) === "true";
}

export function saveBagGift(isGift: boolean) {
  if (isGift) {
    localStorage.setItem(giftStorageKey, "true");
  } else {
    localStorage.removeItem(giftStorageKey);
  }
}

export function readBagPromo() {
  return localStorage.getItem(promoStorageKey);
}

export function saveBagPromo(code: string | null) {
  if (code === null) {
    localStorage.removeItem(promoStorageKey);
  } else {
    localStorage.setItem(promoStorageKey, code);
  }
}

export function subscribeToBagChanges(onChange: () => void) {
  window.addEventListener("bag-change", onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener("bag-change", onChange);
    window.removeEventListener("storage", onChange);
  };
}

// Catalog calls this from the product page's add-to-bag control.
export function addToBag(productSizeId: string, quantity: number) {
  const items = readBag();
  const existing = items.find((item) => item.productSizeId === productSizeId);
  if (existing) {
    existing.quantity += quantity;
  } else {
    items.push({ productSizeId, quantity });
  }
  saveBag(items);
}
