const initialProducts = [
  {
    id: 1,
    product_name: 'Mango Nectar',
    description: 'Mango flavoured beverage',
    unit_price: '180.00',
    status: 'active',
    inventory: {
      quantity_on_hand: 200,
      quantity_reserved: 30,
      reorder_level: 40,
    },
  },
  {
    id: 2,
    product_name: 'Mixed Fruit Juice',
    description: 'Mixed fruit beverage',
    unit_price: '200.00',
    status: 'active',
    inventory: {
      quantity_on_hand: 150,
      quantity_reserved: 20,
      reorder_level: 30,
    },
  },
  {
    id: 3,
    product_name: 'Wood Apple Juice',
    description: 'Wood apple beverage',
    unit_price: '220.00',
    status: 'active',
    inventory: {
      quantity_on_hand: 40,
      quantity_reserved: 15,
      reorder_level: 30,
    },
  },
  {
    id: 4,
    product_name: 'Aloe Vera Drink',
    description: 'Refreshing aloe vera beverage',
    unit_price: '190.00',
    status: 'active',
    inventory: {
      quantity_on_hand: 0,
      quantity_reserved: 0,
      reorder_level: 25,
    },
  },
  {
    id: 5,
    product_name: 'Orange Drink',
    description: 'Orange flavoured beverage',
    unit_price: '160.00',
    status: 'active',
    inventory: {
      quantity_on_hand: 170,
      quantity_reserved: 20,
      reorder_level: 35,
    },
  },
  {
    id: 6,
    product_name: 'Lime Soda',
    description: 'Lime flavoured soft drink',
    unit_price: '150.00',
    status: 'inactive',
    inventory: {
      quantity_on_hand: 20,
      quantity_reserved: 0,
      reorder_level: 10,
    },
  },
];

let products = structuredClone(initialProducts);

export async function getProducts() {
  return structuredClone(products);
}

export function getAvailableStock(product) {
  if (!product.inventory) {
    return null;
  }

  return (
    product.inventory.quantity_on_hand -
    product.inventory.quantity_reserved
  );
}

export function getStockStatus(product) {
  const available = getAvailableStock(product);

  if (available === null || available < 0) {
    return 'unknown';
  }

  if (available === 0) {
    return 'out_of_stock';
  }

  const reorderLevel = product.inventory.reorder_level;

  if (reorderLevel > 0 && available <= reorderLevel) {
    return 'low_stock';
  }

  return 'in_stock';
}

export function getProductSummary(items) {
  const activeProducts = items.filter(
    (product) => product.status === 'active'
  );

  return {
    totalProducts: items.length,

    activeProducts: activeProducts.length,

    availableUnits: activeProducts.reduce(
      (total, product) =>
        total + (getAvailableStock(product) ?? 0),
      0
    ),

    outOfStock: activeProducts.filter(
      (product) => getStockStatus(product) === 'out_of_stock'
    ).length,

    attentionProducts: activeProducts.filter(
      (product) => getStockStatus(product) !== 'in_stock'
    ),
  };
}
