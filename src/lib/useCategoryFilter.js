import { useMemo, useState } from "react";

// Shared top-level category filter for every home layout. `selected` null = "All"
// (every category mixed, the default); otherwise the page narrows to that one
// top-level category. `multi` is false for a single-category store, so layouts
// can hide the switcher when there's nothing to switch between.
export function useCategoryFilter(config) {
  const all = config?.categories || [];
  const [selected, setSelected] = useState(null);
  const key = all.join("|");
  // When the picked category isn't in this store (e.g. config reloaded), fall
  // back to "all" so the page never ends up fetching an unknown category.
  const cats = useMemo(
    () => (selected && all.includes(selected) ? [selected] : all),
    [selected, key] // eslint-disable-line react-hooks/exhaustive-deps
  );
  return { all, selected, setSelected, cats, multi: all.length > 1 };
}
