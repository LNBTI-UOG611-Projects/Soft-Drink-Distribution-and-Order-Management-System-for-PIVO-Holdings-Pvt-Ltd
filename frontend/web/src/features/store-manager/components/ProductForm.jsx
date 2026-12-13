import { useState } from 'react';
import { validateProduct } from '../services/productValidation';

const inputStyle =
  'mt-2 w-full rounded-lg border border-slate-400 bg-white px-3 py-2.5 text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800';

export default function ProductForm({
  product,
  products,
  onSave,
  onCancel,
}) {
  const isEditing = Boolean(product);

  const [values, setValues] = useState({
    product_name: product?.product_name ?? '',
    description: product?.description ?? '',
    unit_price: product?.unit_price ?? '',
  });

  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState('');

  function handleChange(event) {
    const { name, value } = event.target;

    setValues((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: undefined,
    }));

    setSubmitError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (saving) return;

    const validationErrors = validateProduct(
      values,
      products,
      product?.id ?? null
    );

    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setSaving(true);
    setSubmitError('');

    try {
      await onSave(values);
    } catch (error) {
      setSubmitError(
        error.message || 'Unable to save the product.'
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">

      <h2 className="text-xl font-bold">
        {isEditing ? 'Edit product' : 'Register new product'}
      </h2>

      <p className="mt-2 text-sm text-slate-600">
        Fields marked with * are required.
      </p>

      <form
        noValidate
        onSubmit={handleSubmit}
        className="mt-6 max-w-2xl space-y-5"
      >

        <div>
          <label
            htmlFor="product-name"
            className="text-sm font-semibold"
          >
            Product name *
          </label>

          <input
            id="product-name"
            name="product_name"
            type="text"
            value={values.product_name}
            onChange={handleChange}
            required
            disabled={saving}
            aria-invalid={Boolean(errors.product_name)}
            aria-describedby={
              errors.product_name ? 'product-name-error' : undefined
            }
            className={inputStyle}
            placeholder="e.g. Mango Nectar"
          />

          {errors.product_name && (
            <p
              id="product-name-error"
              role="alert"
              className="mt-2 text-sm text-red-800"
            >
              {errors.product_name}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="product-description"
            className="text-sm font-semibold"
          >
            Description
          </label>

          <textarea
            id="product-description"
            name="description"
            rows={4}
            value={values.description}
            onChange={handleChange}
            disabled={saving}
            className={inputStyle}
            placeholder="Enter a brief product description"
          />
        </div>

        <div>
          <label
            htmlFor="product-price"
            className="text-sm font-semibold"
          >
            Unit price (LKR) *
          </label>

          <input
            id="product-price"
            name="unit_price"
            type="text"
            inputMode="decimal"
            value={values.unit_price}
            onChange={handleChange}
            required
            disabled={saving}
            aria-invalid={Boolean(errors.unit_price)}
            aria-describedby={
              errors.unit_price ? 'product-price-error' : undefined
            }
            className={inputStyle}
            placeholder="0.00"
          />

          {errors.unit_price && (
            <p
              id="product-price-error"
              role="alert"
              className="mt-2 text-sm text-red-800"
            >
              {errors.unit_price}
            </p>
          )}
        </div>

        {!isEditing && (
          <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
            New products are registered as active with zero
            initial stock. Stock receiving is handled separately.
          </div>
        )}

        {submitError && (
          <p
            role="alert"
            className="rounded-lg bg-red-50 p-4 text-sm text-red-900"
          >
            {submitError}
          </p>
        )}

        <div className="flex flex-wrap gap-3 border-t border-slate-200 pt-5">

          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-green-800 px-5 py-3 text-sm font-semibold text-white hover:bg-green-900 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800"
          >
            {saving
              ? 'Saving...'
              : isEditing
                ? 'Save changes'
                : 'Register product'}
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={onCancel}
            className="rounded-lg border border-slate-400 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800"
          >
            Cancel
          </button>

        </div>

      </form>

    </section>
  );
}
