// Restaurant information and home page content.
// shortName, socials, years, images, heroSlides, USP_ITEMS, TESTIMONIALS (blocks marked [NEW]).

export const RESTAURANT = {
  name: 'DineEase Bistro',
  shortName: 'DineEase', //text next to the logo in the navigation bar
  tagline: 'Vietnamese dishes cooked fresh every day, order ahead before you arrive',
  intro:
    'DineEase Bistro serves familiar Vietnamese dishes, cooked to order. You can browse the menu, order to dine in or take away, and track your order right on your phone.',
  address: 'VNU-HCM Urban Area, Dong Hoa Ward, Ho Chi Minh City',
  phone: '028 5619 153',
  email: 'welcometodineease@gmail.com',
  hours: [
    { days: 'Monday to Friday', time: '10:00 to 22:00' },
    { days: 'Saturday and Sunday', time: '08:00 to 23:00' },
  ],
  years: 10, // years of experience shown in the circle of the "About us" section
  // social media links in the top bar and the footer
  socials: [
    { name: 'Facebook', icon: 'facebook', href: 'https://facebook.com' },
    { name: 'X', icon: 'x', href: 'https://x.com' },
    { name: 'Instagram', icon: 'instagram', href: 'https://instagram.com' },
  ],
  // Put images in the public/images/ folder, then fill in the path, e.g. '/images/hero-1.jpg'.
  // Leave null and the UI draws a placeholder color block, so it still looks good without images.
  images: {
    hero: [null, null], // background images of the 2 slides at the top (should be dark, about 1920x1080)
    about: [null, null], // 2 images in the "About us" section
    gallery: [], // photo gallery: fill in up to 3 paths, leave empty to hide the section
    promo: null, // dish image in the promotion banner
  },
};

// slides at the top of the home page (the template has arrows to switch slides). outline = a word drawn as hollow outlined text.
export const HERO_SLIDES = [
  {
    script: 'Welcome To DineEase!',
    before: 'Your',
    outline: 'Favorite',
    after: 'Dishes In The Perfect Place',
    text: 'Vietnamese dishes cooked to order, ordered ahead so you never have to wait.',
  },
  {
    script: 'Easy Ordering',
    before: 'Choose Your Dishes',
    outline: 'Fast',
    after: 'And Get A Hot Meal',
    text: 'Browse the menu, order at your table or take away, and track your order on your phone.',
  },
];

// 4 numbered cards 01 02 03 04 (template: "Fresh meals", "Skilled chefs"...)
export const USP_ITEMS = [
  {
    icon: 'bowl',
    title: 'Fresh Meals',
    text: 'Ingredients are selected every morning and each dish is cooked to order, never pre-made.',
  },
  {
    icon: 'chef',
    title: 'Skilled Chefs',
    text: 'A kitchen team with years of experience in traditional Vietnamese dishes.',
  },
  { icon: 'coin', title: 'Fair Prices', text: 'Clear prices listed on every dish, with no surprise surcharges.' },
  {
    icon: 'menuBook',
    title: 'Varied Menu',
    text: 'From appetizers, noodle soups and rice dishes to desserts and drinks.',
  },
];

// Testimonials
export const TESTIMONIALS = [
  {
    name: 'Nguyen Thu Ha',
    text: 'Rich-flavored pho and fast service. I ordered ahead on my phone, so my food was ready as soon as I arrived.',
    stars: 5,
  },
  {
    name: 'Tran Quang Huy',
    text: 'The ordering interface is easy to use and I can see how far along my order is. Very convenient when coming with a whole group.',
    stars: 5,
  },
  {
    name: 'Le Minh Chau',
    text: 'The lemongrass grilled chicken rice is delicious and reasonably priced. The staff are friendly.',
    stars: 5,
  },
];

// VAT used to ESTIMATE amounts on the UI. The official amount is calculated by the backend (app.vat-rate in the backend).
export const VAT_RATE = 0.1;
