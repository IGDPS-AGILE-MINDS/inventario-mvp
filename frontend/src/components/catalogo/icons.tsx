import type { ReactNode } from 'react';

const Icon = ({ children }: { children: ReactNode }) => (
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <circle cx="12" cy="12" r="9" />
    {children}
  </svg>
);
export const ActiveIcon = () => <Icon><path d="M8 12.5l3 3 5-6" /></Icon>;
export const BannedIcon = () => <Icon><path d="M5.6 5.6l12.8 12.8" /></Icon>;
