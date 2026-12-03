import { useState } from 'react';
import { formatVND } from '../utils/orderStatus.js';
import Button from './Button.jsx';
import FoodImage from './FoodImage.jsx';
import Modal from './Modal.jsx';
import QuantityStepper from './QuantityStepper.jsx';

/** Dish details as a dialog: large image, full description, choose a quantity then add to cart. */
export default function FoodDetailModal({ item, onClose, onAdd }) {
  const [quantity, setQuantity] = useState(1);
  if (!item) return null;

  return (
    <Modal open title={item.name} onClose={onClose}>
      <FoodImage item={item} className="mb-4 aspect-[16/9] w-full rounded-xl" />
      <p className="text-sm text-stone-500">{item.categoryName}</p>
      <p className="mt-2 text-stone-700">{item.description}</p>
      <p className="mt-4 text-xl font-semibold text-brand-700">{formatVND(item.price)}</p>
      {item.available ? (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <QuantityStepper value={quantity} onChange={setQuantity} />
          <Button onClick={() => onAdd(item, quantity)}>Add to cart · {formatVND(item.price * quantity)}</Button>
        </div>
      ) : (
        <p className="mt-5 rounded-lg bg-stone-100 px-4 py-3 text-sm text-stone-700">
          This dish is currently sold out. You can choose another dish from the menu.
        </p>
      )}
    </Modal>
  );
}
