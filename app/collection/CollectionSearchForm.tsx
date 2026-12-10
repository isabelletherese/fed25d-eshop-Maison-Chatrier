const controlClass =
  "h-10 w-full min-w-0 border border-stone-300 bg-transparent px-3";

export default function CollectionSearchForm({
  q,
  category,
  sort,
}: {
  q: string;
  category: string;
  sort: string;
}) {
  return (
    <form
      action="/collection"
      method="get"
      className="grid gap-3 border-y border-stone-300 py-4 text-sm sm:grid-cols-[repeat(3,minmax(0,1fr))_auto] sm:items-end">
      <label className="grid gap-1">
        Category
        <select
          name="category"
          defaultValue={category}
          className={controlClass}>
          <option value="">All pieces</option>
          <option value="outerwear">Outerwear</option>
          <option value="tops">Tops</option>
          <option value="trousers">Trousers</option>
        </select>
      </label>
      <label className="grid gap-1">
        Search by name
        <input
          name="q"
          type="search"
          defaultValue={q}
          className={controlClass}
        />
      </label>
      <label className="grid gap-1">
        Sort by
        <select name="sort" defaultValue={sort} className={controlClass}>
          <option value="">Featured</option>
          <option value="price-asc">Price low to high</option>
          <option value="price-desc">Price high to low</option>
          <option value="name-asc">Name A–Z</option>
          <option value="name-desc">Name Z–A</option>
        </select>
      </label>
      <button
        type="submit"
        lang="sv"
        className="h-10 cursor-pointer border border-stone-300 px-4 hover:border-stone-600">
        Apply
      </button>
    </form>
  );
}
