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
    unitPriceOre: number;
    lineTotalOre: number;
  })[];
  totalOre: number;
};

const storageKey = "maison-chatrier-bag";
const promoStorageKey = "maison-chatrier-bag-promo";

export function readBag(): BagItem[] {
  return JSON.parse(localStorage.getItem(storageKey) ?? "[]");
}

export function saveBag(items: BagItem[]) {
  localStorage.setItem(storageKey, JSON.stringify(items));
  if (items.length === 0) saveBagPromo(null);
  window.dispatchEvent(new Event("bag-change"));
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
