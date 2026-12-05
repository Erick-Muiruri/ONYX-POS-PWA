import { Sidebar } from "@/components/layout/Sidebar";
import { MobileNav } from "@/components/layout/MobileNav";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { OfflineBanner } from "@/components/layout/OfflineBanner";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />

      <div className="flex flex-1 flex-col min-w-0">
        <OfflineBanner />

        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-card/80 backdrop-blur px-4 sm:px-6">
          <div className="flex items-center gap-2 md:hidden">
            <span className="text-base font-bold text-primary">ONYX</span>
            <span className="text-xs text-muted-foreground">POS</span>
          </div>
          <div className="hidden md:block" />
          <ThemeToggle />
        </header>

        <main className="flex-1 p-4 sm:p-6 pb-20 md:pb-6">{children}</main>
      </div>

      <MobileNav />
    </div>
  );
}