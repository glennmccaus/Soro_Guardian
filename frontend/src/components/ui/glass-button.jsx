import React from 'react';
import { cn } from "@/lib/utils";

/**
 * 💎 SORO GLASS BUTTON - Premium glassmorphism button component
 * 
 * Features:
 * - Pure CSS, no images
 * - Realistic light reflection & depth
 * - Auto-adapts to any color
 * - Mobile touch optimized
 * - Desktop hover effects
 * 
 * Usage:
 * <GlassButton color="#007bff">Click Me</GlassButton>
 * <GlassButton variant="emergency" size="large">Emergency</GlassButton>
 * <GlassButton variant="blue" size="thin" rounded>Save</GlassButton>
 */

export default function GlassButton({
  children,
  onClick,
  type = "button",
  variant = "blue", // blue, emergency, gold, outline
  size = "default", // thin, default, large
  rounded = false, // true = fully rounded, false = slightly rounded
  disabled = false,
  className = "",
  ...props
}) {
  
  // Color mappings for variants
  const variantColors = {
    blue: { color: '#2563EB', glow: 'rgba(37, 99, 235, 0.4)' },
    emergency: { color: '#DC2626', glow: 'rgba(220, 38, 38, 0.45)' },
    gold: { color: '#D4AF37', glow: 'rgba(212, 175, 55, 0.4)' },
    outline: { color: 'rgba(255,255,255,0.15)', glow: 'rgba(255,255,255,0.25)' }
  };
  
  const selectedVariant = variantColors[variant] || variantColors.blue;
  
  // Size classes
  const sizeClasses = {
    thin: 'soro-glass-btn-thin',
    default: '',
    large: 'soro-glass-btn-large'
  };
  
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'soro-glass-btn',
        sizeClasses[size],
        rounded && 'soro-glass-btn-round',
        disabled && 'opacity-50 cursor-not-allowed',
        className
      )}
      style={{
        '--btn-color': selectedVariant.color,
        '--btn-glow': selectedVariant.glow
      }}
      {...props}
    >
      {children}
    </button>
  );
}