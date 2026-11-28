/** Minimal inline icons (24px stroke). Decorative: the nav label carries the meaning. */
const paths = {
  account: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0',
  users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-6 9a6 6 0 0 1 12 0M16 3.5a4 4 0 0 1 0 7M18 14a6 6 0 0 1 3 6',
  roles: 'M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6l-8-3Z',
  modules: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  permissions: 'M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z',
  logout: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10',
  menu: 'M4 7h16M4 12h16M4 17h16',
  sidebar: 'M4 4h16v16H4zM9 4v16',
  chevron: 'M6 9l6 6 6-6',
  box: 'M3 7l9-4 9 4-9 4-9-4zM3 7v10l9 4 9-4V7M12 11v10',
  check: 'M20 6 9 17l-5-5',
  gauge: 'M12 14l4-4M3.5 18a9 9 0 1 1 17 0',
  clock: 'M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
  mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
  key: 'M15 7a4 4 0 1 1-3.9 5H3v3h3v-3M15 7h.01',
  activity: 'M3 12h4l3-8 4 16 3-8h4',
  map: 'M4 4h16v16H4zM4 9.3h16M4 14.6h16M9.3 4v16M14.6 4v16',
  shuttle: 'M5 8h14v8H5zM8 16v3M16 16v3M3 19h18M9 12h6',
  dashboard: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
} as const;

export type IconName = keyof typeof paths;

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}
