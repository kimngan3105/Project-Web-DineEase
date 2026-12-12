import { useNavigate } from 'react-router-dom';
import { useToast } from '../components/Toast.jsx';
import { useVoucher } from '../context/VoucherContext.jsx';

export function useVoucherPicker() {
  const { setCode } = useVoucher();
  const toast = useToast();
  const navigate = useNavigate();
  return (voucher) => {
    setCode(voucher.code);
    toast.success(`${voucher.code} saved. It will be applied at checkout.`);
    navigate('/menu');
  };
}
