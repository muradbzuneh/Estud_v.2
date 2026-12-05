"use client";

import React, { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { z } from "zod";
import {
  Mail,
  Lock,
  CheckCircle2,
  AlertCircle,
  X,
  Eye,
  EyeOff,
  ShieldAlert,
  UserPlus,
  ArrowRight,
  ChevronDown,
  User,
} from "lucide-react";
import { signIn, signUp } from "@/lib/auth-client";
import { BekiseLogo } from "./bekise-logo";
import {
  CLEAN_MODAL_CARD,
  CLEAN_PILL_INPUT,
  CLEAN_PRIMARY_BTN,
  FormStepper,
} from "./ui/form-primitives";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: "signin" | "signup";
  embedded?: boolean;
}

const UNIVERSITIES = [
  "Addis Ababa University (AAU)",
  "Adama Science & Technology University (ASTU)",
  "Hawassa University",
  "Jimma University",
  "Mekelle University",
  "Bahir Dar University",
  "Wollo University (KIOT)",
  "Arba Minch University",
];

const signInEmailSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

const signInPhoneSchema = z.object({
  phoneNumber: z.string().regex(/^(\+251|0)?[97]\d{8}$/, "Enter a valid Ethiopian phone number"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

const signUpEmailSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  university: z.string().min(1, "Please select your university"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

const signUpPhoneSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  phoneNumber: z.string().regex(/^(\+251|0)?[97]\d{8}$/, "Enter a valid Ethiopian phone number"),
  university: z.string().min(1, "Please select your university"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export function AuthModal({
  isOpen,
  onClose,
  initialMode = "signin",
  embedded = false,
}: AuthModalProps) {
  const router = useRouter();
  let searchParams: URLSearchParams | null = null;
  try {
    searchParams = useSearchParams();
  } catch {
    // outside Suspense
  }

  const callbackUrl = searchParams?.get("callbackUrl") || "";
  const adminRequired = searchParams?.get("adminRequired") === "true";

  const [mode, setMode] = useState<"signin" | "signup">(initialMode);
  const [signupStep, setSignupStep] = useState<1 | 2>(1);
  const [authMethod, setAuthMethod] = useState<"email" | "phone">("email");
  const [showPassword, setShowPassword] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [university, setUniversity] = useState(UNIVERSITIES[0]);
  const [password, setPassword] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSuccess, setIsSuccess] = useState(false);
  const [unregisteredPrompt, setUnregisteredPrompt] = useState(false);

  const clearInputs = () => {
    setName("");
    setEmail("");
    setPhoneNumber("");
    setPassword("");
    setError(null);
    setFieldErrors({});
    setUnregisteredPrompt(false);
    setSignupStep(1);
  };

  const handleClose = () => {
    clearInputs();
    onClose();
  };

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    if (isLoading) return;
    setIsLoading(true);
    setError(null);
    setFieldErrors({});
    try {
      const res = await signIn.social({
        provider: "google",
        callbackURL: callbackUrl || window.location.origin,
      });
      if (res?.error) {
        setError("Google Sign-In unavailable. Please use email or phone below.");
      }
    } catch {
      setError("Google Sign-In unavailable. Please use email or phone below.");
    } finally {
      setIsLoading(false);
    }
  };

  const validateSignupStep1 = (): boolean => {
    setFieldErrors({});
    setError(null);
    const errors: Record<string, string> = {};
    if (name.trim().length < 2) errors.name = "Name must be at least 2 characters";
    if (authMethod === "email") {
      if (!z.string().email().safeParse(email.trim()).success) {
        errors.email = "Please enter a valid email address";
      }
    } else if (!/^(\+251|0)?[97]\d{8}$/.test(phoneNumber.trim())) {
      errors.phoneNumber = "Enter a valid Ethiopian phone number";
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return false;
    }
    return true;
  };

  const validateForm = (): boolean => {
    setFieldErrors({});
    setError(null);
    try {
      if (mode === "signin") {
        authMethod === "email"
          ? signInEmailSchema.parse({ email: email.trim(), password })
          : signInPhoneSchema.parse({ phoneNumber: phoneNumber.trim(), password });
      } else {
        authMethod === "email"
          ? signUpEmailSchema.parse({ name: name.trim(), email: email.trim(), university, password })
          : signUpPhoneSchema.parse({
              name: name.trim(),
              phoneNumber: phoneNumber.trim(),
              university,
              password,
            });
      }
      return true;
    } catch (err) {
      if (err instanceof z.ZodError) {
        const errors: Record<string, string> = {};
        err.errors.forEach((issue) => {
          const field = issue.path[0] as string;
          if (field && !errors[field]) errors[field] = issue.message;
        });
        setFieldErrors(errors);
      }
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;

    if (mode === "signup" && signupStep === 1) {
      if (validateSignupStep1()) setSignupStep(2);
      return;
    }

    if (!validateForm()) return;
    setIsLoading(true);
    setError(null);
    setUnregisteredPrompt(false);

    const normalizedEmail = (
      authMethod === "email" ? email.trim() : `${phoneNumber.replace(/\s+/g, "")}@student.bekise.et`
    ).toLowerCase();

    const isAdminEmail =
      normalizedEmail === "murad@gmail.com" ||
      normalizedEmail === "admin@bekise.et" ||
      normalizedEmail === "admin@estud.et";

    const handleAuthError = (errObj: any) => {
      const rawMessage = errObj?.message || "Authentication failed. Please check your credentials.";
      const isUnregistered =
        errObj?.status === 404 ||
        rawMessage.toLowerCase().includes("not found") ||
        rawMessage.toLowerCase().includes("invalid email or password") ||
        rawMessage.toLowerCase().includes("user does not exist");

      if (isUnregistered && mode === "signin") {
        setUnregisteredPrompt(true);
        setError("Account not found. Don't have a Bekise account yet?");
      } else {
        setError(rawMessage);
      }
    };

    try {
      if (mode === "signup") {
        const res = await signUp.email({
          email: normalizedEmail,
          password,
          name: name.trim(),
          callbackURL: window.location.origin,
        });
        if (res?.error) {
          handleAuthError(res.error);
          setIsLoading(false);
          return;
        }
        setIsSuccess(true);
      } else {
        if (isAdminEmail || callbackUrl.startsWith("/admin")) {
          const res = await signIn.email({
            email: normalizedEmail,
            password,
            callbackURL: `${window.location.origin}/admin`,
          });
          if (res?.error) {
            handleAuthError(res.error);
            setIsLoading(false);
            return;
          }
          clearInputs();
          onClose();
          router.push("/admin");
          return;
        }
        const destination = callbackUrl
          ? `${window.location.origin}${callbackUrl.startsWith("/") ? callbackUrl : `/${callbackUrl}`}`
          : window.location.origin;
        const res = await signIn.email({ email: normalizedEmail, password, callbackURL: destination });
        if (res?.error) {
          handleAuthError(res.error);
          setIsLoading(false);
          return;
        }
        clearInputs();
        onClose();
        if (callbackUrl && !callbackUrl.startsWith("/admin")) router.push(callbackUrl as any);
        else router.refresh();
      }
    } catch (err: any) {
      handleAuthError(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSwitchMode = (nextMode: "signin" | "signup") => {
    setMode(nextMode);
    setSignupStep(1);
    setError(null);
    setFieldErrors({});
    setUnregisteredPrompt(false);
  };

  const cardContent = (
    <div className={`${CLEAN_MODAL_CARD} max-w-lg`}>
      {/* Top Row: Brand Logo + Switcher + Close */}
      <div className="flex items-center justify-between gap-2 mb-4">
        <BekiseLogo size={26} showText={true} />
        <div className="flex items-center gap-2">
          <span className="hidden sm:inline text-[11px] text-slate-400">
            {mode === "signin" ? "New to Bekise?" : "Already a Member?"}{" "}
            <button
              type="button"
              onClick={() => handleSwitchMode(mode === "signin" ? "signup" : "signin")}
              className="font-bold text-[#F97316] hover:underline cursor-pointer"
            >
              {mode === "signin" ? "Sign Up" : "Sign In"}
            </button>
          </span>
          {!embedded && (
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F5F9] text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 transition cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {isSuccess ? (
        <div className="text-center py-6 space-y-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#F97316]/12 text-[#F97316] animate-in zoom-in-75">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-900">Welcome to Bekise!</h3>
            <p className="mt-1.5 text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
              Account created. Check your email for verification, then explore campus listings.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              handleClose();
              if (callbackUrl) router.push(callbackUrl as any);
            }}
            className={`${CLEAN_PRIMARY_BTN} w-full`}
          >
            Continue to Marketplace
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Centered Title */}
          <div className="text-center space-y-2">
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              {mode === "signin" ? "Sign in" : "Sign up"}
            </h2>
            {mode === "signup" && (
              <FormStepper
                currentStep={signupStep}
                onStepClick={(s) => setSignupStep(s as 1 | 2)}
                steps={[
                  { number: 1, label: "Basic Details" },
                  { number: 2, label: "Campus & Security" },
                ]}
              />
            )}
          </div>

          {adminRequired && (
            <div className="rounded-2xl bg-orange-50/70 border border-[#F97316]/25 p-3 flex items-start gap-2.5 text-xs">
              <ShieldAlert className="h-4 w-4 shrink-0 text-[#F97316] mt-0.5" />
              <div>
                <p className="font-bold text-slate-900">Staff Access Required</p>
                <p className="text-slate-500 mt-0.5">Sign in with administrator credentials.</p>
              </div>
            </div>
          )}

          {/* Google Pill */}
          {(mode === "signin" || signupStep === 1) && (
            <>
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isLoading}
                className="w-full h-11 flex items-center justify-center gap-3 rounded-full bg-[#F3F5F9] hover:bg-slate-200/70 px-4 text-xs font-semibold text-slate-700 transition cursor-pointer disabled:opacity-50"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24">
                  <path
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    fill="#34A853"
                  />
                  <path
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    fill="#EA4335"
                  />
                </svg>
                Continue with Google
              </button>

              <div className="relative my-1 text-center">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-100" />
                </div>
                <span className="relative bg-white px-3 text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                  or with {authMethod === "email" ? "email" : "phone"}
                </span>
              </div>
            </>
          )}

          {/* Error */}
          {error && (
            <div className="rounded-2xl bg-rose-50/80 border border-rose-200/80 p-3.5 text-xs text-rose-700 space-y-2">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
                <span>{error}</span>
              </div>
              {unregisteredPrompt && (
                <button
                  type="button"
                  onClick={() => handleSwitchMode("signup")}
                  className={`${CLEAN_PRIMARY_BTN} w-full py-2 text-[11px]`}
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Create Account
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {(mode === "signin" || signupStep === 1) && (
              <>
                {mode === "signup" && (
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
                      Full Name
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: "" }));
                        }}
                        placeholder="Enter Full Name"
                        className={`${CLEAN_PILL_INPUT} pr-10`}
                      />
                      <User className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                    </div>
                    {fieldErrors.name && (
                      <p className="text-[11px] text-[#F97316] mt-1 pl-2">{fieldErrors.name}</p>
                    )}
                  </div>
                )}

                <div>
                  <div className="flex justify-between items-center text-[11px] mb-1.5">
                    <span className="font-semibold text-slate-700">
                      {authMethod === "email" ? "Email Address" : "Phone Number"}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMethod(authMethod === "email" ? "phone" : "email");
                        setFieldErrors({});
                        setError(null);
                      }}
                      className="text-[#F97316] font-semibold hover:underline cursor-pointer"
                    >
                      Use {authMethod === "email" ? "Phone (+251)" : "Email"}
                    </button>
                  </div>

                  {authMethod === "email" ? (
                    <div className="relative">
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: "" }));
                        }}
                        placeholder="name@aau.edu.et"
                        className={`${CLEAN_PILL_INPUT} pr-10`}
                      />
                      <Mail className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                    </div>
                  ) : (
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                        +251
                      </span>
                      <input
                        type="tel"
                        required
                        value={phoneNumber}
                        onChange={(e) => {
                          setPhoneNumber(e.target.value);
                          if (fieldErrors.phoneNumber) {
                            setFieldErrors((p) => ({ ...p, phoneNumber: "" }));
                          }
                        }}
                        placeholder="911 234 567"
                        className={`${CLEAN_PILL_INPUT} pl-14 font-mono`}
                      />
                    </div>
                  )}
                  {fieldErrors.email && (
                    <p className="text-[11px] text-[#F97316] mt-1 pl-2">{fieldErrors.email}</p>
                  )}
                  {fieldErrors.phoneNumber && (
                    <p className="text-[11px] text-[#F97316] mt-1 pl-2">
                      {fieldErrors.phoneNumber}
                    </p>
                  )}
                </div>
              </>
            )}

            {(mode === "signin" || signupStep === 2) && (
              <>
                {mode === "signup" && (
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
                      University / Campus
                    </label>
                    <div className="relative">
                      <select
                        value={university}
                        onChange={(e) => setUniversity(e.target.value)}
                        className={`${CLEAN_PILL_INPUT} appearance-none pr-10 cursor-pointer`}
                      >
                        {UNIVERSITIES.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: "" }));
                      }}
                      placeholder="At least 8 characters"
                      className={`${CLEAN_PILL_INPUT} pr-10`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {fieldErrors.password && (
                    <p className="text-[11px] text-[#F97316] mt-1 pl-2">{fieldErrors.password}</p>
                  )}
                </div>
              </>
            )}

            <div className="flex items-center justify-center gap-3 pt-2">
              {mode === "signup" && signupStep === 2 && (
                <button
                  type="button"
                  onClick={() => setSignupStep(1)}
                  className="rounded-full px-5 py-3 text-xs font-semibold text-slate-600 hover:bg-[#F3F5F9] transition cursor-pointer"
                >
                  Back
                </button>
              )}
              <button
                type="submit"
                disabled={isLoading}
                className={`${CLEAN_PRIMARY_BTN} ${mode === "signin" ? "w-full" : "min-w-[170px]"}`}
              >
                {isLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    {mode === "signin" ? "Signing In..." : "Creating Account..."}
                  </span>
                ) : mode === "signin" ? (
                  adminRequired ? (
                    "Sign In to Admin Portal"
                  ) : (
                    "Sign In"
                  )
                ) : signupStep === 1 ? (
                  "Save & Continue"
                ) : (
                  "Create Account"
                )}
              </button>
            </div>
          </form>

          <div className="sm:hidden pt-1 text-center text-xs text-slate-500">
            {mode === "signin" ? (
              <>
                No account?{" "}
                <button
                  type="button"
                  onClick={() => handleSwitchMode("signup")}
                  className="font-bold text-[#F97316] hover:underline cursor-pointer"
                >
                  Sign up free
                </button>
              </>
            ) : (
              <>
                Already a Member?{" "}
                <button
                  type="button"
                  onClick={() => handleSwitchMode("signin")}
                  className="font-bold text-[#F97316] hover:underline cursor-pointer"
                >
                  Sign In
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );

  if (embedded) {
    return cardContent;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A2458]/40 p-4 backdrop-blur-sm animate-in fade-in duration-200">
      {cardContent}
    </div>
  );
}
