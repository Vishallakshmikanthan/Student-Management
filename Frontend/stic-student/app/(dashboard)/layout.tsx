"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/store";
import { api } from "@/lib/api";
import Sidebar from "@/components/sidebar";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { state, dispatch } = useApp();
  const [authChecked, setAuthChecked] = useState(false);
  const [isValid, setIsValid] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      const valid = await api.verifyToken();
      setIsValid(valid);
      if (valid) {
        dispatch({ type: "LOGIN" });
      } else {
        localStorage.removeItem("token");
        router.replace("/login");
      }
      setAuthChecked(true);
    };
    checkAuth();
  }, [router, dispatch]);

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (!isValid) return null;

  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <main className="lg:ml-[240px] min-h-screen pt-14 lg:pt-0">
        <div className="container-fluid py-5 lg:py-6 max-w-[1100px] mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
