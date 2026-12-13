import {
  validateProduct,
  normalizeProduct,
} from './productValidation.js';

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
  const inventory = product.inventory;

  if (!inventory) {
    return null;
  }

  const onHand = inventory.quantity_on_hand;
  const reserved = inventory.quantity_reserved;

  if (
    !Number.isInteger(onHand) ||
    !Number.isInteger(reserved) ||
    onHand < 0 ||
    reserved < 0 ||
    reserved > onHand
  ) {
    return null;
  }

  return onHand - reserved;
}

export function getStockStatus(product) {
  const available = getAvailableStock(product);

  if (available === null) {
    return 'unknown';
  }

  const reorderLevel = product.inventory.reorder_level;

  if (
    !Number.isInteger(reorderLevel) ||
    reorderLevel < 0
  ) {
    return 'unknown';
  }

  if (available === 0) {
    return 'out_of_stock';
  }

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

function ensureValidProduct(
  values,
  currentProductId = null
) {
  const errors = validateProduct(
    values,
    products,
    currentProductId
  );

  if (Object.keys(errors).length > 0) {
    throw new Error(Object.values(errors)[0]);
  }
}

function findProductIndex(productId) {
  const index = products.findIndex(
    (product) => product.id === productId
  );

  if (index === -1) {
    throw new Error('Product not found.');
  }

  return index;
}

export async function getProduct(productId) {
  const index = findProductIndex(productId);

  return structuredClone(products[index]);
}

export async function createProduct(values) {
  ensureValidProduct(values);

  const data = normalizeProduct(values);

  const nextId =
    Math.max(0, ...products.map((product) => product.id)) + 1;

  const product = {
    id: nextId,

    ...data,

    status: 'active',

    inventory: {
      quantity_on_hand: 0,
      quantity_reserved: 0,
      reorder_level: 0,
    },
  };

  products = [...products, product];

  return structuredClone(product);
}

export async function updateProduct(productId, values) {
  const index = findProductIndex(productId);

  const existing = products[index];

  const merged = {
    product_name: values.product_name ?? existing.product_name,

    description: Object.hasOwn(values, 'description')
      ? values.description
      : existing.description,

    unit_price: values.unit_price ?? existing.unit_price,
  };

ensureValidProduct(merged, productId);

  const data = normalizeProduct(merged);

  products[index] = {
    ...existing,
    ...data,
  };

  return structuredClone(products[index]);
}

export async function updateProductStatus(productId, status) {
  if (!['active', 'inactive'].includes(status)) {
    throw new Error('Invalid product status.');
  }

  const index = findProductIndex(productId);

  products[index] = {
    ...products[index],
    status,
  };

  return structuredClone(products[index]);
}
