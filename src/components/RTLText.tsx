import React from 'react';

/**
 * RTL Arabic text wrapper. Forces correct base direction, isolation and shaping
 * context so mixed Arabic/Latin renders properly (master directive §9).
 */
export const RTLText: React.FC<{
  children: React.ReactNode;
  fontFamily: string;
  fontSize: number;
  fontWeight?: number;
  color?: string;
  lineHeight?: number;
  textAlign?: 'right' | 'center' | 'left';
  style?: React.CSSProperties;
}> = ({
  children,
  fontFamily,
  fontSize,
  fontWeight = 500,
  color = '#F3E7D2',
  lineHeight = 1.5,
  textAlign = 'right',
  style,
}) => {
  return (
    <div
      dir="rtl"
      lang="ar"
      style={{
        fontFamily,
        fontSize,
        fontWeight,
        color,
        lineHeight,
        textAlign,
        unicodeBidi: 'isolate',
        direction: 'rtl',
        ...style,
      }}
    >
      {children}
    </div>
  );
};
