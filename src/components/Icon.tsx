const icons = {
  back: <path d="m12 19-7-7 7-7M5 12h14" />,
  arrow: <path d="m12 5 7 7-7 7M19 12H5" />,
  chevron: <path d="m9 18 6-6-6-6" />,
  down: <path d="m6 9 6 6 6-6" />,
  up: <path d="m6 15 6-6 6 6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  check: <path d="m5 12 4 4L19 6" />,
  more: <><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></>,
  help: <><circle cx="12" cy="12" r="9" /><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.2-3 4m.1 3h.01" /></>,
  settings: <><path d="M5 4v4m0 4v8m7-16v10m0 4v2m7-16v2m0 4v10" /><circle cx="5" cy="10" r="2" /><circle cx="12" cy="16" r="2" /><circle cx="19" cy="8" r="2" /></>,
  dice: <><rect x="3" y="3" width="18" height="18" rx="5" /><path strokeWidth="2.8" d="M8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01" /></>,
  history: <><path d="M3 11a9 9 0 1 1 2.7 7M3 5v6h6m3-4v5l3 2" /></>,
  trophy: <><path d="M8 21h8m-4-4v4M7 3h10v5c0 5-2 9-5 9s-5-4-5-9V3Zm10 2h4v2c0 3-1 5-5 5M7 5H3v2c0 3 1 5 5 5" /></>,
  ranking: <><rect x="9" y="3" width="6" height="17" rx="1" /><path d="M9 10H4a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h5m6-7h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-5" /></>,
  players: <><circle cx="10" cy="8" r="3" /><path d="M3 20v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2m0-15a3 3 0 0 1 0 6m4 9v-2a4 4 0 0 0-2-3.5" /></>,
  mic: <><rect x="9" y="3" width="6" height="12" rx="3" /><path d="M5 10v2a7 7 0 0 0 14 0v-2m-7 9v3m-3 0h6" /></>,
  stop: <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none" />,
  edit: <><path d="m14 6 4 4M4 20l4.5-1 11-11a2.8 2.8 0 0 0-4-4l-11 11L4 20Z" /></>,
  trash: <><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5" /></>,
  flag: <><path d="M5 21V4m0 12c5-5 9 4 15-1V4c-6 5-10-4-15 1" /></>,
  share: <><path d="M12 15V3m-4 4 4-4 4 4M8 10H5v11h14V10h-3" /></>,
  sort: <><path d="M4 6h12M4 12h8m-8 6h4m11-7v8m-3-3 3 3 3-3" /></>,
  grip: <path strokeWidth="3" d="M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01" />,
  device: <><rect x="6" y="2.5" width="12" height="19" rx="3" /><path d="M11 18h2" /></>,
  coffee: <><path d="M4 8h13v5a5 5 0 0 1-5 5h-3a5 5 0 0 1-5-5V8Zm13 1h2a2.5 2.5 0 0 1 0 5h-2M3 21h16M8 3v2m5-2v2" /></>,
  spark: <path d="M12 2c0 6-4 10-10 10 6 0 10 4 10 10 0-6 4-10 10-10-6 0-10-4-10-10Z" />,
} satisfies Record<string, React.ReactNode>;

export type IconName = keyof typeof icons;

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{icons[name]}</svg>;
}
