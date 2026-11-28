"use client";

import { useState } from "react";

type Category = { id: string; name: string };
type Entry = { id: string; category_id: string; name: string };

export function MatchEntryFields({ categories, entries, spanish }: { categories: Category[]; entries: Entry[]; spanish: boolean }) {
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const categoryEntries = entries.filter((entry) => entry.category_id === categoryId);
  return <>
    <label className="kit-field"><span>{spanish ? "Categoría" : "Category"}</span><select name="category_id" value={categoryId} onChange={(event) => setCategoryId(event.target.value)} required>
      {categories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}
    </select></label>
    <label className="kit-field"><span>{spanish ? "Equipo local" : "Home team"}</span><select name="home_entry_id" required>
      {categoryEntries.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
    </select></label>
    <label className="kit-field"><span>{spanish ? "Equipo visitante" : "Away team"}</span><select name="away_entry_id" required>
      {categoryEntries.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
    </select></label>
  </>;
}
