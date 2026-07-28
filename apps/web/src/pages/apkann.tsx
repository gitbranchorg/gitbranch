import { motion } from "framer-motion";
import { Link } from "wouter";
import {
  ShieldCheck,
  GitBranch,
  Eye,
  Zap,
  Bell,
  Lock,
  ArrowRight,
  Github,
} from "lucide-react";
import PageWrapper from "@/components/layout/PageWrapper";

const FEATURES = [
  {
    icon: ShieldCheck,
    title: "Soul-bound vault security",
    description: "Your vault is anchored to your GitHub identity. Non-transferable GitTokens cannot be phished or drained through an approval exploit.",
  },
  {
    icon: GitBranch,
    title: "Every command from GitHub",
    description: "Deposit, withdraw, swap, and pay bounties with a single comment on an issue or pull request. No separate app to configure.",
  },
  {
    icon: Eye,
    title: "Real-time monitoring",
    description: "Watch balances, transactions, and project budgets update the moment your bot executes a command on-chain.",
  },
  {
    icon: Zap,
    title: "Zero gas fees",
    description: "The relayer pays every transaction. Your team never needs ETH in a wallet to move funds on Base.",
  },
  {
    icon: Bell,
    title: "Push notifications",
    description: "Get notified the instant a deposit lands, a bounty pays out, or a teammate sends you funds.",
  },
  {
    icon: Lock,
    title: "No passwords, ever",
    description: "Sign in with GitHub. Your GitHub account is your identity, on your phone or on the web.",
  },
];

export default function ApkAnnPage() {
  return (
    <PageWrapper>
      <div className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[900px] rounded-full opacity-30 blur-3xl"
          style={{ background: "radial-gradient(circle, rgba(78,114,255,0.35) 0%, rgba(78,114,255,0) 70%)" }}
        />

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="relative grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-12 lg:gap-8 items-center pt-4 pb-16"
        >
          <div>
            <div className="inline-flex items-center gap-2 mb-6 px-3 py-1.5 rounded-full border border-primary/30 bg-primary/10">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
              </span>
              <span className="text-[11px] font-bold tracking-widest uppercase text-primary">
                Android Early Access &middot; Live Monday, July 6
              </span>
            </div>

            <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-foreground mb-6 leading-[1.05]">
              GitBranch is coming
              <br />
              to Android.
            </h1>
            <p className="text-lg text-muted-foreground leading-relaxed max-w-[520px] mb-4">
              Banking, built into GitHub, now in your pocket.
            </p>
            <p className="text-[15px] text-muted-foreground leading-relaxed max-w-[520px] mb-10">
              Monitor your soul-bound vault, track every deposit and bounty, and follow project budgets in real time.
              All commands still run through <code className="font-mono text-[13px] bg-muted px-1.5 py-0.5 rounded">@gitbranchbot</code> on GitHub. The app is where you watch it happen.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 mb-12">
              <a
                href="https://github.com/apps/gitbankbot"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-primary text-primary-foreground font-semibold text-[15px] hover:opacity-90 transition-opacity"
              >
                <Github size={18} />
                Get notified on release
              </a>
              <Link
                href="/"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg border border-border text-foreground font-semibold text-[15px] hover:bg-muted/50 transition-colors"
              >
                Explore GitBranch
                <ArrowRight size={16} />
              </Link>
            </div>

            <div className="flex items-center gap-6 flex-wrap">
              <div>
                <div className="text-2xl font-bold text-foreground">Robinhood Network</div>
                <div className="text-[12px] text-muted-foreground">Onchain settlement</div>
              </div>
              <div className="w-px h-9 bg-border" />
              <div>
                <div className="text-2xl font-bold text-foreground">Zero gas</div>
                <div className="text-[12px] text-muted-foreground">For every user</div>
              </div>
              <div className="w-px h-9 bg-border" />
              <div>
                <div className="text-2xl font-bold text-foreground">GitHub only</div>
                <div className="text-[12px] text-muted-foreground">No new passwords</div>
              </div>
            </div>
          </div>

          <div className="flex justify-center lg:justify-end">
            <PhonePreview />
          </div>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.5 }}
        className="mb-16"
      >
        <p className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground mb-2">What you get</p>
        <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground mb-10 max-w-[640px]">
          Everything from the dashboard.
          <br />
          Nothing you have to install to use it.
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((feature, i) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.35, delay: i * 0.05 }}
              className="border border-border bg-card rounded-xl p-5 hover:border-primary/40 transition-colors"
            >
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <feature.icon size={18} className="text-primary" />
              </div>
              <h3 className="font-semibold text-foreground mb-2">{feature.title}</h3>
              <p className="text-[13px] text-muted-foreground leading-relaxed">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.5 }}
        className="mb-16 rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/10 via-transparent to-transparent p-8 md:p-12 flex flex-col md:flex-row items-center justify-between gap-8"
      >
        <div>
          <p className="text-[10px] font-bold tracking-widest uppercase text-primary mb-2">Early access</p>
          <h3 className="text-2xl md:text-3xl font-bold text-foreground mb-3 max-w-[440px]">
            Android APK drops Monday, July 6.
          </h3>
          <p className="text-[14px] text-muted-foreground max-w-[440px]">
            Be first to install it. Connect your GitHub App now so your vault is ready the moment the app goes live.
          </p>
        </div>
        <a
          href="https://github.com/apps/gitbankbot"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center justify-center gap-2 px-7 py-4 rounded-lg bg-primary text-primary-foreground font-semibold text-[15px] hover:opacity-90 transition-opacity whitespace-nowrap"
        >
          <Github size={18} />
          Connect GitHub App
        </a>
      </motion.div>
    </PageWrapper>
  );
}

function PhonePreview() {
  return (
    <div className="relative w-[340px] flex flex-col items-center px-9">
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="relative w-[260px] rounded-[42px] border-[7px] border-foreground/15 bg-black overflow-hidden shadow-[0_32px_90px_rgba(78,114,255,0.25)]"
        style={{ aspectRatio: "9/19.2" }}
      >
        <div className="absolute top-3 left-1/2 -translate-x-1/2 w-20 h-[16px] bg-black rounded-full z-20" />
        <img
          src="/apkann/login-screen.jpg"
          alt="GitBranch Android app sign-in screen"
          className="absolute inset-0 w-full h-full object-cover"
        />
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
        className="absolute right-0 top-1/4 hidden md:flex items-center gap-2 px-3 py-2 rounded-xl border border-border bg-card shadow-lg whitespace-nowrap"
      >
        <ShieldCheck size={14} className="text-emerald-500" />
        <span className="text-[11px] font-semibold text-foreground">Soul-bound</span>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.45 }}
        className="absolute -left-6 bottom-1/4 hidden md:flex items-center gap-2 px-3 py-2 rounded-xl border border-border bg-card shadow-lg whitespace-nowrap"
      >
        <Zap size={14} className="text-primary" />
        <span className="text-[11px] font-semibold text-foreground">Zero gas</span>
      </motion.div>
    </div>
  );
}
