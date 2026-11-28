export function Logo({ size = 26 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 32 32" fill="none">
      <rect x="5.4" y="3.2" width="2.9" height="25.6" rx="1.4" fill="#6E6E6E" />
      <path d="M8.3 16 L8.3 4.6 C 18 6.2 23.4 10.2 24.6 16 Z" fill="#F50DB4" />
      <path d="M8.3 16 L8.3 23.9 C 14.4 23.1 18 20.2 19.2 16 Z" fill="#FFFFFF" fillOpacity="0.5" />
      <rect x="24" y="14.5" width="6.6" height="3" rx="1.5" fill="#F50DB4" />
    </svg>
  );
}
