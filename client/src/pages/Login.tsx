import { useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Lock } from "lucide-react";
import { IOSSpinner } from "@/components/IOSSpinner";
import crunchLogo from "@assets/Gemini_Generated_Image_8ma5hb8ma5hb8ma5_1764827250269.png";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      await login(email, password);
      setLocation('/');
    } catch (error: any) {
      if (error.message?.includes('Password not set') || error.message?.includes('PASSWORD_NOT_SET')) {
        toast({
          title: "Password not set",
          description: "Please set your password to continue.",
        });
        setLocation('/set-password');
        return;
      }
      
      toast({
        variant: "destructive",
        title: "Login failed",
        description: error.message || "Invalid email or password. Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-black pt-8 pb-16">
      {/* Logo and Tagline */}
      <div className="mb-6 text-center">
        <img 
          src={crunchLogo} 
          alt="Crunch Hospitality" 
          className="h-28 w-auto mx-auto mb-2"
          data-testid="img-logo"
        />
        <p className="text-[#6B7280] text-sm">
          AI-powered sales intelligence for distributors
        </p>
      </div>

      <Card className="w-full max-w-md bg-[#1a1a1a] border-[#2a2a2a]">
        <CardHeader className="text-center pb-4">
          <div className="mx-auto w-12 h-12 rounded-full bg-transparent border border-[#0EA5E9] flex items-center justify-center mb-4">
            <Lock className="w-5 h-5 text-[#0EA5E9]" strokeWidth={1.5} />
          </div>
          <CardTitle className="text-2xl text-white">Welcome Back</CardTitle>
          <CardDescription className="text-[#9CA3AF] text-base mt-2">
            Sign in to access your Crunch Sales Platform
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
                placeholder="Work email"
                value={email}
                onChange={(e) => setEmail(e.target.value.toLowerCase().trim())}
                required
                className="bg-[#0a0a0a] border-[#2a2a2a] text-white placeholder:text-[#6B7280] focus:border-[#0EA5E9] rounded-xl"
                data-testid="input-email"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-[#E5E5E5]" data-testid="label-password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="bg-[#0a0a0a] border-[#2a2a2a] text-white placeholder:text-[#6B7280] focus:border-[#0EA5E9] rounded-xl"
                data-testid="input-password"
              />
            </div>
            <Button
              type="submit"
              className="w-full h-12 bg-[#0EA5E9] hover:bg-[#0EA5E9]/90 text-white font-semibold rounded-xl shadow-lg shadow-[#0EA5E9]/20"
              disabled={isLoading}
              data-testid="button-login"
            >
              {isLoading ? (
                <>
                  <IOSSpinner size="sm" color="white" className="mr-2" />
                  Signing in...
                </>
              ) : (
                "Sign In"
              )}
            </Button>

            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => setLocation('/forgot-password')}
                className="text-sm text-[#0EA5E9] hover:text-[#0EA5E9]/80 transition-colors"
                data-testid="link-forgot-password"
              >
                Forgot password?
              </button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Footer note */}
      <p className="mt-6 text-[#4B5563] text-xs text-center">
        Admin-configured access only
      </p>
    </div>
  );
}
