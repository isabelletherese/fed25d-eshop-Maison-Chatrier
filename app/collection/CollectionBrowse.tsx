"use client";

import { useEffect, useRef, useState, type ChangeEvent, type MouseEvent, type ReactNode } from "react";
import type { CollectionPage } from "@/lib/collection-search";
import CollectionResults from "./CollectionResults";

const filterNames = ["q", "category", "sort"] as const;

export default function CollectionBrowse({
  initialQuery,
  form,
  children,
}: {
  initialQuery: string;
  form: ReactNode;
  children: ReactNode;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState(initialQuery);
  const [response, setResponse] = useState<{ query: string; results: CollectionPage | null }>();

  useEffect(() => {
    function restoreFromUrl() {
      const params = new URLSearchParams(window.location.search);
      const form = container.current?.querySelector("form");
      for (const name of filterNames) {
        const field = form?.elements.namedItem(name);
        if (field instanceof HTMLInputElement || field instanceof HTMLSelectElement) {
          field.value = params.get(name) ?? "";
        }
      }
      setQuery(collectionQuery(params));
    }

    window.addEventListener("popstate", restoreFromUrl);
    return () => window.removeEventListener("popstate", restoreFromUrl);
  }, []);

  useEffect(() => {
    if (query === initialQuery) return;

    const controller = new AbortController();
    fetch(`/api/collection?${query}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Collection search failed.");
        const results: CollectionPage = await response.json();
        if (!controller.signal.aborted) setResponse({ query, results });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResponse({ query, results: null });
      });
    return () => controller.abort();
  }, [query, initialQuery]);

  function updateSearch(event: ChangeEvent<HTMLDivElement>) {
    const field = event.target;
    if (!(field instanceof HTMLInputElement || field instanceof HTMLSelectElement) || !field.form) return;

    const values = new FormData(field.form);
    const url = new URL(window.location.href);
    for (const name of filterNames) {
      const value = values.get(name);
      if (typeof value === "string" && value) url.searchParams.set(name, value);
      else url.searchParams.delete(name);
    }
    url.searchParams.delete("page");
    window.history.replaceState(null, "", url);
    setQuery(collectionQuery(url.searchParams));
  }

  function changePage(event: MouseEvent<HTMLDivElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
      event.shiftKey || event.altKey || !(event.target instanceof Element)) return;

    const link = event.target.closest<HTMLAnchorElement>("a[data-collection-page]");
    if (!link) return;

    event.preventDefault();
    const url = new URL(window.location.href);
    const page = new URL(link.href).searchParams.get("page") ?? "1";
    url.searchParams.set("page", page);
    window.history.pushState(null, "", url);
    setQuery(collectionQuery(url.searchParams));
  }

  return (
    <div ref={container} onChange={updateSearch} onClick={changePage}>
      {form}
      {query === initialQuery ? children : (
        <CollectionResults results={response?.query === query ? response.results : undefined} query={query} />
      )}
    </div>
  );
}

function collectionQuery(params: URLSearchParams) {
  return new URLSearchParams({
    q: params.get("q") ?? "",
    category: params.get("category") ?? "",
    sort: params.get("sort") ?? "",
    page: params.get("page") ?? "1",
  }).toString();
}
