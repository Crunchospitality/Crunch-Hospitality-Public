import { useState } from "react";
import { useLocation, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { KeyRound, ArrowLeft, CheckCircle } from "lucide-react";
import { IOSSpinner } from "@/components/IOSSpinner";
import { queryClient } from "@/lib/queryClient";
import crunchLogo from "@assets/Gemini_Generated_Image_8ma5hb8ma5hb8ma5_1764827250269.png";

export default function SetPassword() {
  const [email, setEmail] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  // Check if this is a welcome flow from Stripe checkout (no reset code needed)
  const isWelcome = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('welcome') === 'true';
  // Check if this is a password reset flow (coming from forgot password page)
  const isReset = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('reset') === 'true';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      toast({
        variant: "destructive",
        title: "Passwords don't match",
        description: "Please make sure both passwords are the same.",
      });
      return;
    }

    if (password.length < 8) {
      toast({
        variant: "destructive",
        title: "Password too short",
        description: "Password must be at least 8 characters long.",
      });
      return;
    }

    // For password reset, require the reset code
    if ((isReset || resetCode.trim()) && !resetCode.trim()) {
      toast({
        variant: "destructive",
        title: "Reset code required",
        description: "Please enter the reset code from your email.",
      });
      return;
    }

    setIsLoading(true);

    try {
      // Use reset endpoint if reset code is provided, otherwise use setup endpoint
      const endpoint = resetCode.trim() ? '/api/auth/reset' : '/api/auth/setup';
      const body = resetCode.trim() 
        ? { email, password, setupCode: resetCode.trim() }
        : { email, password };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Setup failed');
      }

      // Invalidate auth query to trigger re-fetch
      await queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });

      toast({
        title: "Password set successfully",
        description: "You're now logged in!",
      });

      // Redirect to home page
      setLocation('/');
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Setup failed",
        description: error.message || "Failed to set password. Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-black">
      <div className="mb-8 text-center">
        <img 
          src={crunchLogo} 
          alt="Crunch Hospitality" 
          className="h-24 w-auto mx-auto mb-4"
          data-testid="img-logo"
        />
      </div>

      {isWelcome && (
        <div className="w-full max-w-md mb-6 p-4 rounded-lg bg-[#0EA5E9]/10 border border-[#0EA5E9]/30" data-testid="welcome-banner">
          <div className="flex items-center gap-3">
            <CheckCircle className="w-6 h-6 text-[#0EA5E9] flex-shrink-0" />
            <div>
              <p className="text-white font-medium">Payment successful!</p>
              <p className="text-sm text-[#9CA3AF]">Set your password below to access your account.</p>
            </div>
          </div>
        </div>
      )}

      <Card className="w-full max-w-md bg-[#1a1a1a] border-[#2a2a2a]">
        <CardHeader className="text-center pb-4">
          <div className="mx-auto w-16 h-16 rounded-full bg-[#0EA5E9]/10 flex items-center justify-center mb-4">
            <KeyRound className="w-8 h-8 text-[#0EA5E9]" />
          </div>
          <CardTitle className="text-2xl text-white">
            {isWelcome ? "Welcome! Set Your Password" : "Set Your Password"}
          </CardTitle>
          <CardDescription className="text-[#9CA3AF] text-base mt-2">
            {isWelcome 
              ? "Use the email you signed up with to complete your account setup"
              : "Enter your email and choose a password"
            }
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-[#E5E5E5]" data-testid="label-email">Email</Label>
              <Input
                id="email"
                type="text"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value.toLowerCase().trim())}
                required
                className="bg-[#0a0a0a] border-[#2a2a2a] text-white placeholder:text-[#6B7280] focus:border-[#0EA5E9]"
                data-testid="input-email"
              />
              <p className="text-xs text-[#9CA3AF]">
                {isWelcome 
                  ? "Enter the email you used during checkout"
                  : "Use the email your administrator set up for you"
                }
              </p>
            </div>
            {!isWelcome && (
              <div className="space-y-2">
                <Label htmlFor="reset-code" className="text-[#E5E5E5]" data-testid="label-reset-code">
                  Reset Code {isReset && <span className="text-[#EF4444]">*</span>}
                </Label>
                <Input
                  id="reset-code"
                  type="text"
                  placeholder="12-character code from email"
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value.toUpperCase())}
                  maxLength={12}
                  className="bg-[#0a0a0a] border-[#2a2a2a] text-white placeholder:text-[#6B7280] focus:border-[#0EA5E9] font-mono tracking-wider"
                  data-testid="input-reset-code"
                />
                <p className="text-xs text-[#9CA3AF]">
                  Enter the reset code from your email. Leave blank for first-time setup.
                </p>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="password" className="text-[#E5E5E5]" data-testid="label-password">New Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                className="bg-[#0a0a0a] border-[#2a2a2a] text-white placeholder:text-[#6B7280] focus:border-[#0EA5E9]"
                data-testid="input-password"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-password" className="text-[#E5E5E5]" data-testid="label-confirm-password">Confirm Password</Label>
              <Input
                id="confirm-password"
                type="password"
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={8}
                className="bg-[#0a0a0a] border-[#2a2a2a] text-white placeholder:text-[#6B7280] focus:border-[#0EA5E9]"
                data-testid="input-confirm-password"
              />
            </div>
            <Button
              type="submit"
              className="w-full h-12 bg-[#0EA5E9] hover:bg-[#0EA5E9]/90 text-white font-semibold"
              disabled={isLoading}
              data-testid="button-setup"
            >
              {isLoading ? (
                <>
                  <IOSSpinner size="sm" color="white" className="mr-2" />
                  Setting up...
                </>
              ) : (
                isWelcome ? "Create Account & Sign In" : "Set Password & Sign In"
              )}
            </Button>

            {!isWelcome && (
              <Link href="/login">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full h-12 border-[#2a2a2a] text-white hover:bg-white/10 mt-2"
                  data-testid="button-back-login"
                >
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back to Login
                </Button>
              </Link>
            )}
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
