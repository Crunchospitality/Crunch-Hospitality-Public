import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { KeyRound, ArrowLeft, Mail } from "lucide-react";
import { Link } from "wouter";

export default function ForgotPassword() {
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-black">
      <div className="mb-8 text-center">
        <h1 className="text-4xl font-bold text-white mb-2">Crunch</h1>
        <p className="text-[#9CA3AF]">Hospitality Sales Companion</p>
      </div>

      <Card className="w-full max-w-md bg-[#1a1a1a] border-[#2a2a2a]">
        <CardHeader className="text-center pb-4">
          <div className="mx-auto w-16 h-16 rounded-full bg-[#F59E0B]/10 flex items-center justify-center mb-4">
            <KeyRound className="w-8 h-8 text-[#F59E0B]" />
          </div>
          <CardTitle className="text-2xl text-white">Reset Your Password</CardTitle>
          <CardDescription className="text-[#9CA3AF] text-base mt-2">
            Follow these steps to regain access
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="flex gap-3 items-start">
              <div className="w-8 h-8 rounded-full bg-[#0EA5E9]/20 flex items-center justify-center shrink-0 mt-0.5">
                <span className="text-[#0EA5E9] font-semibold text-sm">1</span>
              </div>
              <div>
                <p className="text-white font-medium">Contact Your Admin</p>
                <p className="text-[#9CA3AF] text-sm mt-1">
                  Ask your company administrator to generate a password reset code for you.
                </p>
              </div>
            </div>

            <div className="flex gap-3 items-start">
              <div className="w-8 h-8 rounded-full bg-[#0EA5E9]/20 flex items-center justify-center shrink-0 mt-0.5">
                <span className="text-[#0EA5E9] font-semibold text-sm">2</span>
              </div>
              <div>
                <p className="text-white font-medium">Receive Your Code</p>
                <p className="text-[#9CA3AF] text-sm mt-1">
                  Your admin will provide you with a 12-character reset code.
                </p>
              </div>
            </div>

            <div className="flex gap-3 items-start">
              <div className="w-8 h-8 rounded-full bg-[#0EA5E9]/20 flex items-center justify-center shrink-0 mt-0.5">
                <span className="text-[#0EA5E9] font-semibold text-sm">3</span>
              </div>
              <div>
                <p className="text-white font-medium">Set New Password</p>
                <p className="text-[#9CA3AF] text-sm mt-1">
                  Use the code to set a new password on the password setup page.
                </p>
              </div>
            </div>
          </div>

          <div className="pt-2 space-y-3">
            <Button
              onClick={() => setLocation('/set-password')}
              className="w-full h-12 bg-[#0EA5E9] hover:bg-[#0EA5E9]/90 text-white font-semibold"
              data-testid="button-have-code"
            >
              I Have a Reset Code
            </Button>
            
            <Link href="/login">
              <Button
                variant="outline"
                className="w-full h-12 border-[#2a2a2a] text-white hover:bg-white/10"
                data-testid="button-back-login"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Login
              </Button>
            </Link>
          </div>

          <div className="pt-4 border-t border-[#2a2a2a]">
            <div className="flex items-center gap-2 text-[#9CA3AF]">
              <Mail className="h-4 w-4" />
              <p className="text-sm">
                Need help? Contact{" "}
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
