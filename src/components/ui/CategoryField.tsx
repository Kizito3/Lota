"use client";

import { useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import OptionSelect from "@/components/ui/OptionSelect";

interface Category {
  id: string;
  name: string;
}

interface Props {
  id: string;
  categories: Category[];
  value: string;
  onChange: (value: string) => void;
  /** Saves a new category and resolves with it. Rejections are shown by the caller (e.g. a toast). */
  onCreate: (name: string) => Promise<Category>;
  placeholder?: string;
  newPlaceholder?: string;
  /** Show a "Clear" button, for fields where a category is optional. */
  clearable?: boolean;
  invalid?: boolean;
}

/** Pick a category, or type a new one and add it without leaving the form. */
const CategoryField = ({
  id,
  categories,
  value,
  onChange,
  onCreate,
  placeholder = "No category",
  newPlaceholder = "e.g. Drinks",
  clearable = false,
  invalid,
}: Props) => {
  const [added, setAdded] = useState<Category[]>([]);
  const [adding, setAdding] = useState(false);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");

  const options = [...categories, ...added.filter((item) => !categories.some((known) => known.id === item.id))].map(
    (category) => ({ value: category.id, label: category.name }),
  );

  const add = async () => {
    if (!name.trim() || creating) return;
    setCreating(true);
    try {
      const category = await onCreate(name);
      setAdded((current) => [...current, category]);
      onChange(category.id);
      setName("");
      setAdding(false);
    } catch {
      // The caller has already shown why it failed; keep the name so it can be corrected.
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="grid gap-2">
      <div className="flex gap-2">
        <div className="min-w-0 flex-1">
          <OptionSelect id={id} value={value} onChange={onChange} options={options} placeholder={placeholder} invalid={invalid} />
        </div>
        {clearable && value ? (
          <Button type="button" variant="ghost" className="h-11" onClick={() => onChange("")}>
            Clear
          </Button>
        ) : null}
        <Button type="button" variant="outline" className="h-11" onClick={() => setAdding((open) => !open)} aria-expanded={adding}>
          <Plus aria-hidden="true" />
          New
        </Button>
      </div>
      {adding ? (
        <div className="flex gap-2">
          <Input
            aria-label="New category name"
            placeholder={newPlaceholder}
            value={name}
            maxLength={80}
            className="h-11"
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => {
              // Enter adds the category, not the whole form.
              if (event.key === "Enter") {
                event.preventDefault();
                void add();
              }
            }}
          />
          <Button type="button" className="h-11" disabled={creating || !name.trim()} onClick={() => void add()}>
            {creating ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
            Add
          </Button>
        </div>
      ) : null}
    </div>
  );
};

export default CategoryField;
