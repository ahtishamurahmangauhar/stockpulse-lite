# Retail KPI Definitions

- **Total Revenue**: Sum of `Quantity * Price` across all valid, non-cancelled transactions.
- **Total Orders**: Count of unique `Invoice` IDs after removing cancellations (invoices starting with 'C') and negative quantities.
- **Units Sold**: Sum of `Quantity` across valid transactions.
- **Average Order Value (AOV)**: `Total Revenue / Total Orders`.
- **Active Customers**: Count of unique known `CustomerID` values (excluding missing IDs mapped to -1).
- **Repeat Customer**: A customer with more than one unique `Invoice`.

*Note: Because the Online Retail II dataset does not contain product cost or stock-on-hand fields, profit and gross margin are intentionally not calculated.*
