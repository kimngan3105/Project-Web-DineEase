import { useNavigate } from 'react-router-dom';
import { useToast } from '../components/Toast.jsx';
import { useVoucher } from '../context/VoucherContext.jsx';

/**
 * Returns the function used by a voucher's "Use Now" button: remembers the code, notifies the customer, goes to the menu to pick dishes.
 * The code is actually validated and applied on the Checkout page.
 */
export function useVoucherPicker() {
  const { setCode } = useVoucher();
  const toast = useToast();
  const navigate = useNavigate();
  return (voucher) => {
    setCode(voucher.code);
    toast.success(`Code ${voucher.code} selected. It will be applied at checkout.`);
    navigate('/menu');
  };
}
