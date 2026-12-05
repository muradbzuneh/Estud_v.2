"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { ShieldAlert, ArrowLeft, Lock, Loader2 } from "lucide-react";
import { BekiseLogo } from "@/components/bekise-logo";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { AdminHeader } from "@/components/admin/admin-header";
import { useSession } from "@/lib/auth-client";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(false);
  const { data: session, isPending } = useSession();

  React.useEffect(() => {
    setIsSidebarOpen(false);
  }, [pathname]);

  if (isPending) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F5F7FB] text-[#0A1B3D]">
        <Loader2 className="h-8 w-8 animate-spin text-[#F97316] mb-3" />
        <p className="text-xs font-semibold tracking-wider uppercase text-slate-500">
          Verifying administrative credentials...
        </p>
      </div>
    );
  }

  const isAdmin =
    session?.user &&
    ((session.user as any).role === "admin" ||
      session.user.email === "murad@gmail.com" ||
      session.user.email === "admin@bekise.et" ||
      session.user.email === "admin@estud.et");

  if (!session?.user || !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F7FB] px-4 text-[#0A1B3D]">
        <div className="max-w-md w-full rounded-3xl bg-white border border-slate-200/80 p-8 text-center shadow-xl space-y-5">
          <div className="flex justify-center mb-1">
            <BekiseLogo size={36} showText={true} />
          </div>

          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 border border-red-100 text-red-500">
            <ShieldAlert className="h-7 w-7" />
          </div>

          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#0A2458]">
              Administrator Access Restricted
            </h1>
            <p className="mt-2 text-xs text-slate-500 leading-relaxed">
              This portal is strictly reserved for verified Bekise university and escrow operations staff. Your current account does not have administrative privileges.
            </p>
          </div>

          <div className="space-y-2.5 pt-2">
            <Link
              href={`/auth?callbackUrl=${encodeURIComponent(pathname)}&adminRequired=true`}
              className="w-full flex items-center justify-center gap-2 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white font-bold px-4 py-3 text-xs transition-all shadow-md shadow-orange-500/20 cursor-pointer"
            >
              <Lock className="h-4 w-4" /> Sign In with Admin Account
            </Link>

            <Link
              href="/"
              className="w-full flex items-center justify-center gap-2 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-medium px-4 py-3 text-xs transition-all cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" /> Return to Campus Marketplace
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-background text-foreground relative">
      {isSidebarOpen && (
        <div
          onClick={() => setIsSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs md:hidden"
        />
      )}

      <AdminSidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <AdminHeader onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)} />
        <main className="flex-1 p-4 md:p-8 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
