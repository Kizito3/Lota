import FeatureBlock from "./FeatureBlock";
import SectionHeading from "./SectionHeading";
import DebtVisual from "./visuals/DebtVisual";
import SalesVisual from "./visuals/SalesVisual";
import StockVisual from "./visuals/StockVisual";
import TeamVisual from "./visuals/TeamVisual";

const Features = () => {
  return (
    <section
      id="features"
      aria-labelledby="features-heading"
      className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28"
    >
      <SectionHeading
        id="features-heading"
        eyebrow="Features"
        title={
          <>
            Everything your shop needs, <em className="italic text-primary">in one place</em>
          </>
        }
        description="Sales, stock, customers, expenses and staff, connected. Record something once and every report stays up to date."
      />

      <div className="mt-16 grid gap-20 sm:mt-20 sm:gap-28">
        <FeatureBlock
          id="feature-sales"
          eyebrow="Sales and receipts"
          title="Record a sale in seconds"
          body="Search a product, set the quantity and take payment by cash, transfer, POS or a mix. Stock comes off the shelf automatically."
          points={[
            "Split one sale across cash, transfer and POS",
            "Part payments go straight to the customer's balance",
            "Receipts you can print or send on WhatsApp",
          ]}
          visual={<SalesVisual />}
          tone="emerald"
        />
        <FeatureBlock
          id="feature-stock"
          eyebrow="Inventory"
          title="Know what's on the shelf, without counting"
          body="Every sale, purchase and adjustment is recorded against the product, so your stock count is always current."
          points={[
            "Low-stock alerts before you run out",
            "Cost price and selling price on every product",
            "A full history of every stock movement",
          ]}
          visual={<StockVisual />}
          tone="mint"
          reverse
        />
        <FeatureBlock
          id="feature-debts"
          eyebrow="Customers and debts"
          title="See exactly who owes you"
          body="Sell on credit with confidence. Each customer's balance updates as they buy and pay, so nothing slips through."
          points={[
            "A running balance for every customer",
            "Record part payments as they come in",
            "Polite reminders over WhatsApp",
          ]}
          visual={<DebtVisual />}
          tone="gold"
        />
        <FeatureBlock
          id="feature-team"
          eyebrow="Staff"
          title="Let your team sell, safely"
          body="Give each person their own login and only the access their job needs. Every action is logged with who did it and when."
          points={[
            "Owner, manager, cashier and inventory roles",
            "Cashiers can sell without seeing your profit",
            "An activity log for every sale and stock change",
          ]}
          visual={<TeamVisual />}
          tone="emerald"
          reverse
        />
      </div>
    </section>
  );
};

export default Features;
