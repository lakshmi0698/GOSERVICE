import type { ReactNode } from "react";

export const Svg = ({ children, size = 16, stroke = "currentColor", fill = "none", sw = 2, className }: { children: ReactNode; size?: number; stroke?: string; fill?: string; sw?: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={stroke} strokeWidth={sw} aria-hidden="true" className={className}>{children}</svg>
);
export const Arrow = ({ size = 15 }: { size?: number }) => <Svg size={size} sw={2.4}><path d="M5 12h14M13 6l6 6-6 6" /></Svg>;
export const Check = ({ size = 20, stroke = "#3c6349" }: { size?: number; stroke?: string }) => <Svg size={size} stroke={stroke} sw={2.2}><path d="M20 6 9 17l-5-5" /></Svg>;
export const Close = ({ size = 15 }: { size?: number }) => <Svg size={size} stroke="#16261c"><path d="M18 6 6 18M6 6l12 12" /></Svg>;
export const Phone = ({ size = 16 }: { size?: number }) => (
  <Svg size={size}><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.9.34 1.77.65 2.6a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.48-1.22a2 2 0 0 1 2.11-.45c.83.31 1.7.53 2.6.65A2 2 0 0 1 22 16.92z" /></Svg>
);
export const WhatsApp = ({ size = 17 }: { size?: number }) => (
  <Svg size={size} fill="#1c5c33" stroke="none"><path d="M12.04 2c-5.5 0-10 4.5-10 10 0 1.77.46 3.5 1.34 5.03L2 22l5.1-1.34A9.96 9.96 0 0 0 12.04 22c5.5 0 10-4.5 10-10s-4.5-10-10-10zm5.85 14.3c-.25.7-1.45 1.33-2 1.42-.53.08-1.06.32-3.58-.75-3-1.27-4.95-4.38-5.1-4.58-.15-.2-1.22-1.62-1.22-3.1s.77-2.2 1.05-2.5c.27-.3.6-.37.8-.37h.57c.18 0 .43-.07.67.52.25.6.85 2.08.92 2.23.08.15.12.32.02.52-.1.2-.15.32-.3.5-.15.17-.32.38-.45.52-.15.15-.3.31-.13.6.17.3.77 1.27 1.65 2.05 1.13 1.02 2.08 1.33 2.38 1.48.3.15.47.12.65-.07.17-.2.75-.87.95-1.17.2-.3.4-.25.67-.15.27.1 1.72.82 2.02.97.3.15.5.22.57.35.08.12.08.7-.17 1.4z" /></Svg>
);
