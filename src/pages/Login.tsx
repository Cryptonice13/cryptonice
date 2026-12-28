import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Eye, EyeOff, Mail, Lock, User, Loader2 } from "lucide-react";
import brandLogo from "@/assets/cryptonice-logo.png";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { safeRedirect } from "@/lib/redirect";

type Field = "name" | "email" | "password" | "confirmPassword" | "terms";
type Errors = Partial<Record<Field, string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validateEmail(value: string): string | undefined {
  const email = value.trim();
  if (!email) return "Enter your email address.";
  if (!EMAIL_RE.test(email)) return "Enter a valid email address, like name@example.com.";
}

function validateNewPassword(value: string): string | undefined {
  if (!value) return "Create a password.";
  if (value.length < 8) return "Use at least 8 characters.";
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) return "Include at least one letter and one number.";
}

const inputClass = "h-12 pl-11 bg-white/5 border-white/20 text-white placeholder:text-gray-400 focus:border-primary focus:ring-primary/20 aria-[invalid=true]:border-destructive";

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return <p id={id} role="alert" className="text-sm text-red-400">{message}</p>;
}

const Login = () => {
  const [searchParams] = useSearchParams();
  const redirectTo = safeRedirect(searchParams.get("redirect"));
  const [isSignUp, setIsSignUp] = useState(() => searchParams.get("mode") === "signup");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreeToTerms, setAgreeToTerms] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotError, setForgotError] = useState<string>();
  const [forgotLoading, setForgotLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const { toast } = useToast();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: ""
  });

  // Redirect as soon as a session exists.
  useEffect(() => {
    if (user) {
      navigate(redirectTo, { replace: true });
    }
  }, [user, navigate, redirectTo]);

  const errors: Errors = {};
  const emailError = validateEmail(formData.email);
  if (emailError) errors.email = emailError;
  if (isSignUp) {
    if (!formData.name.trim()) errors.name = "Enter your full name.";
    const pwError = validateNewPassword(formData.password);
    if (pwError) errors.password = pwError;
    if (!formData.confirmPassword) errors.confirmPassword = "Confirm your password.";
    else if (formData.password !== formData.confirmPassword) errors.confirmPassword = "Passwords do not match.";
    if (!agreeToTerms) errors.terms = "Please accept the Terms of Service and Privacy Policy.";
  } else if (!formData.password) {
    errors.password = "Enter your password.";
  }

  const errorFor = (field: Field) => (submitted || touched[field] ? errors[field] : undefined);

  const fieldProps = (field: Exclude<Field, "terms">) => {
    const message = errorFor(field);
    return {
      id: `auth-${field}`,
      name: field,
      value: formData[field],
      onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
        const { value } = e.target;
        setFormData((prev) => ({ ...prev, [field]: value }));
        setFormError(null);
      },
      onBlur: () => {
        if (formData[field]) setTouched((prev) => ({ ...prev, [field]: true }));
      },
      "aria-invalid": !!message,
      "aria-describedby": message ? `auth-${field}-error` : undefined,
      disabled: loading,
    };
  };

  const switchMode = () => {
    setIsSignUp((v) => !v);
    setSubmitted(false);
    setTouched({});
    setFormError(null);
    setFormData((prev) => ({ ...prev, password: "", confirmPassword: "" }));
  };

  const handleGoogleLogin = async () => {
    setGoogleLoading(true);
    setFormError(null);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${window.location.origin}${redirectTo}` }
      });
      if (error) throw error;
    } catch (error) {
      setFormError((error as Error)?.message || "Failed to sign in with Google. Please try again.");
      setGoogleLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const invalid = validateEmail(forgotEmail);
    setForgotError(invalid);
    if (invalid) return;

    setForgotLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(forgotEmail.trim(), {
        redirectTo: `${window.location.origin}/reset-password`
      });
      if (error) throw error;
      toast({ title: "Reset Email Sent", description: "Check your email for password reset instructions." });
      setShowForgotPassword(false);
      setForgotEmail("");
    } catch (error) {
      setForgotError((error as Error)?.message || "Failed to send reset email. Please try again.");
    } finally {
      setForgotLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setSubmitted(true);
    setFormError(null);

    const firstInvalid = (["name", "email", "password", "confirmPassword", "terms"] as Field[]).find((f) => errors[f]);
    if (firstInvalid) {
      formRef.current?.querySelector<HTMLElement>(`#auth-${firstInvalid}`)?.focus();
      return;
    }

    const email = formData.email.trim();
    setLoading(true);
    try {
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password: formData.password,
          options: {
            emailRedirectTo: `${window.location.origin}${redirectTo}`,
            data: { name: formData.name.trim() }
          }
        });
        if (error) throw error;
        if (!data.session) {
          toast({ title: "Check your email", description: `We sent a confirmation link to ${email}.` });
          setIsSignUp(false);
          setSubmitted(false);
          setTouched({});
          setFormData((prev) => ({ ...prev, password: "", confirmPassword: "" }));
          setLoading(false);
          return;
        }
        toast({ title: "Account Created", description: "Welcome to CryptoNice." });
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password: formData.password });
        if (error) throw error;
        toast({ title: "Welcome Back", description: "Successfully signed in to your account." });
      }
      // Stay in the pending state while the session-driven redirect runs.
    } catch (error) {
      setFormError((error as Error)?.message || (isSignUp ? "Failed to create account. Please try again." : "Failed to sign in. Please try again."));
      setLoading(false);
    }
  };

  const busy = loading || googleLoading;

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-black via-gray-900 to-black" />
      <div className="absolute inset-0 opacity-20 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-primary/20 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: "1s" }} />
      </div>

      <motion.main
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative z-10 w-full max-w-md"
      >
        <Card className="glass border border-white/10 backdrop-blur-xl">
          <CardHeader className="text-center items-center space-y-3 px-5 sm:px-6">
            <img src={brandLogo} alt="" className="w-12 h-12 rounded-xl" />
            <h1 className="text-2xl sm:text-3xl font-bold text-white">Welcome to CryptoNice</h1>
            <CardDescription className="text-gray-400 text-base">
              {isSignUp ? "Create your free account to get started" : "Sign in to continue to your AI workspace"}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6 px-5 sm:px-6">
            <Button
              type="button"
              onClick={handleGoogleLogin}
              disabled={busy}
              variant="outline"
              className="w-full h-12 border-white/20 bg-white/5 hover:bg-white/10 hover:border-primary/50 transition-all duration-300"
            >
              {googleLoading ? (
                <Loader2 className="w-5 h-5 mr-3 animate-spin" />
              ) : (
                <svg className="w-5 h-5 mr-3" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
              )}
              {googleLoading ? "Redirecting…" : "Continue with Google"}
            </Button>

            <div className="flex items-center gap-3 text-xs uppercase text-gray-400">
              <span className="h-px flex-1 bg-white/20" />
              <span>or {isSignUp ? "sign up" : "sign in"} with email</span>
              <span className="h-px flex-1 bg-white/20" />
            </div>

            <form ref={formRef} key={isSignUp ? "signup" : "signin"} onSubmit={handleSubmit} noValidate className="space-y-4">
              {isSignUp && (
                <div className="space-y-1.5">
                  <label htmlFor="auth-name" className="text-sm text-gray-300">Full name</label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <Input {...fieldProps("name")} type="text" autoComplete="name" placeholder="Your name" className={inputClass} />
                  </div>
                  <FieldError id="auth-name-error" message={errorFor("name")} />
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="auth-email" className="text-sm text-gray-300">Email</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <Input {...fieldProps("email")} type="email" autoComplete="email" inputMode="email" placeholder="name@example.com" className={inputClass} />
                </div>
                <FieldError id="auth-email-error" message={errorFor("email")} />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="auth-password" className="text-sm text-gray-300">Password</label>
                  {!isSignUp && (
                    <button
                      type="button"
                      onClick={() => {
                        setForgotEmail(formData.email);
                        setForgotError(undefined);
                        setShowForgotPassword(true);
                      }}
                      className="text-sm text-primary hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <Input
                    {...fieldProps("password")}
                    type={showPassword ? "text" : "password"}
                    autoComplete={isSignUp ? "new-password" : "current-password"}
                    placeholder={isSignUp ? "At least 8 characters" : "Your password"}
                    className={`${inputClass} pr-12`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                <FieldError id="auth-password-error" message={errorFor("password")} />
                {isSignUp && !errorFor("password") && (
                  <p className="text-xs text-gray-400">Use 8 or more characters with at least one letter and one number.</p>
                )}
              </div>

              {isSignUp && (
                <div className="space-y-1.5">
                  <label htmlFor="auth-confirmPassword" className="text-sm text-gray-300">Confirm password</label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <Input
                      {...fieldProps("confirmPassword")}
                      type={showConfirmPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="Repeat your password"
                      className={`${inputClass} pr-12`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                    >
                      {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                  <FieldError id="auth-confirmPassword-error" message={errorFor("confirmPassword")} />
                </div>
              )}

              {isSignUp && (
                <div className="space-y-1.5">
                  <div className="flex items-start gap-2">
                    <Checkbox
                      id="auth-terms"
                      checked={agreeToTerms}
                      onCheckedChange={(checked) => setAgreeToTerms(checked === true)}
                      aria-invalid={!!errorFor("terms")}
                      aria-describedby={errorFor("terms") ? "auth-terms-error" : undefined}
                      disabled={loading}
                      className="mt-0.5 border-white/30 data-[state=checked]:bg-primary"
                    />
                    <label htmlFor="auth-terms" className="text-sm text-gray-400">
                      I agree to the{" "}
                      <Link to="/terms" target="_blank" rel="noopener" className="text-primary hover:underline">Terms of Service</Link>
                      {" "}and{" "}
                      <Link to="/privacy" target="_blank" rel="noopener" className="text-primary hover:underline">Privacy Policy</Link>
                    </label>
                  </div>
                  <FieldError id="auth-terms-error" message={errorFor("terms")} />
                </div>
              )}

              {formError && (
                <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-red-400">
                  {formError}
                </p>
              )}

              <Button
                type="submit"
                disabled={busy}
                aria-busy={loading}
                className="w-full h-12 bg-primary hover:bg-primary/90 text-white font-semibold rounded-xl transition-all duration-300 hover:shadow-lg hover:shadow-primary/25 disabled:opacity-60"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {isSignUp ? "Creating account…" : "Signing in…"}
                  </span>
                ) : isSignUp ? "Create Account" : "Sign In"}
              </Button>
            </form>

            <p className="text-center text-gray-400">
              {isSignUp ? "Already have an account?" : "Don't have an account?"}{" "}
              <button type="button" onClick={switchMode} disabled={busy} className="text-primary hover:underline font-medium">
                {isSignUp ? "Sign in" : "Sign up"}
              </button>
            </p>

            <div className="text-center">
              <Link to="/" className="text-gray-400 hover:text-white text-sm transition-colors">
                ← Back to home
              </Link>
            </div>
          </CardContent>
        </Card>

        <p className="mt-6 text-center text-xs text-gray-500">
          For informational purposes only — not financial advice.{" "}
          <Link to="/privacy" className="underline hover:text-gray-300">Privacy</Link>
          {" · "}
          <Link to="/terms" className="underline hover:text-gray-300">Terms</Link>
        </p>
      </motion.main>

      <Dialog open={showForgotPassword} onOpenChange={setShowForgotPassword}>
        <DialogContent className="w-[calc(100%-2rem)] rounded-lg bg-gray-900 border border-white/10 text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-white">Reset Password</DialogTitle>
            <DialogDescription className="text-gray-400">
              Enter your email address and we'll send you a link to reset your password.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleForgotPassword} noValidate className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <label htmlFor="forgot-email" className="sr-only">Email</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                <Input
                  id="forgot-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="Enter your email"
                  value={forgotEmail}
                  onChange={(e) => { setForgotEmail(e.target.value); setForgotError(undefined); }}
                  aria-invalid={!!forgotError}
                  aria-describedby={forgotError ? "forgot-email-error" : undefined}
                  className={inputClass}
                />
              </div>
              <FieldError id="forgot-email-error" message={forgotError} />
            </div>
            <Button type="submit" disabled={forgotLoading} className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold rounded-xl">
              {forgotLoading ? (
                <span className="flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" />Sending…</span>
              ) : "Send Reset Link"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Login;
