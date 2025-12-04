import { useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Lock, Loader2 } from "lucide-react";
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
      // Redirect to home page after successful login
      setLocation('/');
    } catch (error: any) {
      // Check if error is due to missing password hash
      if (error.message?.includes('Password not set') || error.message?.includes('PASSWORD_NOT_SET')) {
        toast({
          title: "Password not set",
          description: "Please set your password to continue.",
        });
        // Redirect to set password page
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
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-black">
      {/* Logo/Brand */}
      <div className="mb-8 text-center">
        <img 
          src={crunchLogo} 
          alt="Crunch Hospitality" 
          className="h-32 w-auto mx-auto mb-4"
          data-testid="img-logo"
        />
      </div>

      <Card className="w-full max-w-md bg-[#1a1a1a] border-[#2a2a2a]">
        <CardHeader className="text-center pb-4">
          <div className="mx-auto w-16 h-16 rounded-full bg-[#0EA5E9]/10 flex items-center justify-center mb-4">
            <Lock className="w-8 h-8 text-[#0EA5E9]" />
          </div>
          <CardTitle className="text-2xl text-white">Welcome Back</CardTitle>
          <CardDescription className="text-[#9CA3AF] text-base mt-2">
            Sign in to access your sales dashboard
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
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-[#E5E5E5]" data-testid="label-password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="bg-[#0a0a0a] border-[#2a2a2a] text-white placeholder:text-[#6B7280] focus:border-[#0EA5E9]"
                data-testid="input-password"
              />
            </div>
            <Button
              type="submit"
              className="w-full h-12 bg-[#0EA5E9] hover:bg-[#0EA5E9]/90 text-white font-semibold"
              disabled={isLoading}
              data-testid="button-login"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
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
                Forgot your password?
              </button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
