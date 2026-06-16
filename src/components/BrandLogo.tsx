import React from 'react';
import { Link } from 'react-router-dom';

export const BRAND_NAME = 'Officekithr Product Guide';
export const LOGO_SRC = '/logo.png';

interface BrandLogoProps {
  to?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const heights = { sm: 'h-8', md: 'h-10', lg: 'h-12' };

export function BrandLogo({ to, size = 'md', className = '' }: BrandLogoProps) {
  const img = (
    <img
      src={LOGO_SRC}
      alt={BRAND_NAME}
      className={`${heights[size]} w-auto object-contain ${className}`}
    />
  );

  if (to) {
    return (
      <Link to={to} className="inline-flex items-center shrink-0">
        {img}
      </Link>
    );
  }

  return img;
}
