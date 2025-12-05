import { cn } from "@/lib/utils";

interface IOSSpinnerProps {
  size?: "sm" | "md" | "lg";
  className?: string;
  color?: "white" | "gray" | "primary";
}

export function IOSSpinner({ size = "md", className, color = "gray" }: IOSSpinnerProps) {
  const sizeClasses = {
    sm: "w-4 h-4",
    md: "w-6 h-6",
    lg: "w-10 h-10",
  };

  const colorClasses = {
    white: "text-white",
    gray: "text-[#8E8E93]",
    primary: "text-[#0EA5E9]",
  };

  return (
    <div
      className={cn(
        "ios-spinner",
        sizeClasses[size],
        colorClasses[color],
        className
      )}
      role="status"
      aria-label="Loading"
    >
      <svg
        className="animate-ios-spin"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {[...Array(12)].map((_, i) => (
          <line
            key={i}
            x1="12"
            y1="2"
            x2="12"
            y2="6"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            style={{
              opacity: 0.25 + (i / 12) * 0.75,
              transform: `rotate(${i * 30}deg)`,
              transformOrigin: "center",
            }}
          />
        ))}
      </svg>
    </div>
  );
}

interface IOSLoadingOverlayProps {
  isVisible: boolean;
  message?: string;
}

export function IOSLoadingOverlay({ isVisible, message }: IOSLoadingOverlayProps) {
  if (!isVisible) return null;

  return (
    <div 
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-sm animate-fade-in"
      style={{ 
        animation: "fadeIn 0.2s ease-out",
        WebkitBackdropFilter: "blur(4px)",
      }}
    >
      <div 
        className="bg-[#2C2C2E] rounded-2xl p-6 flex flex-col items-center gap-3 shadow-2xl"
        style={{
          animation: "scaleIn 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275)",
        }}
      >
        <IOSSpinner size="lg" color="white" />
        {message && (
          <p className="text-white text-sm font-medium">{message}</p>
        )}
      </div>
    </div>
  );
}

interface IOSInlineSpinnerProps {
  className?: string;
}

export function IOSInlineSpinner({ className }: IOSInlineSpinnerProps) {
  return (
    <div className={cn("inline-flex items-center justify-center", className)}>
      <IOSSpinner size="sm" color="primary" />
    </div>
  );
}
