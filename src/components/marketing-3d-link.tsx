"use client";

import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Button3D } from "react-3d-button";

interface Marketing3DLinkProps {
  href: string;
  children: ReactNode;
  variant?: "success" | "secondary";
  size?: "sm" | "md" | "lg";
  fullWidth?: boolean;
  showArrow?: boolean;
  className?: string;
  onPress?: () => void;
}

export function Marketing3DLink({
  href,
  children,
  variant = "success",
  size = "md",
  fullWidth = false,
  showArrow = false,
  className = "",
  onPress,
}: Marketing3DLinkProps) {
  return (
    <Button3D
      href={href}
      element={Link}
      type={variant}
      size={size}
      rounded="full"
      fullWidth={fullWidth}
      onPress={onPress}
      after={showArrow ? <ArrowRight className="size-4" aria-hidden="true" /> : undefined}
      className={`nutrilog-3d-button ${className}`}
    >
      {children}
    </Button3D>
  );
}
