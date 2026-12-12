import {
  Armchair,
  CalendarClock,
  ChefHat,
  ClipboardList,
  LayoutDashboard,
  Package,
  Receipt,
  ScrollText,
  Soup,
  Tags,
  TicketPercent,
  Users,
} from 'lucide-react';

export const PUBLIC_NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/menu', label: 'Menu' },
  { to: '/#offers', label: 'Offers' },
  { to: '/#visit', label: 'Visit us' },
];

export const STAFF_NAV = [
  { to: '/staff', label: 'Overview', icon: LayoutDashboard, roles: ['MANAGER'], end: true },
  { to: '/staff/kitchen', label: 'Kitchen', icon: ChefHat, roles: ['COOK', 'MANAGER'] },
  { to: '/staff/cashier', label: 'Cashier', icon: Receipt, roles: ['CASHIER', 'MANAGER'] },
  { to: '/staff/orders', label: 'Orders', icon: ClipboardList, roles: ['CASHIER', 'MANAGER', 'COOK'] },
  { to: '/staff/tables', label: 'Tables', icon: Armchair, roles: ['CASHIER', 'MANAGER'] },
  { to: '/staff/menu', label: 'Dishes', icon: Soup, roles: ['MANAGER'] },
  { to: '/staff/categories', label: 'Categories', icon: Tags, roles: ['MANAGER'] },
  { to: '/staff/stock', label: 'Stock', icon: Package, roles: ['MANAGER', 'COOK'] },
  { to: '/staff/vouchers', label: 'Promo codes', icon: TicketPercent, roles: ['MANAGER'] },
  { to: '/staff/users', label: 'People', icon: Users, roles: ['MANAGER'] },
  { to: '/staff/shifts', label: 'Shifts', icon: CalendarClock, roles: ['MANAGER', 'COOK', 'CASHIER'] },
  { to: '/staff/activity', label: 'Activity log', icon: ScrollText, roles: ['MANAGER'] },
];

export const STAFF_HOME = { MANAGER: '/staff', COOK: '/staff/kitchen', CASHIER: '/staff/cashier' };

export const ROLE_LABEL = { CUSTOMER: 'Customer', COOK: 'Cook', CASHIER: 'Cashier', MANAGER: 'Manager' };
