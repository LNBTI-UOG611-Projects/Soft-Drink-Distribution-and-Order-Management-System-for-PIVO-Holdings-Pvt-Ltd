import {
  getAvailableStock,
  getStockStatus,
} from './productService.js';

export function getInventorySummary(products) {
  return products.reduce(
    (summary, product) => {
      const inventory = product.inventory;

      if (!inventory) {
        summary.unknownProducts += 1;
        return summary;
      }

      const onHand = inventory.quantity_on_hand;
      const reserved = inventory.quantity_reserved;
      const available = getAvailableStock(product);

      if (
        !Number.isInteger(onHand) ||
        !Number.isInteger(reserved) ||
        onHand < 0 ||
        reserved < 0 ||
        !Number.isInteger(available) ||
        available < 0
      ) {
        summary.unknownProducts += 1;
        return summary;
      }

      summary.totalOnHand += onHand;
      summary.totalReserved += reserved;
      summary.totalAvailable += available;

      const status = getStockStatus(product);

      if (status === 'unknown') {
        summary.unknownProducts += 1;
      }

      if (status === 'low_stock') {
        summary.lowStockProducts += 1;
      }

      if (status === 'out_of_stock') {
        summary.outOfStockProducts += 1;
      }

      return summary;
    },
    {
      totalOnHand: 0,
      totalReserved: 0,
      totalAvailable: 0,
      lowStockProducts: 0,
      outOfStockProducts: 0,
      unknownProducts: 0,
    }
  );
}

export function filterInventory(
  products,
  {
    search = '',
    stockStatus = 'all',
    productStatus = 'all',
  } = {}
) {
  const query = search.trim().toLowerCase();

  return products
    .filter((product) => {
      const matchesSearch = product.product_name
        .toLowerCase()
        .includes(query);

      const matchesStock =
        stockStatus === 'all' ||
        getStockStatus(product) === stockStatus;

      const matchesProductStatus =
        productStatus === 'all' ||
        product.status === productStatus;

      return (
        matchesSearch &&
        matchesStock &&
        matchesProductStatus
      );
    })
    .sort((a, b) =>
      a.product_name.localeCompare(b.product_name)
    );
}
