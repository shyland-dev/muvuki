/** As páginas de fora das salas, na ordem do menu. O site usa a mesma lista. */
export const SITE_PAGES = [
  { id: 'join', link: '/', icon: 'M14 4h5v16h-5M4 12h10M10 8l4 4-4 4' },
  {
    id: 'rooms',
    link: '/rooms',
    icon: 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM3 20c0-4 2.500-6 6-6s6 2 6 6M16 4.500a3.500 3.500 0 0 1 0 6M18 14.500c2 .8 3 2.700 3 5.500',
  },
  { id: 'new', link: '/new', icon: 'M12 5v14M5 12h14' },
  {
    id: 'ranking',
    link: '/ranking',
    icon: 'M7 4h10v6a5 5 0 0 1-10 0zM7 6H4c0 3 1 5 3 5M17 6h3c0 3-1 5-3 5M12 15v5M8 20h8',
  },
] as const;

export type SitePage = (typeof SITE_PAGES)[number]['id'];
