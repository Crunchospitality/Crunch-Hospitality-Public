import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { KeyRound, ArrowLeft, Mail, CheckCircle } from "lucide-react";
import { IOSSpinner } from "@/components/IOSSpinner";
import { Link } from "wouter";
import crunchLogo from "@assets/Gemini_Generated_Image_8ma5hb8ma5hb8ma5_1764827250269.png";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const trimmedEmail = email.trim().toLowerCase();
    
    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!trimmedEmail || !emailRegex.test(trimmedEmail)) {
      toast({
        variant: "destructive",
        title: "Invalid email",
        description: "Please enter a valid email address.",
      });
      return;
    }
    
    setIsLoading(true);

    try {
      const response = await fetch('/api/auth/request-reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmedEmail }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to request password reset');
      }

      setIsSuccess(true);
      toast({
        title: "Reset code sent",
        description: "Check your email for the reset code.",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Request failed",
        description: error.message || "Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (isSuccess) {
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

        <Card className="w-full max-w-md bg-[#1a1a1a] border-[#2a2a2a]">
          <CardHeader className="text-center pb-4">
            <div className="mx-auto w-16 h-16 rounded-full bg-[#22C55E]/10 flex items-center justify-center mb-4">
              <CheckCircle className="w-8 h-8 text-[#22C55E]" />
            </div>
            <CardTitle className="text-2xl text-white">Check Your Email</CardTitle>
            <CardDescription className="text-[#9CA3AF] text-base mt-2">
              We've sent a reset code to <span className="text-white font-medium">{email}</span>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="bg-[#0a0a0a] rounded-lg p-4 space-y-3">
              <div className="flex gap-3 items-start">
                <div className="w-6 h-6 rounded-full bg-[#0EA5E9]/20 flex items-center justify-center shrink-0 mt-0.5">
                  <span className="text-[#0EA5E9] font-semibold text-xs">1</span>
                </div>
                <p className="text-[#E5E5E5] text-sm">
                  Check your inbox (and spam folder) for an email from Crunch Hospitality
                </p>
              </div>
              <div className="flex gap-3 items-start">
                <div className="w-6 h-6 rounded-full bg-[#0EA5E9]/20 flex items-center justify-center shrink-0 mt-0.5">
                  <span className="text-[#0EA5E9] font-semibold text-xs">2</span>
                </div>
                <p className="text-[#E5E5E5] text-sm">
                  Copy the 12-character reset code from the email
                </p>
              </div>
              <div className="flex gap-3 items-start">
                <div className="w-6 h-6 rounded-full bg-[#0EA5E9]/20 flex items-center justify-center shrink-0 mt-0.5">
                  <span className="text-[#0EA5E9] font-semibold text-xs">3</span>
                </div>
                <p className="text-[#E5E5E5] text-sm">
                  Click below to enter your code and set a new password
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <Link href="/set-password?reset=true">
                <Button
                  className="w-full h-12 bg-[#0EA5E9] hover:bg-[#0EA5E9]/90 text-white font-semibold"
                  data-testid="button-enter-code"
                >
                  Enter Reset Code
                </Button>
              </Link>
              
              <Button
                variant="outline"
                onClick={() => {
                  setIsSuccess(false);
                  setEmail("");
                }}
                className="w-full h-12 border-[#2a2a2a] text-white hover:bg-white/10"
                data-testid="button-try-different-email"
              >
                Try a Different Email
              </Button>
            </div>

            <div className="pt-4 border-t border-[#2a2a2a]">
              <div className="flex items-center gap-2 text-[#9CA3AF]">
                <Mail className="h-4 w-4" />
                <p className="text-sm">
                  Didn't receive it? Check spam or contact{" "}
                  <a 
                    href="mailto:support@crunchospitality.com" 
                    className="text-[#0EA5E9] hover:underline"
                  >
                    support@crunchospitality.com
                  </a>
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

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

      <Card className="w-full max-w-md bg-[#1a1a1a] border-[#2a2a2a]">
        <CardHeader className="text-center pb-4">
          <div className="mx-auto w-16 h-16 rounded-full bg-[#F59E0B]/10 flex items-center justify-center mb-4">
            <KeyRound className="w-8 h-8 text-[#F59E0B]" />
          </div>
          <CardTitle className="text-2xl text-white">Reset Your Password</CardTitle>
          <CardDescription className="text-[#9CA3AF] text-base mt-2">
            Enter your email and we'll send you a reset code
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-[#E5E5E5]" data-testid="label-email">
                Email Address
              </Label>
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
            </div>

            <Button
              type="submit"
              className="w-full h-12 bg-[#0EA5E9] hover:bg-[#0EA5E9]/90 text-white font-semibold"
              disabled={isLoading}
              data-testid="button-request-reset"
            >
              {isLoading ? (
                <>
                  <IOSSpinner size="sm" color="white" className="mr-2" />
                  Sending...
                </>
              ) : (
                "Send Reset Code"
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

          <div className="mt-6 pt-4 border-t border-[#2a2a2a]">
            <p className="text-[#9CA3AF] text-sm text-center">
              Already have a reset code?{" "}
              <Link href="/set-password?reset=true" className="text-[#0EA5E9] hover:underline">
                Enter it here
              </Link>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
