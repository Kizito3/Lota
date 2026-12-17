import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import ProductForm from "./ProductForm";

interface Props {
  business: Business;
  categories: ProductCategory[];
}

const NewProduct = ({ business, categories }: Props) => {
  return (
    <div className="grid max-w-3xl gap-8">
      <div className="grid gap-3">
        <Link
          href={`/app/${business.slug}/inventory`}
          className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Inventory
        </Link>
        <h1 className="font-display text-4xl tracking-tight sm:text-5xl">Add a product</h1>
      </div>
      <ProductForm business={business} categories={categories} />
    </div>
  );
};

export default NewProduct;
