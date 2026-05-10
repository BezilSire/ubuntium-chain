import { UbuntiumLogo } from "@/components/UbuntiumLogo";
import { Button } from "@/components/ui/button";
import { useInternetIdentity } from "@caffeineai/core-infrastructure";
import { Link2, Shield, Zap } from "lucide-react";

const FEATURES = [
  {
    icon: Shield,
    label: "Secured by Internet Identity",
    desc: "Non-custodial — only you control your keys",
  },
  {
    icon: Zap,
    label: "Instant P2P Transfers",
    desc: "Send $UBT to any principal in seconds",
  },
  {
    icon: Link2,
    label: "On-Chain Transparency",
    desc: "Every block and transaction is publicly verifiable",
  },
];

export function LoginPage() {
  const { login, loginStatus } = useInternetIdentity();
  const isLoading = loginStatus === "logging-in";

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
      {/* Ambient glow background */}
      <div
        className="fixed inset-0 pointer-events-none overflow-hidden"
        aria-hidden
      >
        <div className="absolute top-[-20%] left-[10%] w-[500px] h-[500px] rounded-full bg-primary/10 blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[5%] w-[400px] h-[400px] rounded-full bg-accent/10 blur-[100px]" />
      </div>

      <div className="relative z-10 w-full max-w-md space-y-8 animate-slide-in">
        {/* Logo */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-3 mb-4">
            <UbuntiumLogo size={80} />
            <div className="text-left">
              <div className="font-display font-bold text-2xl text-foreground tracking-tight">
                UBUNTIUM
              </div>
              <div className="font-mono text-xs text-accent tracking-widest">
                $UBT WALLET
              </div>
            </div>
          </div>
          <h1 className="text-3xl font-display font-bold text-foreground">
            Your Blockchain Wallet
          </h1>
          <p className="text-muted-foreground text-sm leading-relaxed">
            Send and receive Ubuntium tokens with full on-chain transparency.
            Connect with Internet Identity to get started.
          </p>
        </div>

        {/* Feature cards */}
        <div className="space-y-3">
          {FEATURES.map(({ icon: Icon, label, desc }) => (
            <div
              key={label}
              className="flex items-start gap-4 p-4 rounded-lg bg-card border border-border"
            >
              <div className="w-9 h-9 rounded-md bg-accent/10 border border-accent/20 flex items-center justify-center flex-shrink-0">
                <Icon className="w-4 h-4 text-accent" />
              </div>
              <div className="min-w-0">
                <div className="font-display font-semibold text-sm text-foreground">
                  {label}
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  {desc}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* CTA */}
        <Button
          data-ocid="login.submit_button"
          onClick={() => login()}
          disabled={isLoading}
          className="w-full h-12 font-display font-semibold text-base glow-accent bg-accent text-accent-foreground hover:bg-accent/90"
        >
          {isLoading ? (
            <span className="flex items-center gap-2">
              <span className="w-4 h-4 border-2 border-accent-foreground/30 border-t-accent-foreground rounded-full animate-spin" />
              Connecting…
            </span>
          ) : (
            "Connect with Internet Identity"
          )}
        </Button>

        <p className="text-center text-xs text-muted-foreground">
          Your principal is your identity — no passwords, no email.
        </p>
      </div>
    </div>
  );
}
