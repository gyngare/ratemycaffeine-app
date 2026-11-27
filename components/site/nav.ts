export const NAV = [
  { href: "/cafes", label: "Cafes" },
  { href: "/battle", label: "Battle" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/passport", label: "Passport" },
] as const;

export const isActive = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(`${href}/`);
