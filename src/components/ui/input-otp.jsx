import * as React from "react";
import { OTPInput, OTPInputContext } from "input-otp";
import { cn } from "@/lib/utils";

export const InputOTP = React.forwardRef(function InputOTP(
  { className, containerClassName, ...props },
  ref
) {
  return (
    <OTPInput
      ref={ref}
      containerClassName={cn("flex items-center gap-2 has-[:disabled]:opacity-50", containerClassName)}
      className={cn("disabled:cursor-not-allowed", className)}
      {...props}
    />
  );
});

export const InputOTPGroup = React.forwardRef(function InputOTPGroup({ className, ...props }, ref) {
  return <div ref={ref} className={cn("flex items-center gap-2", className)} {...props} />;
});

export const InputOTPSlot = React.forwardRef(function InputOTPSlot({ index, className, ...props }, ref) {
  const inputOTPContext = React.useContext(OTPInputContext);
  const { char, hasFakeCaret, isActive } = inputOTPContext.slots[index] || {};
  return (
    <div
      ref={ref}
      className={cn(
        "relative flex h-11 w-10 items-center justify-center rounded-lg border border-input bg-background text-sm font-semibold transition-all",
        isActive && "z-10 ring-2 ring-ring border-ring",
        className
      )}
      {...props}
    >
      {char}
      {hasFakeCaret && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="h-4 w-px animate-pulse bg-foreground" />
        </div>
      )}
    </div>
  );
});
