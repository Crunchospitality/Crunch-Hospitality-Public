import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Settings, Copy, Check, KeyRound, UserPlus } from "lucide-react";
import { IOSSpinner } from "@/components/IOSSpinner";
import { useAuth } from "@/lib/auth-context";

export default function AdminTools() {
  const [newUserEmail, setNewUserEmail] = useState("");
  const [resetEmail, setResetEmail] = useState("");
  const [generatedCode, setGeneratedCode] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [resetCopied, setResetCopied] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();

  // Check if user is admin
  if (!user || user.role !== 'Admin') {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Access Denied</CardTitle>
            <CardDescription>Admin access required</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const handleGenerateCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setGeneratedCode("");
    setCopied(false);

    try {
      const response = await fetch('/api/admin/generate-setup-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newUserEmail }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to generate code');
      }

      const data = await response.json();
      setGeneratedCode(data.code);
      toast({
        title: "Setup code generated",
        description: `Code: ${data.code}`,
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to generate code",
        description: error.message || "Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsResetting(true);
    setResetCode("");
    setResetCopied(false);

    try {
      const response = await fetch('/api/admin/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: resetEmail }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to reset password');
      }

      const data = await response.json();
      setResetCode(data.code);
      toast({
        title: "Password reset successful",
        description: "Share the reset code with the user.",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to reset password",
        description: error.message || "Please try again.",
      });
    } finally {
      setIsResetting(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(generatedCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({
      title: "Copied to clipboard",
      description: "Setup code has been copied",
    });
  };

  const handleCopyReset = () => {
    navigator.clipboard.writeText(resetCode);
    setResetCopied(true);
    setTimeout(() => setResetCopied(false), 2000);
    toast({
      title: "Copied to clipboard",
      description: "Reset code has been copied",
    });
  };

  return (
    <div className="flex flex-col min-h-dvh pb-nav-safe p-4 bg-black">
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-white">Admin Tools</h1>
          <p className="text-[#9CA3AF] mt-2">
            Manage user access and passwords
          </p>
        </div>

        {/* New User Setup Card */}
        <Card className="bg-[#1a1a1a] border-[#2a2a2a]">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-[#0EA5E9]/10 flex items-center justify-center">
                <UserPlus className="w-6 h-6 text-[#0EA5E9]" />
              </div>
              <div>
                <CardTitle className="text-white">New User Setup</CardTitle>
                <CardDescription className="text-[#9CA3AF]">
                  Generate a setup code for a new user to set their password
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleGenerateCode} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="new-user-email" className="text-[#E5E5E5]" data-testid="label-new-user-email">
                  User Email
                </Label>
                <Input
                  id="new-user-email"
                  type="text"
                  inputMode="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  placeholder="newuser@company.com"
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value.toLowerCase().trim())}
                  required
                  className="bg-[#0a0a0a] border-[#2a2a2a] text-white placeholder:text-[#6B7280]"
                  data-testid="input-new-user-email"
                />
                <p className="text-sm text-[#9CA3AF]">
                  The user must already exist in Airtable with no password set
                </p>
              </div>

              <Button
                type="submit"
                className="w-full bg-[#0EA5E9] hover:bg-[#0EA5E9]/90 text-white"
                disabled={isLoading}
                data-testid="button-generate-code"
              >
                {isLoading ? (
                  <>
                    <IOSSpinner size="sm" color="white" className="mr-2" />
                    Generating...
                  </>
                ) : (
                  "Generate Setup Code"
                )}
              </Button>
            </form>

            {generatedCode && (
              <div className="mt-6 p-4 bg-[#0a0a0a] rounded-lg space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-[#9CA3AF]">Setup Code</p>
                    <p className="text-2xl font-mono font-bold tracking-wider mt-1 text-[#22C55E]">
                      {generatedCode}
                    </p>
                  </div>
                  <Button
                    onClick={handleCopy}
                    variant="outline"
                    size="icon"
                    className="border-[#2a2a2a] text-white hover:bg-white/10"
                    data-testid="button-copy-code"
                  >
                    {copied ? (
                      <Check className="h-4 w-4 text-[#22C55E]" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
                <p className="text-sm text-[#9CA3AF]">
                  Share this code with {newUserEmail}. They can use it at /set-password to create their password.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Password Reset Card */}
        <Card className="bg-[#1a1a1a] border-[#2a2a2a]">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-[#F59E0B]/10 flex items-center justify-center">
                <KeyRound className="w-6 h-6 text-[#F59E0B]" />
              </div>
              <div>
                <CardTitle className="text-white">Reset User Password</CardTitle>
                <CardDescription className="text-[#9CA3AF]">
                  Clear a user's password and generate a reset code
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="reset-email" className="text-[#E5E5E5]" data-testid="label-reset-email">
                  User Email
                </Label>
                <Input
                  id="reset-email"
                  type="text"
                  inputMode="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  placeholder="user@company.com"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value.toLowerCase().trim())}
                  required
                  className="bg-[#0a0a0a] border-[#2a2a2a] text-white placeholder:text-[#6B7280]"
                  data-testid="input-reset-email"
                />
                <p className="text-sm text-[#9CA3AF]">
                  This will clear their current password and generate a new reset code
                </p>
              </div>

              <Button
                type="submit"
                className="w-full bg-[#F59E0B] hover:bg-[#F59E0B]/90 text-black font-semibold"
                disabled={isResetting}
                data-testid="button-reset-password"
              >
                {isResetting ? (
                  <>
                    <IOSSpinner size="sm" color="white" className="mr-2" />
                    Resetting...
                  </>
                ) : (
                  "Reset Password"
                )}
              </Button>
            </form>

            {resetCode && (
              <div className="mt-6 p-4 bg-[#0a0a0a] rounded-lg space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-[#9CA3AF]">Reset Code</p>
                    <p className="text-2xl font-mono font-bold tracking-wider mt-1 text-[#F59E0B]">
                      {resetCode}
                    </p>
                  </div>
                  <Button
                    onClick={handleCopyReset}
                    variant="outline"
                    size="icon"
                    className="border-[#2a2a2a] text-white hover:bg-white/10"
                    data-testid="button-copy-reset-code"
                  >
                    {resetCopied ? (
                      <Check className="h-4 w-4 text-[#22C55E]" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
                <p className="text-sm text-[#9CA3AF]">
                  Share this code with {resetEmail}. They can use it at /set-password to create a new password.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
