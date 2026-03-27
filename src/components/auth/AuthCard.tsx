import { cn } from "@/lib/utils";

interface AuthCardProps {
  children: React.ReactNode;
  className?: string;
}

export function AuthCard({ children, className }: AuthCardProps) {
  return (
    <div
      className={cn(
        "w-full max-w-md rounded-2xl border border-border/50 bg-card p-8 shadow-2xl shadow-black/20 animate-slide-up",
        className
      )}
    >
      {children}
    </div>
  );
}

export function AuthCardHeader({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={cn("mb-8 text-center", className)}>{children}</div>;
}

export function AuthCardFooter({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mt-6 text-center text-sm text-muted-foreground", className)}>
      {children}
    </div>
  );
}
