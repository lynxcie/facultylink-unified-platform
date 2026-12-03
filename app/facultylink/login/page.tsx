"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import FacultyLinkHeader from "@/components/facultylink/FacultyLinkHeader";
import FacultyLinkFooter from "@/components/facultylink/FacultyLinkFooter";
import { getFacultyById } from "@/lib/facultyData";
import { saveDemoUser, DemoUser } from "@/lib/authDemo";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const facultyId = searchParams.get("facultyId");
  const slotId = searchParams.get("slotId");
  const redirectParam = searchParams.get("redirect");
  const roleParam = searchParams.get("role");
  const emailParam = searchParams.get("email");

  const [role, setRole] = useState<"student" | "faculty" | "admin">(
    roleParam === "faculty" || roleParam === "admin" ? roleParam : "student"
  );
  const [emailOrId, setEmailOrId] = useState(emailParam || "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loginSuccessUser, setLoginSuccessUser] = useState<DemoUser | null>(null);

  // Inline "Verify Now" state for unverified accounts
  const [unverifiedUser, setUnverifiedUser] = useState<DemoUser | null>(null);
  const [verifyStepOpen, setVerifyStepOpen] = useState(false);
  const [sendingVerifyCode, setSendingVerifyCode] = useState(false);
  const [expectedVerifyCode, setExpectedVerifyCode] = useState("");
  const [enteredVerifyCode, setEnteredVerifyCode] = useState("");
  const [verifyCodeError, setVerifyCodeError] = useState("");
  const [verifyStatusMsg, setVerifyStatusMsg] = useState("");

  // Forgot Password / Email Code Reset state
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState<"request" | "verify">("request");
  const [forgotIdentifier, setForgotIdentifier] = useState("");
  const [forgotResolvedEmail, setForgotResolvedEmail] = useState("");
  const [forgotCode, setForgotCode] = useState("");
  const [forgotNewPassword, setForgotNewPassword] = useState("");
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState("");
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotBusy, setForgotBusy] = useState(false);
  const [forgotError, setForgotError] = useState("");
  const [forgotInfo, setForgotInfo] = useState("");
  const [passwordResetSuccessMsg, setPasswordResetSuccessMsg] = useState("");
  const [badPasswordFlag, setBadPasswordFlag] = useState(false);

  // Reset stale login state whenever this route becomes active (Next.js 16 Cache Components / Activity)
  useEffect(() => {
    const t0 = setTimeout(() => {
      setLoginSuccessUser(null);
      setIsSubmitting(false);
      setPassword("");
      setErrors({});
      setUnverifiedUser(null);
      setVerifyStepOpen(false);
      setEnteredVerifyCode("");
      setVerifyCodeError("");
      setVerifyStatusMsg("");
      setForgotOpen(false);
      setForgotStep("request");
      setForgotError("");
      setForgotInfo("");
      setPasswordResetSuccessMsg("");
      setBadPasswordFlag(false);
      if (roleParam === "student" || roleParam === "faculty" || roleParam === "admin") {
        setRole(roleParam);
      }
      if (emailParam) {
        setEmailOrId(emailParam);
      }
    }, 0);
    return () => {
      clearTimeout(t0);
      setLoginSuccessUser(null);
      setIsSubmitting(false);
      setPassword("");
      setUnverifiedUser(null);
      setVerifyStepOpen(false);
      setForgotOpen(false);
    };
  }, [roleParam, emailParam]);

  const handleOpenForgotPassword = () => {
    setForgotOpen(true);
    setForgotStep("request");
    setForgotIdentifier(emailOrId.trim());
    setForgotResolvedEmail("");
    setForgotCode("");
    setForgotNewPassword("");
    setForgotConfirmPassword("");
    setForgotError("");
    setForgotInfo("");
    setPasswordResetSuccessMsg("");
  };

  const handleSendResetCode = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const target = forgotIdentifier.trim();
    if (!target) {
      setForgotError("Please enter your university email or ID number.");
      return;
    }
    setForgotBusy(true);
    setForgotError("");
    setForgotInfo("");
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emailOrId: target }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setForgotError(data.message || "Could not send password reset code.");
        return;
      }
      setForgotResolvedEmail(data.email || target);
      setForgotInfo(data.message || "A 6-digit security code has been sent to your email.");
      setForgotStep("verify");
      setForgotCode("");
    } catch {
      setForgotError("Could not reach the server. Please try again.");
    } finally {
      setForgotBusy(false);
    }
  };

  const handleConfirmResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (forgotCode.trim().length !== 6) {
      setForgotError("Please enter the 6-digit security code sent to your email.");
      return;
    }
    if (forgotNewPassword.length < 6) {
      setForgotError("New password must be at least 6 characters long.");
      return;
    }
    if (forgotNewPassword !== forgotConfirmPassword) {
      setForgotError("Passwords do not match. Please re-enter your new password.");
      return;
    }
    setForgotBusy(true);
    setForgotError("");
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: forgotResolvedEmail,
          code: forgotCode.trim(),
          newPassword: forgotNewPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setForgotError(data.message || "Could not reset password. Please check your code.");
        return;
      }
      setEmailOrId(forgotResolvedEmail);
      setPassword("");
      setErrors({});
      setBadPasswordFlag(false);
      setForgotOpen(false);
      setForgotStep("request");
      setPasswordResetSuccessMsg(
        data.message || "Password updated! You can now sign in with your new password."
      );
    } catch {
      setForgotError("Could not reach the server. Please try again.");
    } finally {
      setForgotBusy(false);
    }
  };

  const handleStartVerifyNow = async () => {
    if (!unverifiedUser || sendingVerifyCode) return;
    setSendingVerifyCode(true);
    setVerifyCodeError("");
    setVerifyStatusMsg("");
    try {
      const res = await fetch("/api/auth/send-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: unverifiedUser.name,
          email: unverifiedUser.email,
          studentId: unverifiedUser.idNumber,
          department: unverifiedUser.department,
          role: unverifiedUser.role,
        }),
      });
      const data = await res.json();
      setExpectedVerifyCode(data.verificationCode || "");
      setVerifyStatusMsg(
        data.service === "smtp" || data.service === "brevo" || data.service === "resend"
          ? `A fresh 6-digit verification code was sent to ${unverifiedUser.email}. Check your inbox (or spam folder).`
          : data.message || `Verification code generated for ${unverifiedUser.email}.`
      );
      setVerifyStepOpen(true);
      setEnteredVerifyCode("");
    } catch {
      setVerifyCodeError("Could not send verification code. Please try again.");
    } finally {
      setSendingVerifyCode(false);
    }
  };

  const handleConfirmVerifyNow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unverifiedUser) return;
    if (!enteredVerifyCode.trim()) {
      setVerifyCodeError("Please enter the 6-digit verification code sent to your email.");
      return;
    }
    if (expectedVerifyCode && enteredVerifyCode.trim() !== expectedVerifyCode) {
      setVerifyCodeError(`Invalid code. Please check the 6-digit code sent to ${unverifiedUser.email}.`);
      return;
    }

    setSendingVerifyCode(true);
    setVerifyCodeError("");
    try {
      const res = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: unverifiedUser.email }),
      });
      if (!res.ok) {
        setVerifyCodeError("Could not verify account in the database. Please try again.");
        setSendingVerifyCode(false);
        return;
      }
    } catch {
      setVerifyCodeError("Could not reach the server. Please try again.");
      setSendingVerifyCode(false);
      return;
    }

    saveDemoUser(unverifiedUser);
    setSendingVerifyCode(false);
    setVerifyStepOpen(false);
    setUnverifiedUser(null);
    setLoginSuccessUser(unverifiedUser);

    setTimeout(() => {
      if (unverifiedUser.role === "student") {
        router.push("/facultylink/student");
      } else if (unverifiedUser.role === "faculty") {
        router.push("/facultylink/faculty-portal");
      } else {
        router.push("/facultylink/admin");
      }
    }, 900);
  };

  // Retrieve faculty and slot details if arriving from a consultation request
  const referencedFaculty = facultyId ? getFacultyById(facultyId) : undefined;
  const referencedSlot = referencedFaculty?.consultationSlots.find((s) => s.id === slotId);

  const validateForm = () => {
    const errs: { email?: string; password?: string } = {};
    if (!emailOrId.trim()) {
      errs.email = "Please enter your university email or ID number.";
    }
    if (!password) {
      errs.password = "Please enter your password.";
    } else if (password.length < 6) {
      errs.password = "Password must be at least 6 characters long.";
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);

    // 0. Check the MySQL database first (source of truth when configured)
    let dbUser: DemoUser | null = null;
    try {
      const r = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emailOrId: emailOrId.trim(), password, role }),
      });
      const d = await r.json();
      if (r.ok && d.success) {
        dbUser = d.user as DemoUser;
      } else if (d.code === "BAD_PASSWORD") {
        setIsSubmitting(false);
        setBadPasswordFlag(true);
        setErrors({ password: "Incorrect password. Please verify your credentials." });
        return;
      } else if (d.code === "NOT_VERIFIED") {
        setIsSubmitting(false);
        if (d.user) {
          setUnverifiedUser(d.user as DemoUser);
        }
        setErrors({
          email: "This account's email is not verified yet. Click \"Verify Now\" below to receive a new 6-digit code.",
        });
        return;
      } else if (d.code === "DEACTIVATED") {
        setIsSubmitting(false);
        setErrors({
          email: "This account has been deactivated by an administrator.",
        });
        return;
      } else if (d.code === "ROLE_MISMATCH") {
        setIsSubmitting(false);
        const label = d.actualRole === "faculty" ? "Faculty Member" : d.actualRole === "admin" ? "Administrator" : "University Student";
        setErrors({
          email: `This is a ${d.actualRole} account. Please select the "${label}" sign-in option instead.`,
        });
        return;
      } else if (d.code === "NOT_FOUND") {
        setIsSubmitting(false);
        setErrors({ email: "No account found with that email or ID. Please register first." });
        return;
      } else {
        setIsSubmitting(false);
        setErrors({ email: `Database error: ${d.message || "could not sign in."} Make sure MySQL is running.` });
        return;
      }
    } catch {
      setIsSubmitting(false);
      setErrors({ email: "Could not reach the server. Please try again." });
      return;
    }

    if (!dbUser) {
      setIsSubmitting(false);
      setErrors({ email: "Sign-in failed. Please try again." });
      return;
    }

    const signedInUser = dbUser;
    saveDemoUser(signedInUser);
    setIsSubmitting(false);
    setLoginSuccessUser(signedInUser);

    // Role-based redirection (only honor redirectParam if it matches the signed-in user's role)
    setTimeout(() => {
      const userRole = signedInUser.role;
      const redirectMatchesRole =
        redirectParam &&
        ((userRole === "student" &&
          (redirectParam.startsWith("/facultylink/student") ||
            redirectParam.startsWith("/facultylink/faculty/"))) ||
          (userRole === "faculty" && redirectParam.startsWith("/facultylink/faculty-portal")) ||
          (userRole === "admin" && redirectParam.startsWith("/facultylink/admin")));

      if (referencedFaculty) {
        router.push(`/facultylink/faculty/${referencedFaculty.id}`);
      } else if (redirectMatchesRole) {
        router.push(redirectParam);
      } else if (userRole === "student") {
        router.push("/facultylink/student");
      } else if (userRole === "faculty") {
        router.push("/facultylink/faculty-portal");
      } else {
        router.push("/facultylink/admin");
      }
    }, 600);
  };

  return (
    <div className="max-w-md w-full mx-auto">
      {/* Protected Route Redirect Notice */}
      {redirectParam && !referencedFaculty && (
        <div className="mb-5 p-4 rounded-2xl bg-amber-50 border border-amber-300 text-xs text-amber-900 shadow-xs flex items-start gap-3 animate-in fade-in">
          <span className="w-5 h-5 rounded-full bg-amber-600 text-white flex items-center justify-center font-bold text-xs flex-shrink-0 mt-0.5">
            !
          </span>
          <div>
            <span className="font-bold block mb-0.5">Authentication Required</span>
            <p className="text-amber-800">
              Please sign in with your institutional credentials to access this workspace.
            </p>
          </div>
        </div>
      )}

      {/* Pending Consultation Request Notice */}
      {referencedFaculty && (
        <div className="mb-6 p-4 rounded-2xl bg-emerald-50 border border-emerald-300 shadow-sm animate-in fade-in">
          <div className="flex items-start gap-3">
            <span className="w-6 h-6 rounded-full bg-[#556830] text-white flex items-center justify-center font-bold text-xs flex-shrink-0 mt-0.5">
              ✓
            </span>
            <div className="text-xs">
              <span className="font-bold text-[#556830] uppercase tracking-wider block mb-1">
                Preserved Consultation Schedule
              </span>
              <p className="text-slate-700">
                You are signing in to confirm academic support with{" "}
                <strong className="text-slate-900">{referencedFaculty.name}</strong>
                {referencedSlot && (
                  <span>
                    {" "}for <strong>{referencedSlot.day}, {referencedSlot.date}</strong> at{" "}
                    <strong>{referencedSlot.time}</strong> ({referencedSlot.type}).
                  </span>
                )}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Main Login Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
        {/* Top Gold Accent */}
        <div className="flex items-center gap-2 mb-6">
          <div className="w-8 h-8 rounded-lg bg-[#556830] text-white flex items-center justify-center font-black text-sm border border-[#B9CA96]">
            FL
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-[#556830] tracking-tight">
              Sign In to FacultyLink
            </h1>
            <span className="text-xs text-slate-500 font-medium">
              Academic Support &amp; Faculty Mentorship
            </span>
          </div>
        </div>

        {loginSuccessUser ? (
          <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-center animate-in fade-in">
            <div className="w-12 h-12 rounded-full bg-[#556830] text-white flex items-center justify-center mx-auto mb-3 text-xl font-bold">
              ✓
            </div>
            <h2 className="text-lg font-bold text-[#556830] mb-1">
              Welcome, {loginSuccessUser.name}!
            </h2>
            <p className="text-xs text-slate-600 mb-4 capitalize">
              Signed in as {loginSuccessUser.role}. Redirecting to your workspace...
            </p>
          </div>
        ) : forgotOpen ? (
          <div className="space-y-4 animate-in fade-in">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-[#556830]">Reset Your Password</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {forgotStep === "request"
                    ? "Enter your account email or ID to receive a 6-digit security code."
                    : "Enter the 6-digit code sent to your email and choose a new password."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setForgotOpen(false);
                  setForgotError("");
                }}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                ← Back
              </button>
            </div>

            {forgotStep === "request" ? (
              <form onSubmit={handleSendResetCode} className="space-y-4">
                <div>
                  <label
                    htmlFor="forgot-identifier"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
                  >
                    University Email or ID Number
                  </label>
                  <input
                    id="forgot-identifier"
                    type="text"
                    value={forgotIdentifier}
                    onChange={(e) => {
                      setForgotIdentifier(e.target.value);
                      if (forgotError) setForgotError("");
                    }}
                    placeholder="your.email@university.edu or ID number"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#556830]"
                    required
                  />
                </div>

                {forgotError && (
                  <p className="text-xs text-red-600 font-medium">{forgotError}</p>
                )}

                <button
                  type="submit"
                  disabled={forgotBusy}
                  className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold text-sm text-white bg-[#556830] hover:bg-[#667B3A] shadow-md transition-all disabled:opacity-60 cursor-pointer"
                >
                  {forgotBusy ? "Sending Security Code..." : "Send 6-Digit Reset Code"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleConfirmResetPassword} className="space-y-4">
                {forgotInfo && (
                  <div className="p-3 rounded-xl bg-[#F4F7EC] border border-[#D4DFBC] text-xs text-[#475827] leading-relaxed">
                    {forgotInfo}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="forgot-code"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
                  >
                    6-Digit Security Code
                  </label>
                  <input
                    id="forgot-code"
                    type="text"
                    maxLength={6}
                    value={forgotCode}
                    onChange={(e) => {
                      setForgotCode(e.target.value.replace(/[^0-9]/g, ""));
                      if (forgotError) setForgotError("");
                    }}
                    placeholder="• • • • • •"
                    className="w-full text-center tracking-[0.45em] font-mono text-lg font-extrabold px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-[#556830] focus:outline-none focus:ring-2 focus:ring-[#556830]"
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="forgot-new-pass"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
                  >
                    New Password
                  </label>
                  <div className="relative">
                    <input
                      id="forgot-new-pass"
                      type={showForgotPassword ? "text" : "password"}
                      value={forgotNewPassword}
                      onChange={(e) => {
                        setForgotNewPassword(e.target.value);
                        if (forgotError) setForgotError("");
                      }}
                      placeholder="At least 6 characters"
                      className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#556830]"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowForgotPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      {showForgotPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="forgot-confirm-pass"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
                  >
                    Confirm New Password
                  </label>
                  <input
                    id="forgot-confirm-pass"
                    type={showForgotPassword ? "text" : "password"}
                    value={forgotConfirmPassword}
                    onChange={(e) => {
                      setForgotConfirmPassword(e.target.value);
                      if (forgotError) setForgotError("");
                    }}
                    placeholder="Re-enter your new password"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#556830]"
                    required
                  />
                </div>

                {forgotError && (
                  <p className="text-xs text-red-600 font-medium">{forgotError}</p>
                )}

                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    disabled={forgotBusy}
                    onClick={() => void handleSendResetCode()}
                    className="text-xs font-semibold text-[#556830] hover:underline cursor-pointer disabled:opacity-50"
                  >
                    Resend Code
                  </button>
                  <button
                    type="submit"
                    disabled={forgotBusy}
                    className="px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm text-white bg-[#556830] hover:bg-[#667B3A] shadow-sm transition-all disabled:opacity-60 cursor-pointer"
                  >
                    {forgotBusy ? "Updating..." : "Update Password →"}
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {passwordResetSuccessMsg && (
              <div className="p-3.5 rounded-xl bg-[#F4F7EC] border border-[#D4DFBC] text-xs text-[#475827] font-medium flex items-start gap-2">
                <span className="font-bold text-[#556830]">✓</span>
                <span>{passwordResetSuccessMsg}</span>
              </div>
            )}
            {/* Role Selection Tabs */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Portal Role
              </label>
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setRole("student")}
                  className={`py-2 text-xs font-bold rounded-lg transition-all ${
                    role === "student"
                      ? "bg-white text-[#556830] shadow-sm border border-slate-200"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Student
                </button>
                <button
                  type="button"
                  onClick={() => setRole("faculty")}
                  className={`py-2 text-xs font-bold rounded-lg transition-all ${
                    role === "faculty"
                      ? "bg-white text-[#556830] shadow-sm border border-slate-200"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Faculty
                </button>
                <button
                  type="button"
                  onClick={() => setRole("admin")}
                  className={`py-2 text-xs font-bold rounded-lg transition-all ${
                    role === "admin"
                      ? "bg-white text-[#556830] shadow-sm border border-slate-200"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Admin
                </button>
              </div>
            </div>

            {/* University Email / ID Number */}
            <div>
              <label htmlFor="login-email" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                University Email or ID Number
              </label>
              <input
                id="login-email"
                type="text"
                value={emailOrId}
                onChange={(e) => {
                  setEmailOrId(e.target.value);
                  if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                }}
                placeholder={
                  role === "student"
                    ? "student@university.edu or 2023-XXXXX"
                    : role === "faculty"
                    ? "faculty@university.edu"
                    : "admin@university.edu"
                }
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#556830] transition-all ${
                  errors.email ? "border-red-500 bg-red-50/30" : "border-slate-300"
                }`}
              />
              {errors.email && (
                <p className="text-xs text-red-600 font-medium mt-1">{errors.email}</p>
              )}

              {/* Inline Verify Now Action for Unverified Accounts */}
              {unverifiedUser && !verifyStepOpen && (
                <div className="mt-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3">
                  <div className="text-[11px] text-amber-900 min-w-0">
                    <span className="font-bold block">Verify your email</span>
                    <span className="truncate block">{unverifiedUser.email}</span>
                  </div>
                  <button
                    type="button"
                    disabled={sendingVerifyCode}
                    onClick={handleStartVerifyNow}
                    className="px-3.5 py-2 rounded-lg bg-[#556830] hover:bg-[#667B3A] text-white text-xs font-bold whitespace-nowrap transition disabled:opacity-60 cursor-pointer"
                  >
                    {sendingVerifyCode ? "Sending..." : "Verify Now →"}
                  </button>
                </div>
              )}

              {/* Inline 6-Digit Verification Box */}
              {unverifiedUser && verifyStepOpen && (
                <div className="mt-3 p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-3">
                  <div className="text-xs text-emerald-950">
                    <strong className="block">Enter 6-Digit Verification Code</strong>
                    <p className="text-[11px] text-emerald-800 mt-0.5">{verifyStatusMsg}</p>
                  </div>
                  <input
                    type="text"
                    maxLength={6}
                    value={enteredVerifyCode}
                    onChange={(e) => {
                      setEnteredVerifyCode(e.target.value.replace(/[^0-9]/g, ""));
                      setVerifyCodeError("");
                    }}
                    placeholder="• • • • • •"
                    className="w-full text-center tracking-[0.45em] font-mono text-lg font-extrabold px-3 py-2 rounded-xl border border-emerald-300 bg-white text-[#556830] focus:outline-none focus:ring-2 focus:ring-[#556830]"
                  />
                  {verifyCodeError && (
                    <p className="text-[11px] text-red-600 font-medium">{verifyCodeError}</p>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={sendingVerifyCode}
                      onClick={handleStartVerifyNow}
                      className="text-[11px] font-semibold text-[#556830] hover:underline cursor-pointer"
                    >
                      Resend Code
                    </button>
                    <button
                      type="button"
                      disabled={sendingVerifyCode}
                      onClick={handleConfirmVerifyNow}
                      className="px-4 py-2 rounded-xl bg-[#556830] hover:bg-[#667B3A] text-white text-xs font-bold transition disabled:opacity-60 cursor-pointer"
                    >
                      {sendingVerifyCode ? "Verifying..." : "Verify & Sign In →"}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="login-pass" className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Password
                </label>
                <button
                  type="button"
                  onClick={handleOpenForgotPassword}
                  className="text-xs font-semibold text-[#556830] hover:text-[#667B3A] hover:underline transition cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  id="login-pass"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
                    if (badPasswordFlag) setBadPasswordFlag(false);
                  }}
                  placeholder="••••••••"
                  className={`w-full px-3.5 py-2.5 pr-10 rounded-xl border text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#556830] transition-all ${
                    errors.password ? "border-red-500 bg-red-50/30" : "border-slate-300"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  title={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
              {errors.password && (
                <div className="mt-1.5 space-y-1">
                  <p className="text-xs text-red-600 font-medium">{errors.password}</p>
                  {badPasswordFlag && (
                    <button
                      type="button"
                      onClick={handleOpenForgotPassword}
                      className="text-xs font-bold text-[#556830] hover:text-[#667B3A] underline cursor-pointer"
                    >
                      Forgot your password? Send a 6-digit reset code to your email →
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold text-sm text-white bg-[#556830] hover:bg-[#667B3A] active:bg-[#445424] shadow-md hover:shadow-lg transition-all focus:outline-none focus:ring-2 focus:ring-[#8DA654] disabled:opacity-60"
            >
              {isSubmitting ? "Authenticating..." : "Sign In to Continue"}
            </button>

            {/* Registration Link */}
            <div className="pt-2 text-center text-xs text-slate-600">
              Don&apos;t have an account yet?{" "}
              <Link
                href="/facultylink/register"
                className="font-bold text-[#556830] hover:underline"
              >
                Create Account
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default function FacultyLinkLoginPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#1F2937]">
      <FacultyLinkHeader />

      <main className="flex-1 flex flex-col items-center justify-center px-4 sm:px-8 py-12 sm:py-16">
        <Suspense
          fallback={
            <div className="text-center py-12 text-sm text-slate-500">
              Loading authentication form...
            </div>
          }
        >
          <LoginForm />
        </Suspense>
      </main>

      <FacultyLinkFooter />
    </div>
  );
}
