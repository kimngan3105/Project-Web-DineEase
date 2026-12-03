// Navigation menu. Each item: { to, label, auth?, roles? }
//  - no auth/roles: visible to everyone
//  - auth: true  : only for logged-in users
//  - roles: [...] : only for these roles
// Other team members (staff, kitchen, manager) add their own items here, without editing the Navbar.
// "About" and "Contact" scroll to the matching section on the home page (URLs with a # sign).
// The cart became an icon at the top right; "Profile" and "Log out" moved to the top bar.
export const NAV_ITEMS = [
  { to: '/', label: 'Home' },
  { to: '/#about', label: 'About' },
  { to: '/menu', label: 'Menu' },
  { to: '/#vouchers', label: 'Offers' }, // [NEW] scrolls to the voucher section on the home page
  { to: '/my-orders', label: 'My Orders', auth: true, roles: ['CUSTOMER'] },
  { to: '/#contact', label: 'Contact' },
];

export function visibleItems(user) {
  return NAV_ITEMS.filter((item) => {
    if (item.auth && !user) return false;
    if (item.roles && (!user || !item.roles.includes(user.role))) return false;
    return true;
  });
}
