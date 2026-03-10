"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useApp } from "@/lib/store";
import {
  LayoutDashboard,
  Users,
  ClipboardCheck,
  LogOut,
  ChevronRight,
  Menu,
  X,
  FolderOpen,
} from "lucide-react";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/projects", label: "Projects", icon: FolderOpen },
  { href: "/students", label: "Students", icon: Users },
  { href: "/attendance", label: "Attendance", icon: ClipboardCheck },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { dispatch } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const handleLogout = () => {
    dispatch({ type: "LOGOUT" });
    router.push("/login");
  };

  const SidebarContent = () => (
    <>
      <div className="p-4 lg:p-5 border-b border-border-light">
        <Link href="/dashboard" className="flex items-center gap-3 no-underline">
          <Image
            src="/logo.jpeg"
            alt="STIC Logo"
            width={40}
            height={40}
            className="rounded-lg"
          />
          <div>
            <h1
              className="text-[14px] font-bold text-primary leading-tight"
              style={{ fontFamily: "Sora, sans-serif" }}
            >
              STIC-Student
            </h1>
            <p className="text-[10px] text-text-muted leading-tight mt-0.5">
              Management Portal
            </p>
          </div>
        </Link>
      </div>

      <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        <p
          className="text-[9px] font-bold text-text-muted uppercase tracking-[0.1em] px-3 mb-3"
          style={{ fontFamily: "Sora, sans-serif" }}
        >
          Navigation
        </p>
        {navItems.map((item) => {
          const isActive =
            pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`
                flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] font-medium no-underline transition-all duration-200
                ${
                  isActive
                    ? "bg-gradient-to-r from-primary to-primary-vivid text-white shadow-md"
                    : "text-text-secondary hover:bg-primary-50 hover:text-primary"
                }
              `}
              style={{ fontFamily: "Sora, sans-serif" }}
            >
              <Icon size={17} strokeWidth={isActive ? 2.2 : 1.8} />
              <span>{item.label}</span>
              {isActive && (
                <ChevronRight size={14} className="ml-auto opacity-70" />
              )}
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-border-light">
        <div className="flex items-center gap-3 px-3 py-2 mb-2">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-light to-primary-50 flex items-center justify-center border border-primary/10">
            <span
              className="text-[12px] font-bold text-primary"
              style={{ fontFamily: "Sora, sans-serif" }}
            >
              A
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p
              className="text-[12px] font-semibold text-text-primary truncate"
              style={{ fontFamily: "Sora, sans-serif" }}
            >
              Admin
            </p>
            <p className="text-[10px] text-text-muted truncate">
              admin@stic.edu.in
            </p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-[12px] font-semibold text-danger hover:bg-danger-light transition-all duration-200 cursor-pointer border-0 bg-transparent"
          style={{ fontFamily: "Sora, sans-serif" }}
        >
          <LogOut size={15} />
          <span>Sign Out</span>
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile Header */}
      <header className="lg:hidden fixed top-0 left-0 right-0 h-14 bg-surface border-b border-border-light z-50 flex items-center justify-between px-4">
        <Link href="/dashboard" className="flex items-center gap-2.5 no-underline">
          <Image
            src="/logo.jpeg"
            alt="STIC Logo"
            width={32}
            height={32}
            className="rounded-lg"
          />
          <span
            className="text-[14px] font-bold text-primary"
            style={{ fontFamily: "Sora, sans-serif" }}
          >
            STIC-Student
          </span>
        </Link>
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-2 -mr-2 text-text-secondary hover:text-primary transition-colors bg-transparent border-0 cursor-pointer"
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </header>

      {/* Mobile Overlay */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/30 backdrop-blur-sm z-40"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile Sidebar */}
      <aside
        className={`
          lg:hidden fixed top-14 left-0 bottom-0 w-[260px] bg-surface border-r border-border-light z-50
          transform transition-transform duration-300 ease-out
          ${mobileOpen ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        <SidebarContent />
      </aside>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex fixed left-0 top-0 bottom-0 w-[240px] bg-surface border-r border-border-light flex-col z-50">
        <SidebarContent />
      </aside>
    </>
  );
}
