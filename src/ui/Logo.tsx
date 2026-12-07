export function Logo({ size = 52 }: { size?: number }) {
  return (
    <div className="logo" style={{ width: size, height: size, borderRadius: size * 0.3 }}>
      <svg viewBox="0 0 48 48" width={size * 0.78} height={size * 0.78}>
        <rect x="4" y="12" width="40" height="24" rx="8" fill="#1d4f91" stroke="#f4f7fb" strokeWidth="2" />
        <line x1="24" y1="12" x2="24" y2="36" stroke="#e3343f" strokeWidth="2" />
        <circle cx="24" cy="24" r="4.5" fill="none" stroke="#e3343f" strokeWidth="1.5" />
        <path d="M11 29 C 16 18, 26 16, 33 21" fill="none" stroke="#ffd23f" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="3 2.6" />
        <path d="M31.5 17.5 L35.5 21.6 L30 23.4 Z" fill="#ffd23f" />
        <circle cx="11" cy="29" r="3.4" fill="#e53950" stroke="#fff" strokeWidth="1.2" />
        <circle cx="37" cy="24" r="1.8" fill="#ff8a1f" />
      </svg>
    </div>
  );
}
