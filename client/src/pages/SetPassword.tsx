import { useState } from "react";
import { useLocation, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { KeyRound, Loader2, ArrowLeft } from "lucide-react";
import { queryClient } from "@/lib/queryClient";

export default function SetPassword() {
  const [email, setEmail] = useState("");
  const [setupCode, setSetupCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const [, setLocation] = useLocation();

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

    setIsLoading(true);

    try {
      // Try the setup endpoint first (for new users)
      let response = await fetch('/api/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, setupCode }),
      });

      // If setup fails with "Password already set", try the reset endpoint
      if (!response.ok) {
        const error = await response.json();
        if (error.error?.includes('already set') || error.error?.includes('already configured')) {
          // Try the reset endpoint instead
          response = await fetch('/api/auth/reset', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password, setupCode }),
          });
          
          if (!response.ok) {
            const resetError = await response.json();
            throw new Error(resetError.error || 'Password reset failed');
          }
        } else {
          throw new Error(error.error || 'Setup failed');
        }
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
        <h1 className="text-4xl font-bold text-white mb-2">Crunch</h1>
        <p className="text-[#9CA3AF]">Hospitality Sales Companion</p>
      </div>

      <Card className="w-full max-w-md bg-[#1a1a1a] border-[#2a2a2a]">
        <CardHeader className="text-center pb-4">
          <div className="mx-auto w-16 h-16 rounded-full bg-[#0EA5E9]/10 flex items-center justify-center mb-4">
            <KeyRound className="w-8 h-8 text-[#0EA5E9]" />
          </div>
          <CardTitle className="text-2xl text-white">Set Your Password</CardTitle>
          <CardDescription className="text-[#9CA3AF] text-base mt-2">
            Enter your setup or reset code from your administrator
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-[#E5E5E5]" data-testid="label-email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="bg-[#0a0a0a] border-[#2a2a2a] text-white placeholder:text-[#6B7280] focus:border-[#0EA5E9]"
                data-testid="input-email"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="setupCode" className="text-[#E5E5E5]" data-testid="label-setup-code">Setup / Reset Code</Label>
              <Input
                id="setupCode"
                type="text"
                placeholder="Enter 12-character code"
                value={setupCode}
                onChange={(e) => setSetupCode(e.target.value.toUpperCase())}
                required
                minLength={12}
                maxLength={12}
                className="bg-[#0a0a0a] border-[#2a2a2a] text-white placeholder:text-[#6B7280] focus:border-[#0EA5E9] font-mono text-base tracking-wide"
                data-testid="input-setup-code"
              />
              <p className="text-xs text-[#9CA3AF]">
                Ask your administrator for a setup or reset code
              </p>
            </div>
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
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Setting up...
                </>
              ) : (
                "Set Password & Sign In"
              )}
            </Button>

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
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
