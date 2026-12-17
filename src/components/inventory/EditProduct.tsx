import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import AdjustStock from "./AdjustStock";
import ArchiveProductButton from "./ArchiveProductButton";
import MovementHistory from "./MovementHistory";
import ProductForm from "./ProductForm";

interface Props {
  business: Business;
  product: ProductDetail;
  categories: ProductCategory[];
  movements: StockMovement[];
}

const EditProduct = ({ business, product, categories, movements }: Props) => {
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
        <h1 className="font-display text-4xl tracking-tight sm:text-5xl">{product.name}</h1>
      </div>

      {product.trackStock ? (
        <>
          <AdjustStock businessId={business.id} product={product} />
          <MovementHistory movements={movements} unit={product.unit} />
        </>
      ) : null}
      <ProductForm business={business} categories={categories} product={product} />
      <div>
        <ArchiveProductButton
          businessId={business.id}
          businessSlug={business.slug}
          productId={product.id}
          name={product.name}
        />
      </div>
    </div>
  );
};

export default EditProduct;
