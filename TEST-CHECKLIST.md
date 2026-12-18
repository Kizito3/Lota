# LOTA test walkthrough

Run this at http://localhost:3000 with `npm run dev`. Tick what works. For anything that fails, note the page, what you clicked and the exact message.

Use a new email address so you see what a real new customer sees. A new business starts on a 14-day Growth trial.

## 1. Website (signed out)

- [x] Home, Pricing and Blog load, and the header and footer links work.
- [x] The footer sits in columns on a laptop screen.
- [x] Pricing shows monthly prices, the yearly line, and only features that exist.
- [x] Terms and Privacy open and show your contact email.
- [x] Visiting `/app` while signed out sends you to sign in.

## 2. Account and setup

- [ ] Create an account. A short password is refused with a clear message.
- [ ] Complete the business setup and land on the dashboard.
- [ ] Sign out and sign back in.
- [ ] A wrong password shows an error.
- [ ] "Forgot password?" sends an email, the link opens, and the new password works.
- [ ] Opening the same reset link again is refused.

## 3. Inventory

- [ ] Add a product with a price, cost and opening stock of 10.
- [ ] Add a product with a photo.
- [ ] Edit a product's price.
- [ ] Add stock, then remove stock. The quantity is right each time.
- [ ] A product at or below its low-stock number shows as running low.

## 4. Sales and debts

- [ ] Sell 2 of the first product, paid in full. Stock drops from 10 to 8 (allow for any changes in step 3).
- [ ] Open the sale and check the receipt.
- [ ] Sell to a saved customer and pay only part. The rest shows as owed.
- [ ] Customers > "Owing money" lists that customer with the right amount.
- [ ] Record a payment on their profile. The debt goes down.
- [ ] Selling more than you have in stock is refused.
- [ ] Refund a sale. Stock returns, and the dashboard totals change.

## 5. Money and records

- [ ] Record an expense and see it in the list.
- [ ] Add a supplier, make a purchase order and receive it. Stock goes up and you owe the supplier.
- [ ] Pay the supplier. The balance goes down.
- [ ] Create an invoice and open its share link in a private window.
- [ ] Dashboard totals match what you just did.
- [ ] Reports match too: sales, profit, stock and debts.
- [ ] Activity shows who did what.

## 6. Staff

- [ ] Invite a cashier and copy the link.
- [ ] Join with a second email address in a private window.
- [ ] The cashier can record a sale.
- [ ] The cashier cannot see profit, expenses, reports or billing.
- [ ] Remove the cashier. They lose access.

## 7. Billing (Paystack test mode)

Test card: `4084 0840 8408 4081`, CVV `408`, any future expiry date. No real money moves.

- [ ] The Monthly / 6 months / Yearly switch changes the prices.
- [ ] Subscribe to Starter monthly. You return to Billing and it shows as your plan.
- [ ] The payment appears under Payments with the right amount.
- [ ] On Starter, the 21st customer is refused.
- [ ] On Starter, expenses, suppliers and invoices ask you to upgrade.
- [ ] Switch to Growth yearly. The amount and renewal date are right.
- [ ] Cancel. It says you keep access until the period ends.

## 8. On a phone

Use a real phone, or your browser's device view at 360px wide.

- [ ] The menu opens and every page can be reached.
- [ ] Nothing scrolls sideways, apart from wide tables.
- [ ] You can complete a sale comfortably.
- [ ] Forms are not hidden behind the keyboard.

## Not covered here

These need the live site or a database change:

- The Paystack webhook and automatic renewals (needs a public address).
- Read-only mode after a trial ends.
- `npm run build` (run it with the dev server closed).
