// Response headers sent on every route (wired up in next.config.ts).
//
// Framing: only this app and the owner's Watchbell console (its "Live" view on
// an app's Status card) may put the app in an iframe. X-Frame-Options cannot
// name one origin (ALLOW-FROM is obsolete), so it is not sent: browsers that
// see both headers follow frame-ancestors anyway.
export const FRAME_ANCESTORS = ["'self'", "https://ops.tzm.web.id"] as const;

export const SECURITY_HEADERS: ReadonlyArray<{ key: string; value: string }> = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Content-Security-Policy", value: `frame-ancestors ${FRAME_ANCESTORS.join(" ")}` },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];
