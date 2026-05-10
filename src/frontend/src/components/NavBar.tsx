import { UbuntiumLogo } from "@/components/UbuntiumLogo";
import { Button } from "@/components/ui/button";
import { useAccount } from "@/hooks/useAccount";
import { useInternetIdentity } from "@caffeineai/core-infrastructure";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  Blocks,
  Droplets,
  Gift,
  ShieldCheck,
  TrendingUp,
  Trophy,
  Wallet,
} from "lucide-react";

function formatAddress(principal: string): string {
  return `ubt_${principal}`;
}

function truncatePrincipal(p: string): string {
  if (p.length <= 12) return p;
  return `${p.slice(0, 6)}\u2026${p.slice(-4)}`;
}

function formatBalance(balance: bigint): string {
  return Number(balance).toLocaleString("en-US", { maximumFractionDigits: 2 });
}

const BASE_NAV_LINKS = [
  { to: "/", label: "Wallet", icon: Wallet, ocid: "nav.wallet_link" },
  {
    to: "/explorer",
    label: "Explorer",
    icon: Blocks,
    ocid: "nav.explorer_link",
  },
  { to: "/faucet", label: "Faucet", icon: Droplets, ocid: "nav.faucet_link" },
  {
    to: "/airdrop",
    label: "Airdrop",
    icon: Gift,
    ocid: "nav.airdrop_link",
  },
  {
    to: "/leaderboard",
    label: "Leaderboard",
    icon: Trophy,
    ocid: "nav.leaderboard_link",
  },
  { to: "/stats", label: "Stats", icon: TrendingUp, ocid: "nav.stats_link" },
];

export function NavBar() {
  const { identity, clear } = useInternetIdentity();
  const { data: account } = useAccount();

  const principal = identity?.getPrincipal().toText() ?? "";
  const { location } = useRouterState();

  const navLinks = [
    ...BASE_NAV_LINKS,
    {
      to: "/admin",
      label: "Admin",
      icon: ShieldCheck,
      ocid: "nav.admin_link",
    },
  ];

  return (
    <header
      className="bg-card border-b border-border sticky top-0 z-50"
      data-ocid="nav.header"
    >
      <div className="container mx-auto px-4 h-16 flex items-center gap-4">
        {/* Logo */}
        <div className="flex items-center gap-2.5 flex-shrink-0">
          <UbuntiumLogo size={36} />
          <span className="font-display font-bold text-foreground tracking-tight hidden sm:block">
            UBT
          </span>
          <span className="font-mono text-xs text-accent tracking-widest hidden sm:block">
            WALLET
          </span>
        </div>

        {/* Nav links */}
        <nav className="flex gap-1 ml-4" aria-label="Main navigation">
          {navLinks.map(({ to, label, icon: Icon, ocid }) => {
            const isActive =
              to === "/"
                ? location.pathname === "/"
                : location.pathname.startsWith(to);
            const isAdminLink = to === "/admin";
            return (
              <Link
                key={to}
                to={to}
                data-ocid={ocid}
                className={[
                  "flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors duration-200",
                  isActive && isAdminLink
                    ? "bg-accent/20 text-accent border border-accent/40 shadow-[0_0_8px_rgba(var(--accent-rgb),0.25)]"
                    : isActive
                      ? "bg-accent/15 text-accent border border-accent/25"
                      : isAdminLink
                        ? "text-accent/70 hover:text-accent hover:bg-accent/10 border border-transparent hover:border-accent/20"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/60",
                ].join(" ")}
              >
                <Icon className="w-4 h-4" />
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Right side: balance + principal + logout */}
        <div className="ml-auto flex items-center gap-3">
          {account && (
            <div className="hidden md:flex flex-col items-end">
              <span className="font-mono text-xs font-bold text-accent">
                {formatBalance(account.balance)}{" "}
                <span className="text-muted-foreground font-normal">$UBT</span>
              </span>
            </div>
          )}
          {principal && (
            <div
              className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-md bg-muted/60 border border-border"
              title={principal}
            >
              <div className="w-2 h-2 rounded-full bg-accent animate-pulse-glow" />
              <span className="font-mono text-xs text-muted-foreground">
                {truncatePrincipal(formatAddress(principal))}
              </span>
            </div>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => clear()}
            data-ocid="nav.logout_button"
            className="text-xs h-8"
          >
            Sign out
          </Button>
        </div>
      </div>
    </header>
  );
}
