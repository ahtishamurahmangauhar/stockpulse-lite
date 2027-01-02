const Icon = ({ children }) => (
  <svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);

export const Logo = () => (
  <svg viewBox="0 0 28 28" width="34" height="34" aria-hidden="true">
    <rect width="28" height="28" rx="9" fill="var(--solid)" />
    <path d="M8 16v4M14 8v12M20 13v7" stroke="var(--solid-accent)" strokeWidth="3.4" strokeLinecap="round" />
  </svg>
);
export const Sun = () => <Icon><circle cx="10" cy="10" r="3.4" /><path d="M10 2v1.6M10 16.4V18M2 10h1.6M16.4 10H18M4.3 4.3l1.2 1.2M14.5 14.5l1.2 1.2M4.3 15.7l1.2-1.2M14.5 5.5l1.2-1.2" /></Icon>;
export const Moon = () => <Icon><path d="M16.5 11.8A7 7 0 0 1 8.2 3.5a7 7 0 1 0 8.3 8.3Z" /></Icon>;
export const Search = () => <Icon><circle cx="9" cy="9" r="5.5" /><path d="m13.2 13.2 3.8 3.8" /></Icon>;
export const Download = () => <Icon><path d="M10 3v9.5M6 9l4 4 4-4M3.5 16.5h13" /></Icon>;
export const Send = () => <Icon><path d="M10 16.5v-13M4.5 9 10 3.5 15.5 9" /></Icon>;
