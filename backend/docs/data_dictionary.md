# Online Retail II Data Dictionary

- `Invoice`: 6-digit integral number uniquely assigned to each transaction. If this code starts with 'C', it indicates a cancellation.
- `StockCode`: Product (item) code. 5-digit integral number uniquely assigned to each distinct product.
- `Description`: Product (item) name.
- `Quantity`: The quantities of each product (item) per transaction. Negative values indicate returns.
- `InvoiceDate`: The day and time when a transaction was generated.
- `Price` (or `UnitPrice`): Product price per unit in sterling (£).
- `CustomerID`: 5-digit integral number uniquely assigned to each customer.
- `Country`: The name of the country where a customer resides.
