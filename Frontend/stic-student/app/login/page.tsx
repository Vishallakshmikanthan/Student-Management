"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useApp } from "@/lib/store";
import { api } from "@/lib/api";
import { Eye, EyeOff, ArrowRight, Shield, Rocket, Users, FileText, Calendar } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const { dispatch } = useApp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    const checkExistingAuth = async () => {
      const isValid = await api.verifyToken();
      if (isValid) {
        dispatch({ type: "LOGIN" });
        router.replace("/dashboard");
      } else {
        setCheckingAuth(false);
      }
    };
    checkExistingAuth();
  }, [router, dispatch]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await api.login(email, password);
      localStorage.setItem("token", data.access_token);
      dispatch({ type: "LOGIN" });
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid credentials. Please try again.");
      setLoading(false);
    }
  };

  const features = [
    { icon: Users, label: "Student Management", desc: "Track all interns" },
    { icon: Calendar, label: "Attendance", desc: "Daily tracking" },
    { icon: FileText, label: "Auto Documents", desc: "Generate letters" },
  ];

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row overflow-hidden">
      {/* Left Panel - Immersive Hero */}
      <div className="relative lg:w-[58%] min-h-[280px] lg:min-h-screen overflow-hidden">
        {/* Gradient Background */}
        <div
          className="absolute inset-0"
          style={{
            background: "linear-gradient(135deg, #0D47A1 0%, #1565C0 35%, #1976D2 65%, #1E88E5 100%)",
          }}
        />

        {/* Animated Grid Pattern */}
        <div className="absolute inset-0 opacity-[0.07]">
          <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse">
                <path d="M 50 0 L 0 0 0 50" fill="none" stroke="white" strokeWidth="1"/>
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>
        </div>

        {/* Floating Geometric Shapes */}
        <div className="absolute inset-0 overflow-hidden">
          {/* Large circle */}
          <div 
            className="absolute w-[500px] h-[500px] rounded-full border border-white/10 animate-float-slow"
            style={{ top: "-15%", right: "-10%", animationDelay: "0s" }}
          />
          {/* Medium circle */}
          <div 
            className="absolute w-[300px] h-[300px] rounded-full border border-white/10 animate-float"
            style={{ bottom: "5%", left: "-8%", animationDelay: "2s" }}
          />
          {/* Small filled circles */}
          <div 
            className="absolute w-4 h-4 rounded-full bg-white/20 animate-float"
            style={{ top: "20%", left: "20%", animationDelay: "0.5s" }}
          />
          <div 
            className="absolute w-3 h-3 rounded-full bg-white/15 animate-float-slow"
            style={{ top: "60%", right: "30%", animationDelay: "1.5s" }}
          />
          <div 
            className="absolute w-2 h-2 rounded-full bg-white/25 animate-float"
            style={{ bottom: "30%", left: "40%", animationDelay: "3s" }}
          />
          {/* Accent squares */}
          <div 
            className="absolute w-20 h-20 border border-[#FF6D00]/30 rotate-45 animate-float"
            style={{ top: "25%", right: "20%", animationDelay: "1s" }}
          />
          <div 
            className="absolute w-12 h-12 bg-[#FF6D00]/20 rotate-12 animate-float-slow"
            style={{ bottom: "20%", right: "15%", animationDelay: "2.5s" }}
          />
        </div>

        {/* Content */}
        <div className="relative z-10 h-full flex flex-col justify-center px-8 lg:px-16 py-12 lg:py-0">
          {/* Logo */}
          <div className="animate-fade-in mb-8 lg:mb-12" style={{ opacity: 0, animationDelay: "0.1s" }}>
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 lg:w-16 lg:h-16 bg-white/15 backdrop-blur-sm rounded-2xl flex items-center justify-center shadow-lg border border-white/20">
                <Image
                  src="/logo.jpeg"
                  alt="STIC Logo"
                  width={44}
                  height={44}
                  className="rounded-xl"
                />
              </div>
              <div className="lg:hidden">
                <h1 className="text-white font-bold text-xl" style={{ fontFamily: "Sora, sans-serif" }}>
                  STIC-Student
                </h1>
                <p className="text-blue-200/80 text-xs">Management Portal</p>
              </div>
            </div>
          </div>

          {/* Headline */}
          <div className="animate-fade-in hidden lg:block" style={{ opacity: 0, animationDelay: "0.2s" }}>
            <div className="flex items-center gap-2 mb-4">
              <Rocket size={16} className="text-[#FF6D00]" />
              <span className="text-[#FF6D00] text-xs font-semibold uppercase tracking-wider" style={{ fontFamily: "Sora, sans-serif" }}>
                Techno Incubator Foundation
              </span>
            </div>
            <h2
              className="text-4xl xl:text-5xl font-bold text-white leading-[1.15] mb-5"
              style={{ fontFamily: "Sora, sans-serif" }}
            >
              Streamline Your
              <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-blue-100 to-blue-200">
                Intern Management
              </span>
            </h2>
            <p className="text-blue-100/70 text-base leading-relaxed max-w-md mb-10">
              A unified platform for tracking students, managing attendance, 
              and automating document generation.
            </p>
          </div>

          {/* Feature Pills */}
          <div className="hidden lg:flex flex-wrap gap-3 animate-fade-in" style={{ opacity: 0, animationDelay: "0.4s" }}>
            {features.map((f, i) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.label}
                  className="flex items-center gap-3 px-4 py-3 bg-white/10 backdrop-blur-sm rounded-xl border border-white/10 hover:bg-white/15 transition-colors"
                  style={{ animationDelay: `${0.5 + i * 0.1}s` }}
                >
                  <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center">
                    <Icon size={18} className="text-white" />
                  </div>
                  <div>
                    <p className="text-white text-sm font-semibold" style={{ fontFamily: "Sora, sans-serif" }}>
                      {f.label}
                    </p>
                    <p className="text-blue-200/60 text-xs">{f.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Accent Bar */}
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#FF6D00] to-transparent opacity-60" />
      </div>

      {/* Right Panel - Login Form */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12 bg-background">
        <div className="w-full max-w-[380px] animate-fade-in" style={{ opacity: 0, animationDelay: "0.3s" }}>
          {/* Mobile Brand */}
          <div className="lg:hidden text-center mb-8">
            <h2 className="text-2xl font-bold text-text-primary" style={{ fontFamily: "Sora, sans-serif" }}>
              Welcome Back
            </h2>
            <p className="text-text-secondary text-sm mt-1">
              Sign in to your admin account
            </p>
          </div>

          {/* Desktop Welcome */}
          <div className="hidden lg:block mb-8">
            <p className="text-primary font-semibold text-sm mb-2 flex items-center gap-2" style={{ fontFamily: "Sora, sans-serif" }}>
              <span className="w-8 h-[2px] bg-primary rounded-full" />
              ADMIN ACCESS
            </p>
            <h1
              className="text-3xl font-bold text-text-primary mb-2"
              style={{ fontFamily: "Sora, sans-serif" }}
            >
              Welcome back
            </h1>
            <p className="text-text-secondary text-sm">
              Enter your credentials to continue
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="label">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field"
                placeholder="admin@stic.edu.in"
                required
              />
            </div>

            <div>
              <label className="label">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-field pr-11"
                  placeholder="Enter your password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-secondary transition-colors bg-transparent border-0 cursor-pointer p-1"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 p-3 bg-danger-light rounded-lg text-danger text-[13px] font-medium animate-scale-in">
                <Shield size={16} />
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full justify-center py-3 text-[14px] disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  Sign In
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          {/* Footer */}
          <p className="text-center text-text-muted text-[11px] mt-8">
            © 2026 Sri Sairam Techno Incubator Foundation
          </p>
        </div>
      </div>
    </div>
  );
}
