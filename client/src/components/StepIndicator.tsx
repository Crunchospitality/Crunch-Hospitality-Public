import { Check } from "lucide-react";

interface StepIndicatorProps {
  currentStep: number;
  totalSteps: number;
  steps: string[];
}

export default function StepIndicator({ currentStep, totalSteps, steps }: StepIndicatorProps) {
  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-2">
        {steps.map((step, idx) => (
          <div key={idx} className="flex items-center flex-1">
            <div className="flex flex-col items-center flex-1">
              <div
                className={`h-8 w-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors ${
                  idx + 1 < currentStep
                    ? "bg-[#0EA5E9] text-white"
                    : idx + 1 === currentStep
                    ? "bg-[#0EA5E9] text-white"
                    : "bg-[#2a2a2a] text-[#6B7280]"
                }`}
                data-testid={`step-indicator-${idx + 1}`}
              >
                {idx + 1 < currentStep ? <Check className="h-4 w-4" /> : idx + 1}
              </div>
              <span className="text-xs mt-1.5 text-center text-[#9CA3AF] hidden sm:block">
                {step}
              </span>
            </div>
            {idx < totalSteps - 1 && (
              <div
                className={`h-0.5 flex-1 mx-2 ${
                  idx + 1 < currentStep ? "bg-[#0EA5E9]" : "bg-[#2a2a2a]"
                }`}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
