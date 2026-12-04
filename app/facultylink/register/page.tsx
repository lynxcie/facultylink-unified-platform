"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import FacultyLinkHeader from "@/components/facultylink/FacultyLinkHeader";
import FacultyLinkFooter from "@/components/facultylink/FacultyLinkFooter";
import {
  saveDemoUser,
  clearDemoUser,
  DemoUser,
} from "@/lib/authDemo";

export default function FacultyLinkRegisterPage() {
  const [role, setRole] = useState<"student" | "faculty">("student");
  const [fullName, setFullName] = useState("");
  const [idNumber, setIdNumber] = useState("");
  const [email, setEmail] = useState("");
  const [department, setDepartment] = useState("College of Computer Studies");
  const [facultySubjects, setFacultySubjects] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [registrationSuccess, setRegistrationSuccess] = useState(false);
  const [enteredCode, setEnteredCode] = useState("");
  const [codeVerified, setCodeVerified] = useState(false);
  const [verificationError, setVerificationError] = useState("");
  const [showDemoHelper, setShowDemoHelper] = useState(false);
  const [usingDatabase, setUsingDatabase] = useState(false);
  const [registeredUser, setRegisteredUser] = useState<DemoUser | null>(null);
  const [emailResult, setEmailResult] = useState<{
    success?: boolean;
    service: string;
    message: string;
    verificationCode?: string;
  } | null>(null);

  // Reset form state when navigating away and returning (Next.js 16 Activity cache)
  useEffect(() => {
    return () => {
      setRegistrationSuccess(false);
      setCodeVerified(false);
      setEnteredCode("");
      setVerificationError("");
      setShowDemoHelper(false);
      setPassword("");
      setConfirmPassword("");
      setRegisteredUser(null);
    };
  }, []);

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (enteredCode.trim().length !== 6) {
      setVerificationError("Please enter the 6-digit verification code sent to your email.");
      return;
    }
    try {
      const res = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), code: enteredCode.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setVerificationError(data.message || "Invalid code. Please check the 6-digit code sent to your email.");
        return;
      }
    } catch {
      setVerificationError("Could not reach the server. Please try again.");
      return;
    }
    setCodeVerified(true);
    setVerificationError("");
    if (registeredUser) {
      saveDemoUser(registeredUser);
    }
  };

  const handleResendCode = async () => {
    setVerificationError("");
    try {
      const res = await fetch("/api/auth/send-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      setEmailResult(data);
      if (!res.ok || !data.success) {
        setVerificationError(data.message || "Could not resend the verification code.");
      }
    } catch {
      setVerificationError("Could not reach the server. Please try again.");
    }
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!fullName.trim()) errs.fullName = "Full name is required.";
    if (!idNumber.trim()) errs.idNumber = "Institutional ID number is required.";
    if (!email.trim()) {
      errs.email = "University email is required.";
    } else if (!email.includes("@")) {
      errs.email = "Please enter a valid email address.";
    }
    if (!password) {
      errs.password = "Password is required.";
    } else if (password.length < 6) {
      errs.password = "Password must be at least 6 characters.";
    }
    if (password !== confirmPassword) {
      errs.confirmPassword = "Passwords do not match.";
    }
    if (role === "faculty" && !facultySubjects.trim()) {
      errs.facultySubjects = "Please enter at least one subject or topic you teach.";
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);

    // 1. Register directly in the MySQL database
    let dbUser: DemoUser | null = null;
    try {
      const regRes = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: fullName.trim(),
          email: email.trim(),
          idNumber: idNumber.trim(),
          department,
          role,
          password,
          subjects: role === "faculty" ? facultySubjects.trim() : undefined,
          expertise: role === "faculty" ? facultySubjects.trim() : undefined,
        }),
      });
      const regData = await regRes.json();

      if (regRes.status === 409 || regRes.status === 400) {
        setErrors(regData.errors || { email: regData.message || "Registration failed." });
        setIsSubmitting(false);
        return;
      } else if (!regRes.ok || !regData.success) {
        setErrors({
          email: `Database error: ${regData.message || "could not save your account."} Make sure MySQL is running.`,
        });
        setIsSubmitting(false);
        return;
      } else {
        dbUser = regData.user as DemoUser;
        setUsingDatabase(true);
      }
    } catch {
      setErrors({ email: "Could not reach the server. Please try again." });
      setIsSubmitting(false);
      return;
    }

    // 2. Hold user until email verification succeeds
    setRegisteredUser(dbUser);

    // 3. Trigger backend email dispatch API
    try {
      const res = await fetch("/api/auth/send-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: fullName.trim(),
          email: email.trim(),
          studentId: idNumber.trim(),
          department,
          role,
        }),
      });
      const data = await res.json();
      setEmailResult(data);
    } catch {
      setEmailResult({
        service: "error",
        message: "Account saved in database, but the verification email could not be sent right now.",
      });
    }

    setIsSubmitting(false);
    setRegistrationSuccess(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#1F2937]">
      <FacultyLinkHeader />

      <main className="flex-1 flex flex-col items-center justify-center px-4 sm:px-8 py-12 sm:py-16">
        <div className="max-w-xl w-full mx-auto">
          {/* Main Card */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-10">
            {/* Header Identity */}
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-[#556830] text-white flex items-center justify-center font-black text-base border-2 border-[#B9CA96]">
                FL
              </div>
              <div>
                <h1 className="text-2xl font-extrabold text-[#556830] tracking-tight">
                  Create FacultyLink Account
                </h1>
                <span className="text-xs text-slate-500 font-medium">
                  Academic Support &amp; Faculty Mentorship Portal
                </span>
              </div>
            </div>

            {registrationSuccess ? (
              <div className="p-6 sm:p-8 rounded-2xl bg-emerald-50/60 border border-emerald-200 text-center animate-in fade-in space-y-5">
                {!codeVerified ? (
                  <>
                    <div className="w-14 h-14 rounded-full bg-[#556830] text-white flex items-center justify-center mx-auto text-2xl font-bold shadow-sm">
                      ✉
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-[#556830]">
                        Check Your Email for Verification Code
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto mt-1 leading-relaxed">
                        Enter the 6-digit confirmation code for <strong>{email}</strong> to activate your account.
                        If email delivery is configured, check your inbox (and spam folder).
                      </p>
                    </div>

                    {/* Institutional Profile Summary */}
                    <div className="p-4 rounded-xl bg-white border border-emerald-300 text-left space-y-3 shadow-2xs">
                      <div className="flex items-center justify-between text-xs font-bold text-gray-800 border-b border-gray-100 pb-2">
                        <span className="flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                          Pending Email Verification
                        </span>
                        <span className="text-[11px] font-semibold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                          Verification Required
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                        <div>
                          <span className="text-gray-400 block text-[10px] uppercase font-bold tracking-wider">
                            Full Name
                          </span>
                          <strong className="text-gray-900">{fullName}</strong>
                        </div>
                        <div>
                          <span className="text-gray-400 block text-[10px] uppercase font-bold tracking-wider">
                            {role === "student" ? "Student ID" : "Employee ID"}
                          </span>
                          <strong className="text-gray-900">{idNumber}</strong>
                        </div>
                        <div>
                          <span className="text-gray-400 block text-[10px] uppercase font-bold tracking-wider">
                            Destination Email
                          </span>
                          <strong className="text-gray-900">{email}</strong>
                        </div>
                        <div>
                          <span className="text-gray-400 block text-[10px] uppercase font-bold tracking-wider">
                            College / Department
                          </span>
                          <strong className="text-gray-900">{department}</strong>
                        </div>
                      </div>

                      {/* Outbound delivery status */}
                      <div className="pt-2 border-t border-gray-100 text-xs text-gray-500">
                        {emailResult?.success &&
                        (emailResult.service === "resend" ||
                          emailResult.service === "brevo" ||
                          emailResult.service === "smtp") ? (
                          <div className="flex items-center gap-1.5 text-emerald-700 font-medium">
                            <span>✓</span>
                            <span>{emailResult.message}</span>
                          </div>
                        ) : emailResult?.success && emailResult.service === "local-simulation" ? (
                          <div className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-2">
                            {emailResult.message}
                          </div>
                        ) : (
                          <div className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-2">
                            <strong>No email was sent.</strong>{" "}
                            {emailResult?.message || "The email service could not be reached."}{" "}
                            You can use <strong>Resend Code</strong> below to try again.
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Verification Code Entry Form */}
                    <form onSubmit={handleVerifyCode} className="p-5 rounded-xl bg-white border border-emerald-300 space-y-4 text-left shadow-2xs">
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1.5 text-center">
                          Enter 6-Digit Email Verification Code
                        </label>
                        <input
                          type="text"
                          maxLength={6}
                          value={enteredCode}
                          onChange={(e) => {
                            setEnteredCode(e.target.value.replace(/[^0-9]/g, ""));
                            setVerificationError("");
                          }}
                          placeholder="• • • • • •"
                          className="w-full text-center tracking-[0.5em] font-mono text-2xl font-extrabold px-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#556830] text-[#556830] bg-slate-50/50"
                          required
                        />
                        {verificationError && (
                          <p className="text-xs text-red-600 text-center font-medium mt-1.5">
                            {verificationError}
                          </p>
                        )}
                      </div>

                      <button
                        type="submit"
                        className="w-full py-3 rounded-xl bg-[#556830] hover:bg-[#667B3A] text-white text-xs sm:text-sm font-bold shadow-md transition-all cursor-pointer"
                      >
                        Verify &amp; Activate Account →
                      </button>

                      <div className="text-center">
                        <button
                          type="button"
                          onClick={() => void handleResendCode()}
                          className="text-xs font-semibold text-[#556830] hover:underline cursor-pointer"
                        >
                          Resend Code
                        </button>
                      </div>
                      {/* Demo Presentation Fallback Helper (Hidden by default, expandable for offline defense) */}
                      {emailResult?.verificationCode && (
                        <div className="pt-2 border-t border-gray-100 text-center">
                          <button
                            type="button"
                            onClick={() => setShowDemoHelper(!showDemoHelper)}
                            className="text-[11px] text-slate-400 hover:text-emerald-700 transition underline"
                          >
                            {showDemoHelper
                              ? "Hide offline presentation helper ▲"
                              : "🧪 Testing offline without mail provider? Click for presentation code ▼"}
                          </button>
                          {showDemoHelper && (
                            <div className="mt-2 p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-800 space-y-1.5 animate-in fade-in">
                              <p>
                                <strong>Offline Simulated Code:</strong>{" "}
                                <span className="font-mono font-bold text-[#556830] tracking-widest text-sm">
                                  {emailResult.verificationCode}
                                </span>
                              </p>
                              <button
                                type="button"
                                onClick={() => {
                                  setEnteredCode(emailResult.verificationCode || "");
                                  setVerificationError("");
                                }}
                                className="text-[11px] font-bold text-emerald-800 underline hover:text-emerald-900 block mx-auto cursor-pointer"
                              >
                                Autofill Simulated Code
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </form>
                  </>
                ) : (
                  <>
                    <div className="w-14 h-14 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto text-2xl font-bold shadow-sm">
                      ✓
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-[#556830]">
                        Account Successfully Verified &amp; Activated!
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto mt-1 leading-relaxed">
                        Welcome to FacultyLink, <strong>{fullName}</strong>. Your institutional{" "}
                        <strong className="capitalize">{role}</strong> account has been verified and activated.
                      </p>
                    </div>

                    {/* Institutional Account Details Card */}
                    <div className="p-4 rounded-xl bg-white border border-emerald-300 text-left space-y-3 shadow-2xs">
                      <div className="flex items-center justify-between text-xs font-bold text-gray-800 border-b border-gray-100 pb-2">
                        <span className="flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-emerald-500" />
                          Institutional Profile Summary
                        </span>
                        <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                          Verified &amp; Active
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                        <div>
                          <span className="text-gray-400 block text-[10px] uppercase font-bold tracking-wider">
                            Full Name
                          </span>
                          <strong className="text-gray-900">{fullName}</strong>
                        </div>
                        <div>
                          <span className="text-gray-400 block text-[10px] uppercase font-bold tracking-wider">
                            {role === "student" ? "Student ID" : "Employee ID"}
                          </span>
                          <strong className="text-gray-900">{idNumber}</strong>
                        </div>
                        <div>
                          <span className="text-gray-400 block text-[10px] uppercase font-bold tracking-wider">
                            Institutional Email
                          </span>
                          <strong className="text-gray-900">{email}</strong>
                        </div>
                        <div>
                          <span className="text-gray-400 block text-[10px] uppercase font-bold tracking-wider">
                            College / Department
                          </span>
                          <strong className="text-gray-900">{department}</strong>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 text-[11px] text-gray-500 pt-2 border-t border-gray-100">
                        <span className="text-emerald-700 font-bold">🛡️</span>
                        <span><strong>Password Security:</strong> Cryptographically hashed using salted PBKDF2-SHA256 (raw password is never stored).</span>
                      </div>
                    </div>

                    {/* Navigation CTA Buttons */}
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                      <Link
                        href={role === "student" ? "/facultylink/student" : "/facultylink/faculty-portal"}
                        className="w-full sm:w-auto px-6 py-3 rounded-xl font-bold text-xs sm:text-sm text-white bg-[#556830] hover:bg-[#667B3A] shadow-md transition-all text-center"
                      >
                        Enter {role === "student" ? "Student Portal" : "Faculty Workspace"} Directly →
                      </Link>
                      <Link
                        href={`/facultylink/login?role=${role}&email=${encodeURIComponent(email.trim())}`}
                        onClick={() => clearDemoUser()}
                        className="w-full sm:w-auto px-6 py-3 rounded-xl font-bold text-xs sm:text-sm text-[#556830] bg-white border border-slate-300 hover:bg-slate-50 transition-colors text-center"
                      >
                        Go to Sign In
                      </Link>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <form onSubmit={handleRegister} autoComplete="off" className="space-y-4">
                {/* Account Type Selector */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Account Type
                  </label>
                  <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setRole("student")}
                      className={`py-2 text-xs font-bold rounded-lg transition-all ${
                        role === "student"
                          ? "bg-white text-[#556830] shadow-sm border border-slate-200"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      University Student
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
                      Faculty Member
                    </button>
                  </div>
                </div>

                {/* Full Name & Institutional ID */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="reg-name" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                      Full Name
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: "" }));
                      }}
                      placeholder="e.g. Maria Santos"
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#556830] ${
                        errors.fullName ? "border-red-500 bg-red-50/30" : "border-slate-300"
                      }`}
                    />
                    {errors.fullName && <p className="text-xs text-red-600 mt-1">{errors.fullName}</p>}
                  </div>

                  <div>
                    <label htmlFor="reg-id" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                      {role === "student" ? "Student ID" : "Employee / Faculty ID"}
                    </label>
                    <input
                      id="reg-id"
                      name="institution_id"
                      type="text"
                      autoComplete="off"
                      value={idNumber}
                      onChange={(e) => {
                        setIdNumber(e.target.value);
                        if (errors.idNumber) setErrors((prev) => ({ ...prev, idNumber: "" }));
                      }}
                      placeholder={role === "student" ? "e.g. 2023-01452" : "e.g. FAC-0084"}
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#556830] ${
                        errors.idNumber ? "border-red-500 bg-red-50/30" : "border-slate-300"
                      }`}
                    />
                    {errors.idNumber && <p className="text-xs text-red-600 mt-1">{errors.idNumber}</p>}
                  </div>
                </div>

                {/* Email Address */}
                <div>
                  <label htmlFor="reg-email" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Institutional Email Address
                  </label>
                  <input
                    id="reg-email"
                    name="institution_email"
                    type="email"
                    autoComplete="off"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errors.email) setErrors((prev) => ({ ...prev, email: "" }));
                    }}
                    placeholder="name@university.edu"
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#556830] ${
                      errors.email ? "border-red-500 bg-red-50/30" : "border-slate-300"
                    }`}
                  />
                  {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email}</p>}
                </div>

                {/* College / Department */}
                <div>
                  <label htmlFor="reg-dept" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    College / Department
                  </label>
                  <select
                    id="reg-dept"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#556830]"
                  >
                    <option value="College of Computer Studies">College of Computer Studies</option>
                    <option value="College of Education">College of Education</option>
                    <option value="College of Engineering">College of Engineering</option>
                    <option value="College of Hospitality Management">College of Hospitality Management</option>
                    <option value="College of Arts and Sciences">College of Arts and Sciences</option>
                    <option value="College of Industrial Technology">College of Industrial Technology</option>
                  </select>
                </div>

                {/* Faculty Subjects / Topics Taught (only for Faculty registration) */}
                {role === "faculty" && (
                  <div>
                    <label htmlFor="reg-subjects" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                      Subjects / Topics Taught (comma separated)
                    </label>
                    <input
                      id="reg-subjects"
                      type="text"
                      autoComplete="off"
                      value={facultySubjects}
                      onChange={(e) => {
                        setFacultySubjects(e.target.value);
                        if (errors.facultySubjects) setErrors((prev) => ({ ...prev, facultySubjects: "" }));
                      }}
                      placeholder="e.g. Web Development, Database Systems, Data Structures"
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#556830] ${
                        errors.facultySubjects ? "border-red-500 bg-red-50/30" : "border-slate-300"
                      }`}
                    />
                    {errors.facultySubjects && (
                      <p className="text-xs text-red-600 mt-1">{errors.facultySubjects}</p>
                    )}
                  </div>
                )}

                {/* Password & Confirm */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="reg-pass" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="reg-pass"
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (errors.password) setErrors((prev) => ({ ...prev, password: "" }));
                        }}
                        placeholder="Min. 6 characters"
                        className={`w-full px-3.5 py-2.5 pr-10 rounded-xl border text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#556830] ${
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
                    {errors.password && <p className="text-xs text-red-600 mt-1">{errors.password}</p>}
                  </div>

                  <div>
                    <label htmlFor="reg-confirm" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                      Confirm Password
                    </label>
                    <div className="relative">
                      <input
                        id="reg-confirm"
                        type={showConfirmPassword ? "text" : "password"}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => {
                          setConfirmPassword(e.target.value);
                          if (errors.confirmPassword) setErrors((prev) => ({ ...prev, confirmPassword: "" }));
                        }}
                        placeholder="Re-enter password"
                        className={`w-full px-3.5 py-2.5 pr-10 rounded-xl border text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#556830] ${
                          errors.confirmPassword ? "border-red-500 bg-red-50/30" : "border-slate-300"
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition cursor-pointer"
                        aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                        title={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                      >
                        {showConfirmPassword ? (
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
                    {errors.confirmPassword && <p className="text-xs text-red-600 mt-1">{errors.confirmPassword}</p>}
                  </div>
                </div>

                {/* Register Action */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-bold text-sm text-white bg-[#556830] hover:bg-[#667B3A] active:bg-[#445424] shadow-md hover:shadow-lg transition-all focus:outline-none focus:ring-2 focus:ring-[#8DA654] disabled:opacity-60 mt-2"
                >
                  {isSubmitting ? "Creating Account..." : "Register Account"}
                </button>

                {/* Login link */}
                <div className="pt-2 text-center text-xs text-slate-600">
                  Already have an account?{" "}
                  <Link
                    href="/facultylink/login"
                    className="font-bold text-[#556830] hover:underline"
                  >
                    Sign In
                  </Link>
                </div>
              </form>
            )}
          </div>
        </div>
      </main>

      <FacultyLinkFooter />
    </div>
  );
}
