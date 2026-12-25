export const nav = [
  { href: '/', label: 'Home' },
  { href: '/#range', label: 'Products' },
  { href: '/about/', label: 'About' },
  { href: '/quality/', label: 'Quality' },
  { href: '/bulk-orders/', label: 'Bulk Orders' },
  { href: '/contact/', label: 'Contact' },
];
// Products is the range section on Home; the FAQ is a section there too.
export const footerLinks = [...nav.slice(1), { href: '/privacy-policy/', label: 'Privacy Policy' }];
