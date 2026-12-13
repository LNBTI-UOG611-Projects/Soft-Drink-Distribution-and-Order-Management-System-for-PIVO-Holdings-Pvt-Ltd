export function normalizeProductName(name) {
  return String(name ?? '').trim().toLowerCase();
}

export function validateProduct(
  values,
  products = [],
  currentProductId = null
) {
  const errors = {};

  const name = String(values.product_name ?? '').trim();
  const price = String(values.unit_price ?? '').trim();

  if (!name) {
    errors.product_name = 'Product name is required.';
  } else if (name.length > 150) {
    errors.product_name =
      'Product name must not exceed 150 characters.';
  } else {
    const duplicateExists = products.some(
      (product) =>
        product.id !== currentProductId &&
        normalizeProductName(product.product_name) ===
          normalizeProductName(name)
    );

    if (duplicateExists) {
      errors.product_name =
        'A product with this name already exists.';
    }
  }

  if (!price) {
    errors.unit_price = 'Unit price is required.';
  } else if (!/^\d+(\.\d{1,2})?$/.test(price)) {
    errors.unit_price =
      'Enter a valid price with up to two decimal places.';
  } else if (
    Number(price) < 0.01 ||
    Number(price) > 9999999999.99
  ) {
    errors.unit_price =
      'Unit price must be between 0.01 and 9,999,999,999.99.';
  }

  return errors;
}

export function normalizeProduct(values) {
  const description = String(
    values.description ?? ''
  ).trim();

  return {
    product_name: String(values.product_name ?? '').trim(),

    description: description || null,

    unit_price: Number(values.unit_price).toFixed(2),
  };
}
