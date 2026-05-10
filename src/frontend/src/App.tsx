import { Layout } from "@/components/Layout";
import { LoginPage } from "@/components/LoginPage";
import { UbuntiumLogo } from "@/components/UbuntiumLogo";
import { Toaster } from "@/components/ui/sonner";
import { AdminPage } from "@/pages/AdminPage";
import { AirdropPage } from "@/pages/AirdropPage";
import { ExplorerPage } from "@/pages/ExplorerPage";
import { FaucetPage } from "@/pages/FaucetPage";
import { StatsPage } from "@/pages/StatsPage";
import { WalletPage } from "@/pages/WalletPage";
import { useInternetIdentity } from "@caffeineai/core-infrastructure";
import {
  RouterProvider,
  createRootRoute,
  createRoute,
  createRouter,
  useRouter,
} from "@tanstack/react-router";
import { LeaderboardPage } from "./pages/LeaderboardPage";

// Public paths that don't require authentication
const PUBLIC_PATHS = ["/stats", "/leaderboard", "/airdrop"];

function AuthGate() {
  const { isAuthenticated, loginStatus } = useInternetIdentity();
  const router = useRouter();
  const currentPath = router.state.location.pathname;

  // Public routes bypass auth entirely
  if (
    PUBLIC_PATHS.some(
      (p) => currentPath === p || currentPath.startsWith(`${p}/`),
    )
  ) {
    return <Layout />;
  }

  if (loginStatus === "initializing") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <UbuntiumLogo size={64} />
          <div className="w-8 h-8 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
          <p className="font-mono text-sm text-muted-foreground">
            Initializing…
          </p>
        </div>
      </div>
    );
  }
  if (!isAuthenticated) {
    return <LoginPage />;
  }
  return <Layout />;
}

const rootRoute = createRootRoute({
  component: () => (
    <>
      <AuthGate />
      <Toaster richColors position="bottom-right" />
    </>
  ),
});

const walletRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: WalletPage,
});

const explorerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/explorer",
  validateSearch: (search: Record<string, unknown>) => ({
    block: typeof search.block === "string" ? search.block : undefined,
  }),
  component: ExplorerPage,
});

const adminRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/admin",
  component: AdminPage,
});
// AdminGuard removed — AdminPage handles all 3 states internally (loading, claim, denied)

const faucetRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/faucet",
  component: FaucetPage,
});

const leaderboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/leaderboard",
  component: LeaderboardPage,
});

const airdropRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/airdrop",
  component: AirdropPage,
});

const statsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/stats",
  component: StatsPage,
});

const routeTree = rootRoute.addChildren([
  walletRoute,
  explorerRoute,
  adminRoute,
  faucetRoute,
  leaderboardRoute,
  statsRoute,
  airdropRoute,
]);

const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

export default function App() {
  return <RouterProvider router={router} />;
}
