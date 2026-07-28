import { motion, AnimatePresence, useInView } from "framer-motion";
import { Link, useLocation } from "wouter";
import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Landmark, Lock, CreditCard, ArrowRightLeft, Shield, Fingerprint,
  BarChart3, BookOpen, Workflow, Network, Code2, Cpu, Grip,
  ChevronRight, Bot, GitPullRequest, MessageSquare, CheckCircle2,
  GitBranch, Zap, Box, Server, ChevronDown
} from "lucide-react";
import { SiGithub } from "react-icons/si";

function IconX({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function IconDiscord({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057c.001.022.015.04.036.05a19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .036-.05c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
    </svg>
  );
}

function IconLinkedin({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  );
}

const sectionVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: { 
    opacity: 1, 
    y: 0, 
    transition: { duration: 0.7, ease: "easeOut" } 
  }
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 }
  }
};

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } }
};

function FadeInView({ children, className = "", delay = 0, style = {} }: { children: React.ReactNode, className?: string, delay?: number, style?: React.CSSProperties }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <motion.div
      ref={ref}
      initial="hidden"
      animate={isInView ? "visible" : "hidden"}
      variants={{
        hidden: { opacity: 0, y: 30 },
        visible: { opacity: 1, y: 0, transition: { duration: 0.7, delay, ease: "easeOut" } }
      }}
      className={className}
      style={style}
    >
      {children}
    </motion.div>
  );
}

function GBNavbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <>
      <nav 
        className="fixed top-0 left-0 right-0 z-50 transition-all duration-300"
        style={{ 
          backgroundColor: 'rgba(250,250,248,0.92)', 
          backdropFilter: 'blur(12px)',
          borderBottom: scrolled ? '1px solid #E8E8E8' : '1px solid transparent'
        }}
      >
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 group">
            <img src="/logo.png" alt="GitBranch" className="w-7 h-7 rounded-lg object-cover flex-shrink-0" />
            <span className="text-[#111111] font-bold text-lg tracking-tight">GitBranch</span>
          </Link>

          <div className="hidden md:flex items-center gap-8">
            {([
              { label: "Products", href: "/docs" },
              { label: "Solutions", href: "/ecosystem" },
              { label: "Developers", href: "/docs" },
              { label: "Docs", href: "/docs" },
              { label: "Pricing", href: "/fees" },
              { label: "Company", href: "/team" },
            ] as { label: string; href: string }[]).map(item => (
              <Link key={item.label} href={item.href} className="text-sm text-[#6A6D74] hover:text-[#111111] font-medium transition-colors">
                {item.label}
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-4">
            <Link href="/app/onboarding" className="hidden md:block bg-[#111111] text-white rounded-full px-5 py-2 text-sm font-medium hover:scale-105 transition-transform">
              Start Building
            </Link>
            <button 
              onClick={() => setIsOpen(!isOpen)}
              className="w-10 h-10 rounded-xl border border-[#E8E8E8] flex items-center justify-center text-[#111111] hover:bg-gray-50 transition-colors"
            >
              <Grip className="w-5 h-5" />
            </button>
          </div>
        </div>
      </nav>

      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40"
              onClick={() => setIsOpen(false)}
            />
            <motion.div 
              initial={{ opacity: 0, y: -20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="fixed top-20 right-3 md:right-6 z-50 bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-[#E8E8E8] p-4 md:p-6 w-[calc(100vw-1.5rem)] max-w-[520px]"
            >
              <div className="grid grid-cols-3 gap-4">
                {[
                  { icon: Landmark, title: "Platform", desc: "Core banking", href: "/vault" },
                  { icon: Box, title: "Products", desc: "All modules", href: "/docs" },
                  { icon: Code2, title: "Developers", desc: "APIs & SDKs", href: "/docs" },
                  { icon: SiGithub, title: "GitHub", desc: "Integrations", href: "https://github.com/gitbranch" },
                  { icon: Server, title: "Infrastructure", desc: "Network status", href: "/mcp" },
                  { icon: BookOpen, title: "Resources", desc: "Guides & Docs", href: "/docs" },
                  { icon: Box, title: "Company", desc: "About us", href: "/team" }
                ].map((item, i) => (
                  <a key={i} href={item.href} className="flex flex-col p-4 rounded-2xl hover:bg-gray-50 border border-transparent hover:border-[#E8E8E8] transition-colors group">
                    <item.icon className="w-6 h-6 text-[#6F63FF] mb-3" />
                    <span className="font-bold text-[#111111] text-sm mb-1">{item.title}</span>
                    <span className="text-xs text-[#6A6D74]">{item.desc}</span>
                  </a>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

function HeroSection() {
  return (
    <section className="relative min-h-screen lg:h-screen flex items-center pt-20 pb-8 overflow-hidden" style={{ backgroundColor: '#FAFAF8' }}>
      {/* Soft Purple Glows */}
      <div className="absolute top-0 left-0 w-[400px] h-[400px] bg-[#6F63FF] opacity-10 blur-[100px] rounded-full pointer-events-none transform -translate-x-1/2 -translate-y-1/2" />
      <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-[#6F63FF] opacity-[0.08] blur-[120px] rounded-full pointer-events-none transform translate-x-1/3 translate-y-1/3" />

      <div className="max-w-7xl mx-auto px-5 md:px-12 w-full grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center relative z-10">
        
        {/* Left Content */}
        <motion.div 
          initial="hidden"
          animate="visible"
          variants={staggerContainer}
          className="flex flex-col max-w-2xl"
        >
          <motion.h1 
            variants={sectionVariants}
            className="text-[38px] sm:text-[48px] md:text-[60px] lg:text-[68px] font-bold tracking-tighter leading-[0.92] text-[#111111] mb-4"
          >
            The Banking<br />Infrastructure for<br />
            <span style={{ color: '#6F63FF' }}>Tokenized Assets.</span>
          </motion.h1>
          
          <motion.p 
            variants={sectionVariants}
            className="text-[15px] md:text-[17px] leading-[1.6] text-[#6A6D74] mb-6 max-w-full md:max-w-[90%]"
          >
            GitBranch is the financial operating system built directly inside GitHub. Manage treasury, stablecoins, tokenized assets, real-world assets, payments, compliance, and financial workflows without leaving your repositories. Every organization becomes a financial institution.
          </motion.p>

          <motion.div variants={sectionVariants} className="flex flex-wrap items-center gap-3 mb-6">
            <Link href="/app/onboarding" className="bg-[#111111] text-white rounded-full px-7 py-3 text-sm md:text-base font-medium hover:scale-105 transition-transform">
              Start Building
            </Link>
            <Link href="/docs" className="border border-[#E8E8E8] bg-white text-[#111111] rounded-full px-7 py-3 text-sm md:text-base font-medium hover:bg-gray-50 transition-colors">
              Explore Platform
            </Link>
          </motion.div>

          <motion.div variants={sectionVariants} className="flex flex-col gap-3">
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#6A6D74]">Built On</span>
            <div className="flex items-center gap-4 sm:gap-5 flex-wrap">
              {[
                { src: "/logos/github.png", name: "GitHub" },
                { src: "/logos/anthropic.png", name: "Anthropic" },
                { src: "/logos/robinhood.png", name: "Robinhood", big: true },
                { src: "/logos/alchemy.png", name: "Alchemy" },
                { src: "/logos/cursor.png", name: "Cursor" },
              ].map(({ src, name, big }) => (
                <div key={name} className="flex items-center gap-1.5 cursor-pointer">
                  <img src={src} alt={name} className={`object-contain ${big ? 'h-6 w-6' : 'h-4 w-4'}`} />
                  <span className="hidden sm:inline text-sm font-semibold text-[#111111]">{name}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </motion.div>

        {/* Right Dashboard Mockup — hidden on mobile */}
        <motion.div
          initial={{ opacity: 0, y: 40, rotateX: 5, rotateY: 5 }}
          animate={{ opacity: 1, y: 0, rotateX: 2, rotateY: -3 }}
          transition={{ duration: 1, delay: 0.2, ease: "easeOut" }}
          style={{ transformPerspective: '1000px' }}
          className="relative w-full hidden lg:block"
        >
          <div className="bg-white rounded-2xl border border-[#E8E8E8] shadow-2xl overflow-hidden w-full max-w-[600px] ml-auto">
            {/* Window Chrome */}
            <div className="h-10 bg-[#F9F7F4] border-b border-[#E8E8E8] flex items-center px-4 justify-between">
              <div className="flex gap-1.5">
                <div className="w-3 h-3 rounded-full bg-[#FF5F56]" />
                <div className="w-3 h-3 rounded-full bg-[#FFBD2E]" />
                <div className="w-3 h-3 rounded-full bg-[#27C93F]" />
              </div>
              <span className="text-xs text-[#6A6D74] font-medium font-mono">yourbranch / treasury-ops</span>
              <div className="w-10" />
            </div>

            {/* Dashboard Content */}
            <div className="p-6">
              <div className="flex justify-between items-end mb-6">
                <div>
                  <h3 className="text-[#6A6D74] text-sm font-medium mb-1">Treasury Overview</h3>
                  <div className="flex items-baseline gap-3">
                    <span className="text-4xl font-bold text-[#111111]">$1,840.00</span>
                    <span className="text-sm font-medium text-[#27C93F]">+4.1% this month</span>
                  </div>
                </div>
                <div className="flex items-center gap-1 text-sm font-medium text-[#111111] cursor-pointer hover:text-[#6F63FF] transition-colors">
                  This Month <ChevronDown className="w-4 h-4" />
                </div>
              </div>

              {/* Chart Mockup */}
              <div className="h-32 w-full mb-8 relative border-b border-[#E8E8E8]">
                <svg viewBox="0 0 500 100" preserveAspectRatio="none" className="w-full h-full overflow-visible">
                  <defs>
                    <linearGradient id="chartGlow" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#6F63FF" stopOpacity="0.2" />
                      <stop offset="100%" stopColor="#6F63FF" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path d="M0,80 C50,70 100,90 150,50 C200,10 250,40 300,30 C350,20 400,60 450,20 C480,0 500,10 500,10 L500,100 L0,100 Z" fill="url(#chartGlow)" />
                  <path d="M0,80 C50,70 100,90 150,50 C200,10 250,40 300,30 C350,20 400,60 450,20 C480,0 500,10 500,10" fill="none" stroke="#6F63FF" strokeWidth="3" vectorEffect="non-scaling-stroke" />
                </svg>
              </div>

              <div className="grid grid-cols-2 gap-8">
                <div>
                  <h4 className="text-xs font-bold text-[#111111] mb-3 uppercase tracking-wider">Assets by Type</h4>
                  <div className="space-y-3">
                    {[
                      { name: "Stablecoins", amount: "$1,200", pct: "65%" },
                      { name: "Tokenized Bonds", amount: "$390", pct: "21%" },
                      { name: "RWA Funds", amount: "$180", pct: "10%" },
                      { name: "Other Assets", amount: "$70", pct: "4%" }
                    ].map((asset, i) => (
                      <div key={i} className="flex justify-between items-center text-sm">
                        <span className="text-[#6A6D74]">{asset.name}</span>
                        <div className="flex gap-4">
                          <span className="text-[#111111] font-medium">{asset.amount}</span>
                          <span className="text-[#6A6D74] w-8 text-right">{asset.pct}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <h4 className="text-xs font-bold text-[#111111] mb-3 uppercase tracking-wider">Recent Activity</h4>
                  <div className="space-y-3">
                    {[
                      { name: "Initial Deposit", amount: "+$500", color: "#27C93F" },
                      { name: "Vendor Payment", amount: "-$49", color: "#111111" },
                      { name: "Token Purchase", amount: "+$390", color: "#27C93F" },
                      { name: "API Usage Fee", amount: "-$12", color: "#111111" }
                    ].map((act, i) => (
                      <div key={i} className="flex justify-between items-center text-sm border-b border-gray-50 pb-2 last:border-0 last:pb-0">
                        <span className="text-[#6A6D74]">{act.name}</span>
                        <span className="font-medium" style={{ color: act.color }}>{act.amount}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-[#E8E8E8] flex justify-between items-center bg-[#F9F7F4] -mx-6 -mb-6 px-6 py-4">
                <div className="flex flex-col">
                  <span className="text-xs text-[#6A6D74] mb-1">Total Inflows</span>
                  <span className="text-lg font-bold text-[#111111]">$890</span>
                </div>
                <div className="flex gap-6 text-xs text-[#6A6D74]">
                  <div className="flex flex-col items-end">
                    <span>Transactions</span>
                    <span className="font-medium text-[#111111]">6</span>
                  </div>
                  <div className="flex flex-col items-end">
                    <span>Throughput</span>
                    <span className="font-medium text-[#111111]">99.8%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function GitHubNativeBankingSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <section className="py-16 md:py-32 bg-gradient-to-b from-[#F4F4F2] to-[#121318]">
      <div className="max-w-7xl mx-auto px-6">
        
        <FadeInView className="max-w-3xl mb-20">
          <h2 className="text-[32px] md:text-[52px] lg:text-[72px] font-bold text-[#111111] leading-[1.05] tracking-tight mb-5 md:mb-8">
            Everything happens<br />inside GitHub.
          </h2>
          <p className="text-base md:text-xl text-[#6A6D74] leading-relaxed mb-7 md:mb-10">
            No more switching tools. No more manual operations. GitBranch Bot brings banking, payments, and treasury operations directly to your GitHub workflow. Manage complex financial logic with natural language.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-8 mb-10">
            <div className="flex flex-col gap-4">
              {[
                "Natural language commands",
                "Automated financial workflows"
              ].map((text, i) => (
                <div key={i} className="flex items-center gap-3 text-[#111111] font-medium">
                  <CheckCircle2 className="w-5 h-5 text-[#6F63FF]" />
                  <span>{text}</span>
                </div>
              ))}
            </div>
            <div className="flex flex-col gap-4">
              {[
                "On-chain execution",
                "Smart approvals and notifications"
              ].map((text, i) => (
                <div key={i} className="flex items-center gap-3 text-[#111111] font-medium">
                  <CheckCircle2 className="w-5 h-5 text-[#6F63FF]" />
                  <span>{text}</span>
                </div>
              ))}
            </div>
          </div>

          <Link href="/github-app" className="inline-flex items-center gap-2 text-[#6F63FF] font-bold hover:gap-3 transition-all">
            See GitBranch in Action <ChevronRight className="w-5 h-5" />
          </Link>
        </FadeInView>

        {/* GitHub UI Mockup */}
        <motion.div 
          ref={ref}
          initial={{ opacity: 0, y: 50 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 50 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="bg-[#0d1117] rounded-2xl border border-[#30363d] shadow-2xl overflow-hidden flex"
        >
          {/* GitHub Sidebar */}
          <div className="w-[280px] bg-[#0d1117] border-r border-[#30363d] hidden md:flex flex-col py-4 px-3 shrink-0">
            <div className="text-[#e6edf3] font-semibold px-2 mb-4 flex items-center gap-2">
              <span className="w-5 h-5 rounded-md bg-[#30363d]" /> gitbranch
            </div>
            <div className="space-y-1">
              {[
                { icon: Code2, label: "Code" },
                { icon: GitPullRequest, label: "Issues", count: "31", active: true },
                { icon: GitPullRequest, label: "Pull Requests", count: "1" },
                { icon: MessageSquare, label: "Discussions" },
                { icon: Zap, label: "Actions" },
                { icon: Box, label: "Projects" },
                { icon: Shield, label: "Security" },
                { icon: BarChart3, label: "Insights" }
              ].map((item, i) => (
                <div key={i} className={`flex items-center justify-between px-2 py-1.5 rounded-md text-sm ${item.active ? 'bg-[#21262d] text-[#e6edf3]' : 'text-[#8d96a0] hover:bg-[#21262d] hover:text-[#e6edf3] cursor-pointer'}`}>
                  <div className="flex items-center gap-2">
                    <item.icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </div>
                  {item.count && <span className="text-xs font-mono">{item.count}</span>}
                </div>
              ))}
            </div>
          </div>

          {/* GitHub Main Area */}
          <div className="flex-1 bg-[#0d1117] flex flex-col min-w-0">
            {/* Header */}
            <div className="border-b border-[#30363d] p-3 md:p-6">
              <div className="flex items-center gap-3 mb-2 md:mb-4">
                <h1 className="text-[18px] md:text-[28px] text-[#e6edf3] font-semibold leading-tight">Issue Tokenized Treasury <span className="text-[#8d96a0] font-light">#48</span></h1>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[#238636] text-sm flex items-center gap-1 font-medium">
                  <CheckCircle2 className="w-4 h-4" /> Open
                </span>
                <span className="text-[#8d96a0] text-sm">
                  <strong className="text-[#e6edf3]">your-name</strong> opened this issue 2 hours ago · 1 comment
                </span>
              </div>
            </div>

            {/* Comments Thread */}
            <div className="flex-1 p-3 md:p-6 flex flex-col gap-4 md:gap-6 overflow-y-auto">
              {/* User Comment */}
              <div className="flex gap-2 md:gap-4">
                <img src="https://api.dicebear.com/9.x/adventurer/svg?seed=yourname&backgroundColor=b6e3f4" className="w-7 h-7 md:w-10 md:h-10 rounded-full shrink-0 bg-[#b6e3f4]" alt="avatar" />
                <div className="flex-1 border border-[#30363d] rounded-lg bg-[#0d1117] overflow-hidden min-w-0">
                  <div className="bg-[#161b22] border-b border-[#30363d] px-3 py-1.5 flex flex-wrap items-center gap-x-1 text-xs md:text-sm text-[#8d96a0]">
                    <strong className="text-[#e6edf3]">your-name</strong><span>commented 2 hours ago</span>
                  </div>
                  <div className="p-3 text-[#e6edf3] text-xs md:text-sm font-mono break-words">
                    @gitbranch-bot Create a 2,500,000 USDG treasury for Real Estate Fund Series A
                  </div>
                </div>
              </div>

              {/* Bot Comment */}
              <div className="flex gap-2 md:gap-4">
                <div className="w-7 h-7 md:w-10 md:h-10 rounded-full bg-[#238636] shrink-0 flex items-center justify-center">
                  <Bot className="w-4 h-4 md:w-6 md:h-6 text-white" />
                </div>
                <div className="flex-1 border border-[#30363d] rounded-lg bg-[#0d1117] overflow-hidden min-w-0">
                  <div className="bg-[#161b22] border-b border-[#30363d] px-3 py-1.5 flex flex-wrap items-center gap-x-1 text-xs md:text-sm text-[#8d96a0]">
                    <strong className="text-[#e6edf3]">gitbranch-bot</strong><span className="text-[#6F63FF] font-medium">bot</span><span>commented 1 hour ago</span>
                  </div>
                  <div className="p-4 text-[#e6edf3] text-sm leading-relaxed">
                    <p className="mb-4">Treasury created successfully. Here is the execution summary:</p>
                    <ul className="space-y-2 mb-4 font-mono text-xs">
                      <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#238636]" /> Compliance checks passed</li>
                      <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#238636]" /> Smart contract executed</li>
                      <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#238636]" /> Treasury state updated on Robinhood</li>
                    </ul>
                    <a href="https://robinhoodchain.blockscout.com" target="_blank" rel="noopener noreferrer" className="text-[#2f81f7] hover:underline">View transaction on Explorer →</a>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* GitHub Right Sidebar */}
          <div className="w-[280px] bg-[#0d1117] border-l border-[#30363d] hidden lg:block p-4 space-y-6">
            <div>
              <div className="text-[#8d96a0] font-semibold text-xs mb-2">About</div>
              <div className="flex flex-col gap-2">
                <div className="text-[#e6edf3] text-sm flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#238636]" /> Treasury operations</div>
                <div className="text-[#e6edf3] text-sm flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#238636]" /> RWA settlement</div>
                <div className="text-[#e6edf3] text-sm flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#238636]" /> Compliant by default</div>
              </div>
            </div>
            <div className="border-t border-[#30363d] pt-4">
              <div className="text-[#8d96a0] font-semibold text-xs mb-2">Milestone</div>
              <div className="text-[#e6edf3] text-sm">Q3 2026 Operations</div>
            </div>
            <div className="border-t border-[#30363d] pt-4">
              <div className="text-[#8d96a0] font-semibold text-xs mb-2">GitBranch Activity</div>
              <div className="text-[#e6edf3] text-xs font-mono break-all bg-[#161b22] p-2 rounded-md border border-[#30363d]">
                TX: 0x4f2a99...b82e<br/>
                Net: Robinhood
              </div>
            </div>
          </div>
        </motion.div>

        {/* Feature Cards Below */}
        <motion.div 
          ref={ref}
          initial="hidden"
          animate={isInView ? "visible" : "hidden"}
          variants={staggerContainer}
          className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-12"
        >
          {[
            { icon: Bot, title: "GitBranch Bot", desc: "Natural language banking" },
            { icon: GitBranch, title: "GitHub App", desc: "Native integration" },
            { icon: Landmark, title: "Repository Treasury", desc: "Funds tied to code" },
            { icon: Zap, title: "Issues Automation", desc: "Trigger operations" },
            { icon: GitPullRequest, title: "PR Automation", desc: "Merge-to-pay logic" },
            { icon: MessageSquare, title: "Discussions", desc: "Team financial consensus" },
            { icon: Cpu, title: "AI Commands", desc: "Complex logic interpretation" },
            { icon: Shield, title: "Identity Access", desc: "GitHub SSO mapping" }
          ].map((feature, i) => (
            <motion.div 
              key={i} 
              variants={cardVariants}
              className="bg-[#1e2028] border border-[#2a2b36] rounded-xl p-5 hover:border-[#6F63FF]/50 transition-colors cursor-pointer group"
            >
              <feature.icon className="w-5 h-5 text-[#6F63FF] mb-3" />
              <div className="font-bold text-white text-sm mb-1">{feature.title}</div>
              <div className="text-xs text-[#8d96a0]">{feature.desc}</div>
            </motion.div>
          ))}
        </motion.div>

      </div>
    </section>
  );
}

function PlatformProductsSection() {
  const products = [
    { icon: Landmark, title: "GitTreasury", desc: "Treasury ops on Robinhood Network." },
    { icon: Lock, title: "GitVault", desc: "Multi-sig custody for digital assets." },
    { icon: CreditCard, title: "GitPayments", desc: "Stablecoin payments & settlement." },
    { icon: ArrowRightLeft, title: "GitSettlement", desc: "On-chain financial finality." },
    { icon: Shield, title: "GitCompliance", desc: "Automated KYC, AML & policy." },
    { icon: Fingerprint, title: "GitIdentity", desc: "Decentralized identity & SSO." },
    { icon: BarChart3, title: "GitPortfolio", desc: "Track RWAs & investments live." },
    { icon: BookOpen, title: "GitAccounting", desc: "DeFi-native financial reporting." },
    { icon: Workflow, title: "GitWorkflow", desc: "Custom approval pipelines." },
    { icon: Network, title: "GitMCP", desc: "AI agents via MCP protocol." },
    { icon: Code2, title: "GitAPI", desc: "APIs & SDKs for every language." },
    { icon: Cpu, title: "GitAI", desc: "AI for treasury, risk & compliance." }
  ];

  return (
    <section className="py-32" style={{ backgroundColor: '#FAFAF8' }}>
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-6">
          <FadeInView className="max-w-2xl">
            <h2 className="text-[48px] md:text-[56px] font-bold text-[#111111] leading-tight tracking-tight mb-6">
              All the financial primitives you need.
            </h2>
            <p className="text-xl text-[#6A6D74] leading-relaxed">
              Every component of modern financial infrastructure, available as programmable modules that integrate directly with your GitHub workflow.
            </p>
          </FadeInView>
          <FadeInView delay={0.2}>
            <Link href="/docs" className="inline-flex items-center gap-2 text-[#111111] font-bold hover:text-[#6F63FF] transition-colors border-b border-[#111111] hover:border-[#6F63FF] pb-1">
              View all products <ChevronRight className="w-4 h-4" />
            </Link>
          </FadeInView>
        </div>

        {/* Mobile: 2-column grid */}
        <div className="grid grid-cols-2 gap-3 md:hidden">
          {products.map((product, i) => (
            <div key={i} className="bg-white border border-[#E8E8E8] rounded-2xl p-3 flex flex-col cursor-pointer">
              <product.icon className="w-5 h-5 text-[#6F63FF] mb-2" />
              <h3 className="font-bold text-sm text-[#111111] mb-1 leading-snug">{product.title}</h3>
              <p className="text-[#6A6D74] text-xs leading-relaxed">{product.desc}</p>
            </div>
          ))}
        </div>

        {/* Desktop: grid */}
        <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product, i) => (
            <FadeInView key={i} delay={i * 0.05}>
              <div className="bg-white border border-[#E8E8E8] rounded-2xl p-8 hover:border-[#6F63FF] hover:shadow-[0_10px_40px_rgba(111,99,255,0.08)] transition-all duration-300 cursor-pointer group h-full flex flex-col">
                <product.icon className="w-7 h-7 text-[#6F63FF] mb-6 transform group-hover:scale-110 transition-transform" />
                <h3 className="font-bold text-xl text-[#111111] mb-3">{product.title}</h3>
                <p className="text-[#6A6D74] text-sm leading-relaxed flex-1">{product.desc}</p>
                <div className="mt-6 flex justify-end">
                  <ChevronRight className="w-5 h-5 text-[#E8E8E8] group-hover:text-[#6F63FF] transform group-hover:translate-x-1 transition-all" />
                </div>
              </div>
            </FadeInView>
          ))}
        </div>
      </div>
    </section>
  );
}

function BankingArchitectureSection() {
  return (
    <section className="py-32 border-y border-[#E8E8E8] overflow-hidden" style={{ backgroundColor: '#F9F7F4' }}>
      <div className="max-w-7xl mx-auto px-6 text-center">
        <FadeInView className="max-w-3xl mx-auto mb-20">
          <h2 className="text-[48px] md:text-[56px] font-bold text-[#111111] leading-tight tracking-tight mb-6">
            Enterprise grade.<br />Built for scale.
          </h2>
          <p className="text-xl text-[#6A6D74] leading-relaxed">
            GitBranch layers programmable finance on top of GitHub, creating a complete financial operating system with smart contracts as the settlement layer.
          </p>
        </FadeInView>

        <FadeInView delay={0.2} className="relative max-w-4xl mx-auto">
          <div className="flex flex-col items-center">
            
            {/* Top Box */}
            <div className="bg-white border border-[#E8E8E8] rounded-xl px-6 md:px-12 py-4 md:py-5 shadow-sm relative z-10 w-48 md:w-64">
              <span className="text-sm font-bold text-[#111111]">Organizations & Teams</span>
            </div>

            {/* Arrow down */}
            <div className="h-10 w-px bg-transparent relative">
              <div className="absolute inset-0 border-l-2 border-dashed border-[#6A6D74] opacity-30" />
            </div>

            {/* Box 2 */}
            <div className="bg-[#F4F4F2] border border-[#E8E8E8] rounded-xl px-8 md:px-16 py-5 md:py-6 shadow-sm relative z-10 w-60 md:w-80">
              <span className="text-base font-bold text-[#111111] block mb-1">GitHub</span>
              <span className="text-xs text-[#6A6D74]">Your workflow interface</span>
            </div>

            {/* Arrow down */}
            <div className="h-10 w-px bg-transparent relative">
              <div className="absolute inset-0 border-l-2 border-dashed border-[#6F63FF] opacity-50" />
            </div>

            {/* Box 3 - Platform */}
            <div className="bg-[#6F63FF] shadow-[0_10px_40px_rgba(111,99,255,0.3)] rounded-2xl px-20 py-8 relative z-10 w-full max-w-md">
              <span className="text-2xl font-bold text-white block">GitBranch Platform</span>
            </div>

            {/* Arrow down */}
            <div className="h-10 w-px bg-transparent relative">
              <div className="absolute inset-0 border-l-2 border-dashed border-[#6F63FF] opacity-50" />
            </div>

            {/* Box row 4 */}
            <div className="flex flex-wrap justify-center gap-3 relative z-10 w-full">
              {["Treasury", "Payments", "Vault", "Accounting", "Compliance", "Workflow"].map((m, i) => (
                <div key={i} className="bg-white border border-[#E8E8E8] rounded-lg px-6 py-3 text-sm font-medium text-[#111111]">
                  {m}
                </div>
              ))}
            </div>

            {/* Arrow down */}
            <div className="h-10 w-px bg-transparent relative">
              <div className="absolute inset-0 border-l-2 border-dashed border-[#6A6D74] opacity-30" />
            </div>

            {/* Box 5 */}
            <div className="bg-[#111111] text-white rounded-xl px-8 md:px-16 py-5 md:py-6 relative z-10 w-60 md:w-80">
              <span className="text-base font-bold block">Smart Contracts</span>
            </div>

            {/* Arrow down */}
            <div className="h-10 w-px bg-transparent relative">
              <div className="absolute inset-0 border-l-2 border-dashed border-[#6A6D74] opacity-30" />
            </div>

            {/* Box 6 */}
            <div className="bg-white border border-[#E8E8E8] rounded-xl px-10 py-8 relative z-10 w-full max-w-2xl flex flex-col items-center">
              <span className="text-sm font-bold text-[#111111] mb-6">Blockchain Networks & Settlement</span>
              <div className="flex justify-center">
                <span className="text-sm font-semibold text-[#111111] flex items-center gap-2">
                  <img src="/logos/robinhood.png" alt="Robinhood" className="h-10 w-10 object-contain" />
                  Robinhood Network
                </span>
              </div>
            </div>

          </div>
        </FadeInView>
      </div>
    </section>
  );
}

function McpInfrastructureSection() {
  return (
    <section className="py-32 bg-[#121318] overflow-hidden relative">
      <div className="max-w-7xl mx-auto px-6 text-center">
        
        <FadeInView className="max-w-3xl mx-auto mb-24">
          <h2 className="text-[48px] md:text-[56px] font-bold text-white leading-tight tracking-tight mb-6">
            The universal layer for<br />AI and developer tools.
          </h2>
          <p className="text-xl text-[#8d96a0] leading-relaxed">
            GitBranch MCP connects every major AI assistant and developer tool to your complete financial infrastructure through a single, standardized protocol.
          </p>
        </FadeInView>

        <div className="relative h-[520px] md:h-[500px] flex items-center justify-center">
          {/* Animated SVG Lines */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 1000 500" preserveAspectRatio="xMidYMid slice">
            <style>
              {`
                .mcp-line { stroke-dasharray: 10; animation: dash 20s linear infinite; }
                @keyframes dash { to { stroke-dashoffset: -1000; } }
              `}
            </style>
            {[
              "M250,150 L500,250", "M350,120 L500,250", "M500,100 L500,250", "M650,120 L500,250", "M750,150 L500,250",
              "M500,250 L200,380", "M500,250 L350,400", "M500,250 L500,420", "M500,250 L650,400", "M500,250 L800,380"
            ].map((path, i) => (
              <path key={i} d={path} className="mcp-line" stroke="#6F63FF" strokeWidth="1" strokeOpacity="0.4" fill="none" />
            ))}
          </svg>

          {/* AI Tools (Top) */}
          <div className="absolute top-4 md:top-24 w-full flex justify-center gap-3 md:gap-8 flex-wrap px-4">
            {[
              { src: "/logos/claude.png", name: "Claude" },
              { src: "/logos/chatgpt.png", name: "ChatGPT" },
              { src: "/logos/gemini.png", name: "Gemini" },
              { src: "/logos/cursor.png", name: "Cursor" },
              { src: "/logos/copilot.png", name: "Copilot" },
              { src: "/logos/grok.png", name: "Grok" },
            ].map(({ src, name }, i) => (
              <motion.div 
                key={i}
                initial={{ opacity: 0, y: -20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                viewport={{ once: true }}
                className="flex items-center gap-2 z-10 drop-shadow-xl bg-white/10 backdrop-blur-sm rounded-xl px-3 py-2 border border-white/20"
              >
                <img src={src} alt={name} className="w-5 h-5 object-contain rounded-sm" />
                <span className="text-white text-sm font-semibold">{name}</span>
              </motion.div>
            ))}
          </div>

          {/* Center Hub */}
          <motion.div 
            initial={{ scale: 0.8, opacity: 0 }}
            whileInView={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            viewport={{ once: true }}
            className="bg-[#1a1b23] border border-[#6F63FF]/40 rounded-2xl px-12 py-8 relative z-20"
            style={{ boxShadow: '0 0 60px rgba(111,99,255,0.25)' }}
          >
            <h3 className="text-white font-bold text-2xl mb-2">GitBranch MCP</h3>
            <p className="text-[#6F63FF] text-sm uppercase tracking-widest font-bold">Universal Gateway</p>
          </motion.div>

          {/* MCP Endpoints (Bottom) */}
          <div className="absolute bottom-4 md:bottom-20 w-full flex justify-center gap-5 md:gap-10 flex-wrap px-4 max-w-4xl mx-auto">
            {["Treasury", "Payments", "Vault", "Accounting", "Compliance", "Portfolio"].map((endpoint, i) => (
              <motion.div 
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.3 + (i * 0.1) }}
                viewport={{ once: true }}
                className="text-[#a0a0b0] font-medium text-sm flex items-center gap-2 z-10"
              >
                <Box className="w-4 h-4 text-[#6F63FF]" /> {endpoint}
              </motion.div>
            ))}
          </div>

        </div>
      </div>
    </section>
  );
}

function AiInfrastructureSection() {
  return (
    <section className="py-32 relative bg-[#FAFAF8] overflow-hidden">
      {/* Subtle Aurora Background */}
      <div className="absolute top-0 left-1/4 w-[800px] h-[800px] bg-[#6F63FF] opacity-[0.03] blur-[150px] rounded-full pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-[600px] h-[600px] bg-blue-500 opacity-[0.03] blur-[150px] rounded-full pointer-events-none" />

      <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-20 items-center relative z-10">
        
        <div className="lg:col-span-5">
          <FadeInView>
            <h2 className="text-[48px] md:text-[56px] font-bold text-[#111111] leading-tight tracking-tight mb-6">
              AI agents for<br />modern finance.
            </h2>
            <p className="text-xl text-[#6A6D74] leading-relaxed mb-12">
              GitBranch deploys specialized AI agents for every financial function, from treasury management to real-time risk monitoring. They work autonomously or alongside your team in GitHub.
            </p>

            <div className="space-y-6">
              {[
                "Portfolio Intelligence",
                "Accounting Automation",
                "Risk Analysis Engine",
                "Cash Flow Modeling",
                "Smart Compliance"
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-4 text-lg text-[#111111] font-medium">
                  <CheckCircle2 className="w-6 h-6 text-[#6F63FF]" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </FadeInView>
        </div>

        <div className="lg:col-span-7">
          <motion.div 
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            variants={staggerContainer}
            className="grid grid-cols-1 sm:grid-cols-2 gap-4"
          >
            {[
              { title: "Treasury Copilot", desc: "Manages allocations, rebalancing, and optimal yield generation." },
              { title: "Accounting AI", desc: "Automated reconciliation, categorization, and ledger entries." },
              { title: "Portfolio AI", desc: "Real-time asset optimization on Robinhood Network." },
              { title: "Cash Flow AI", desc: "Predictive liquidity management and burn rate analysis." },
              { title: "Risk Analysis", desc: "Continuous exposure monitoring and anomaly detection." },
              { title: "Compliance AI", desc: "Automated regulatory adherence and policy enforcement." }
            ].map((agent, i) => (
              <motion.div 
                key={i}
                variants={cardVariants}
                className="bg-white border border-[#E8E8E8] rounded-2xl p-6 hover:shadow-lg transition-shadow"
              >
                <Cpu className="w-6 h-6 text-[#6F63FF] mb-4" />
                <h4 className="font-bold text-[#111111] mb-2 text-lg">{agent.title}</h4>
                <p className="text-[#6A6D74] text-sm leading-relaxed">{agent.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>

      </div>
    </section>
  );
}

function DeveloperPlatformSection() {
  return (
    <section className="flex flex-col lg:flex-row" style={{ minHeight: '680px' }}>
      {/* Left — light */}
      <div className="w-full lg:w-[42%] bg-[#F4F4F2] py-16 px-8 lg:px-16 flex items-center">
        <FadeInView className="w-full">
          <p className="text-xs font-bold tracking-widest uppercase text-[#6F63FF] mb-4">Developer Platform</p>
          <h2 className="text-[40px] md:text-[48px] font-bold text-[#111111] leading-tight tracking-tight mb-5">
            Everything you need<br />to build on GitBranch.
          </h2>
          <p className="text-lg text-[#6A6D74] leading-relaxed mb-10">
            A complete suite of APIs, SDKs, and tools for building financial infrastructure. Integrate treasury, payments, and compliance into any application in minutes.
          </p>

          <div className="grid grid-cols-2 gap-3 mb-10">
            {[
              { icon: Network, title: "REST API", desc: "Full HTTP API" },
              { icon: Code2, title: "TypeScript SDK", desc: "Type-safe client" },
              { icon: Code2, title: "Python SDK", desc: "For data & ML" },
              { icon: Zap, title: "Webhooks", desc: "Real-time events" },
              { icon: Box, title: "CLI Tools", desc: "Terminal access" },
              { icon: SiGithub, title: "GitHub App", desc: "Native install" }
            ].map((tool, i) => (
              <div key={i} className="flex flex-col gap-2 p-3 rounded-xl bg-white border border-[#E8E8E8] hover:border-[#6F63FF] transition-colors group cursor-pointer">
                <div className="w-8 h-8 rounded-lg bg-[#F4F4F2] flex items-center justify-center flex-shrink-0 group-hover:bg-[#6F63FF]/10 transition-colors">
                  <tool.icon className="w-4 h-4 text-[#111111] group-hover:text-[#6F63FF] transition-colors" />
                </div>
                <div>
                  <div className="text-sm font-bold text-[#111111] leading-snug mb-0.5">{tool.title}</div>
                  <div className="text-xs text-[#6A6D74]">{tool.desc}</div>
                </div>
              </div>
            ))}
          </div>

          <Link href="/docs" className="inline-flex items-center gap-2 text-[#111111] font-bold hover:text-[#6F63FF] transition-colors text-sm">
            View developer docs <ChevronRight className="w-4 h-4" />
          </Link>
        </FadeInView>
      </div>

      {/* Right — dark code editor, fills full height */}
      <div className="flex-1 bg-[#0d1117] flex flex-col overflow-hidden">
        {/* Editor chrome */}
        <div className="h-11 bg-[#161b22] border-b border-[#30363d] flex items-center px-4 gap-0 flex-shrink-0">
          <div className="flex gap-1.5 mr-4">
            <div className="w-3 h-3 rounded-full bg-[#FF5F56]" />
            <div className="w-3 h-3 rounded-full bg-[#FFBD2E]" />
            <div className="w-3 h-3 rounded-full bg-[#27C93F]" />
          </div>
          {/* Tabs */}
          {["treasury.ts", "compliance.ts", "webhook.ts"].map((tab, i) => (
            <div key={tab} className={`px-4 py-2 text-xs font-mono border-r border-[#30363d] cursor-pointer transition-colors ${i === 0 ? 'bg-[#0d1117] text-[#e6edf3]' : 'text-[#8d96a0] hover:text-[#e6edf3]'}`}>
              {tab}
            </div>
          ))}
        </div>

        {/* Line numbers + code */}
        <div className="flex flex-1 overflow-auto">
          {/* Line numbers */}
          <div className="py-5 px-3 text-right select-none flex-shrink-0" style={{ minWidth: '48px' }}>
            {Array.from({ length: 28 }, (_, i) => (
              <div key={i} className="text-xs font-mono leading-6 text-[#404040]">{i + 1}</div>
            ))}
          </div>
          {/* Code */}
          <div className="py-5 pr-8 overflow-x-auto flex-1">
            <pre className="text-sm font-mono leading-6 whitespace-pre">
<span className="text-[#6A6D74]">// GitBranch SDK — TypeScript</span>{"\n"}
<span className="text-[#c678dd]">import</span>{" { GitBranch, TreasuryOptions } "}<span className="text-[#c678dd]">from</span>{" "}<span className="text-[#98c379]">'@gitbranch/sdk'</span>{"\n"}
{"\n"}
<span className="text-[#c678dd]">const</span>{" client = "}<span className="text-[#c678dd]">new</span>{" "}<span className="text-[#e5c07b]">GitBranch</span>{"({"}{"\n"}
{"  "}<span className="text-[#e06c75]">apiKey</span>{": process."}<span className="text-[#61afef]">env</span>{".GITBRANCH_KEY,"}{"\n"}
{"  "}<span className="text-[#e06c75]">org</span>{": "}<span className="text-[#98c379]">'gitbranch'</span>{","}{"\n"}
{"  "}<span className="text-[#e06c75]">network</span>{": "}<span className="text-[#98c379]">'robinhood'</span>{"\n"}
{"})"}{"\n"}
{"\n"}
<span className="text-[#6A6D74]">// Create a treasury and issue USDG</span>{"\n"}
<span className="text-[#c678dd]">const</span>{" treasury = "}<span className="text-[#c678dd]">await</span>{" client.treasury."}<span className="text-[#61afef]">create</span>{"({"}{"\n"}
{"  "}<span className="text-[#e06c75]">name</span>{": "}<span className="text-[#98c379]">'Operations Fund Q3'</span>{","}{"\n"}
{"  "}<span className="text-[#e06c75]">currency</span>{": "}<span className="text-[#98c379]">'USDG'</span>{","}{"\n"}
{"  "}<span className="text-[#e06c75]">initialDeposit</span>{": "}<span className="text-[#d19a66]">50_000</span>{","}{"\n"}
{"  "}<span className="text-[#e06c75]">compliance</span>{": {"} <span className="text-[#e06c75]">kyc</span>{": "}<span className="text-[#d19a66]">true</span>{", "}<span className="text-[#e06c75]">aml</span>{": "}<span className="text-[#d19a66]">true</span>{" }"}{"\n"}
{"})"}{"\n"}
{"\n"}
<span className="text-[#6A6D74]">// Schedule automated vendor payment</span>{"\n"}
<span className="text-[#c678dd]">await</span>{" client.payments."}<span className="text-[#61afef]">schedule</span>{"({"}{"\n"}
{"  "}<span className="text-[#e06c75]">from</span>{": treasury.id,"}{"\n"}
{"  "}<span className="text-[#e06c75]">to</span>{": "}<span className="text-[#98c379]">'vendor_0x4f2a...'</span>{","}{"\n"}
{"  "}<span className="text-[#e06c75]">amount</span>{": "}<span className="text-[#d19a66]">3_200</span>{","}{"\n"}
{"  "}<span className="text-[#e06c75]">currency</span>{": "}<span className="text-[#98c379]">'USDG'</span>{","}{"\n"}
{"  "}<span className="text-[#e06c75]">recurrence</span>{": "}<span className="text-[#98c379]">'monthly'</span>{"\n"}
{"})"}{"\n"}
{"\n"}
<span className="text-[#6A6D74]">// trsy_01hx9k2m3n4p5q → payment_confirmed</span>
            </pre>
          </div>
        </div>

        {/* Status bar */}
        <div className="h-7 bg-[#6F63FF] flex items-center px-4 gap-4 flex-shrink-0">
          <span className="text-xs text-white/80 font-mono">TypeScript</span>
          <span className="text-xs text-white/60 font-mono">UTF-8</span>
          <span className="text-xs text-white/60 font-mono ml-auto">GitBranch SDK v2.1.0</span>
        </div>
      </div>
    </section>
  );
}

function EnterpriseSecuritySection() {
  return (
    <section className="py-32 bg-white">
      <div className="max-w-7xl mx-auto px-6">
        
        <FadeInView className="max-w-3xl mb-24">
          <h2 className="text-[48px] md:text-[56px] font-bold text-[#111111] leading-tight tracking-tight mb-6">
            Security and compliance<br />built in.
          </h2>
          <p className="text-xl text-[#6A6D74] leading-relaxed">
            GitBranch is built with enterprise-grade security from the ground up. Every financial operation is protected by verified smart contracts, multi-signature authorization, and comprehensive audit trails.
          </p>
        </FadeInView>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
          
          <motion.div 
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={staggerContainer}
            className="space-y-10"
          >
            {[
              { title: "Verified Smart Contracts", desc: "All contracts audited and verified on-chain." },
              { title: "Open Source", desc: "Fully transparent codebase on GitHub for complete visibility." },
              { title: "Role Based Access", desc: "Granular permissions mapped directly to your organization members." },
              { title: "Multi Signature Security", desc: "Require multiple approvals for sensitive or high-value operations." },
              { title: "SOC 2 Ready", desc: "Compliance framework aligned with enterprise requirements." },
              { title: "Real-time Monitoring", desc: "Continuous transaction and anomaly detection algorithms." }
            ].map((feat, i) => (
              <motion.div key={i} variants={cardVariants} className="flex gap-6">
                <div className="w-12 h-12 shrink-0 rounded-full bg-[#FAFAF8] border border-[#E8E8E8] flex items-center justify-center">
                  <Shield className="w-5 h-5 text-[#6F63FF]" />
                </div>
                <div>
                  <h4 className="font-bold text-xl text-[#111111] mb-2">{feat.title}</h4>
                  <p className="text-[#6A6D74] leading-relaxed">{feat.desc}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>

          <FadeInView delay={0.3} className="flex justify-center">
            {/* Elegant Shield Graphic */}
            <div className="relative w-full max-w-[280px] md:max-w-[400px] aspect-square flex items-center justify-center">
              <div className="absolute inset-0 bg-[#6F63FF] opacity-5 blur-[100px] rounded-full" />
              <svg viewBox="0 0 200 200" className="w-full h-full relative z-10" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M100 20 L170 50 L170 110 C170 150 100 180 100 180 C100 180 30 150 30 110 L30 50 L100 20 Z" stroke="#E8E8E8" strokeWidth="1" />
                <path d="M100 35 L155 60 L155 105 C155 135 100 160 100 160 C100 160 45 135 45 105 L45 60 L100 35 Z" stroke="#E8E8E8" strokeWidth="1" />
                <path d="M100 50 L140 70 L140 100 C140 120 100 140 100 140 C100 140 60 120 60 100 L60 70 L100 50 Z" stroke="#6F63FF" strokeWidth="2" fill="rgba(111,99,255,0.05)" />
                <circle cx="100" cy="95" r="15" fill="#6F63FF" />
              </svg>
            </div>
          </FadeInView>

        </div>

      </div>
    </section>
  );
}

function FinalCtaSection() {
  return (
    <section className="min-h-[80vh] flex items-center justify-center bg-[#121318] relative overflow-hidden">
      {/* Abstract Background */}
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-[#6F63FF] opacity-20 blur-[150px] rounded-full pointer-events-none mix-blend-screen" />
      <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-blue-600 opacity-20 blur-[150px] rounded-full pointer-events-none mix-blend-screen" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-purple-900 opacity-10 blur-[150px] rounded-full pointer-events-none" />

      <div className="relative z-10 text-center max-w-4xl mx-auto px-6">
        <FadeInView>
          <h2 className="text-[32px] md:text-[56px] lg:text-[84px] font-bold text-white leading-tight tracking-tight mb-6 md:mb-8">
            Build the future of<br />banking inside GitHub.
          </h2>
          <p className="text-xl md:text-2xl text-[#8d96a0] mb-12 max-w-2xl mx-auto leading-relaxed">
            Join the next generation of organizations building the financial infrastructure of the internet.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
            <button className="w-full sm:w-auto bg-white text-[#111111] rounded-full px-10 py-4 text-lg font-bold hover:bg-gray-100 transition-colors">
              Start Building Now
            </button>
            <button className="w-full sm:w-auto border border-white/30 text-white rounded-full px-10 py-4 text-lg font-bold hover:border-white/60 transition-colors">
              Read Documentation
            </button>
          </div>
        </FadeInView>
      </div>
    </section>
  );
}

function GBFooter() {
  return (
    <footer className="bg-[#0D0E12] py-24">
      <div className="max-w-7xl mx-auto px-6">
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-16 gap-8">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <img src="/logo.png" alt="GitBranch" className="w-8 h-8 rounded-lg object-cover flex-shrink-0" />
              <span className="text-white font-bold text-2xl tracking-tight">GitBranch</span>
            </div>
            <p className="text-[#8d96a0] text-lg">The Banking Infrastructure for Tokenized Assets.</p>
          </div>
          
          <div className="bg-[#1a1b23] border border-[#2a2b3d] rounded-2xl p-5 flex flex-col gap-3 w-full md:w-auto md:max-w-md">
            <div>
              <h4 className="text-white font-bold mb-1">Stay Updated</h4>
              <p className="text-[#8d96a0] text-sm">Product updates and platform news.</p>
            </div>
            <div className="flex">
              <input type="email" placeholder="Email address" className="bg-[#121318] border border-[#2a2b3d] rounded-l-lg px-3 py-2 text-white text-sm outline-none flex-1 min-w-0" />
              <button className="bg-[#6F63FF] text-white px-4 py-2 rounded-r-lg text-sm font-bold hover:bg-[#5a4fee] transition-colors whitespace-nowrap">
                Subscribe
              </button>
            </div>
          </div>
        </div>

        <div className="h-px bg-[#2a2b3d] w-full mb-16" />

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-10 mb-20">
          <div>
            <h5 className="text-white font-bold mb-6">Platform</h5>
            <ul className="space-y-4">
              {([
                { label: "GitTreasury", href: "/vault" },
                { label: "GitVault", href: "/vault" },
                { label: "GitPayments", href: "/gitswap" },
                { label: "GitSettlement", href: "/x402" },
                { label: "GitCompliance", href: "/docs" },
                { label: "GitIdentity", href: "/docs" },
              ] as {label:string;href:string}[]).map(l => (
                <li key={l.label}><Link href={l.href} className="text-[#8d96a0] hover:text-white text-sm transition-colors">{l.label}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <h5 className="text-white font-bold mb-6">Products</h5>
            <ul className="space-y-4">
              {([
                { label: "GitPortfolio", href: "/app/portfolio" },
                { label: "GitAccounting", href: "/docs" },
                { label: "GitWorkflow", href: "/github-app" },
                { label: "GitMCP", href: "/mcp" },
                { label: "GitAPI", href: "/docs" },
                { label: "GitAI", href: "/docs" },
              ] as {label:string;href:string}[]).map(l => (
                <li key={l.label}><Link href={l.href} className="text-[#8d96a0] hover:text-white text-sm transition-colors">{l.label}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <h5 className="text-white font-bold mb-6">Developers</h5>
            <ul className="space-y-4">
              {([
                { label: "REST API", href: "/docs" },
                { label: "SDK", href: "/docs" },
                { label: "Webhooks", href: "/docs" },
                { label: "CLI Tools", href: "/docs" },
                { label: "GitHub App", href: "/github-app" },
                { label: "Open Source", href: "https://github.com/gitbranch" },
              ] as {label:string;href:string}[]).map(l => (
                <li key={l.label}><a href={l.href} className="text-[#8d96a0] hover:text-white text-sm transition-colors">{l.label}</a></li>
              ))}
            </ul>
          </div>
          <div>
            <h5 className="text-white font-bold mb-6">Resources</h5>
            <ul className="space-y-4">
              {([
                { label: "Documentation", href: "/docs" },
                { label: "Architecture", href: "/docs" },
                { label: "MCP Infrastructure", href: "/mcp" },
                { label: "GitBranch Bot", href: "/github-app" },
                { label: "All Products", href: "/docs" },
                { label: "Roadmap", href: "/roadmap" },
              ] as {label:string;href:string}[]).map(l => (
                <li key={l.label}><Link href={l.href} className="text-[#8d96a0] hover:text-white text-sm transition-colors">{l.label}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <h5 className="text-white font-bold mb-6">Company</h5>
            <ul className="space-y-4">
              {([
                { label: "About", href: "/team" },
                { label: "Careers", href: "/team" },
                { label: "Blog", href: "/blog" },
                { label: "Press", href: "/team" },
                { label: "Security", href: "/security" },
                { label: "Contact", href: "https://x.com/gitbranch_org" },
              ] as {label:string;href:string}[]).map(l => (
                <li key={l.label}><a href={l.href} className="text-[#8d96a0] hover:text-white text-sm transition-colors">{l.label}</a></li>
              ))}
            </ul>
          </div>
          <div>
            <h5 className="text-white font-bold mb-6">Legal</h5>
            <ul className="space-y-4">
              {([
                { label: "Terms of Service", href: "/terms" },
                { label: "Privacy Policy", href: "/privacy" },
                { label: "Cookie Policy", href: "/privacy" },
              ] as {label:string;href:string}[]).map(l => (
                <li key={l.label}><Link href={l.href} className="text-[#8d96a0] hover:text-white text-sm transition-colors">{l.label}</Link></li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex flex-col md:flex-row justify-between items-center pt-8 border-t border-[#2a2b3d] gap-6">
          <p className="text-[#8d96a0] text-sm">
            © {new Date().getFullYear()} GitBranch Inc. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <a href="https://github.com/gitbranch" target="_blank" rel="noopener noreferrer" className="text-[#8d96a0] hover:text-white transition-colors"><SiGithub className="w-5 h-5" /></a>
            <a href="https://x.com/gitbranch_org" target="_blank" rel="noopener noreferrer" className="text-[#8d96a0] hover:text-white transition-colors"><IconX className="w-5 h-5" /></a>
            <Link href="/docs" className="text-[#8d96a0] hover:text-white transition-colors"><BookOpen className="w-5 h-5" /></Link>
          </div>
        </div>

      </div>
    </footer>
  );
}

export default function Home() {
  return (
    <div style={{ fontFamily: 'Inter, sans-serif' }} className="bg-[#FAFAF8] text-[#111111] overflow-x-hidden selection:bg-[#6F63FF] selection:text-white">
      <GBNavbar />
      <HeroSection />
      <GitHubNativeBankingSection />
      <PlatformProductsSection />
      <BankingArchitectureSection />
      <McpInfrastructureSection />
      <AiInfrastructureSection />
      <DeveloperPlatformSection />
      <EnterpriseSecuritySection />
      <FinalCtaSection />
      <GBFooter />
    </div>
  );
}
