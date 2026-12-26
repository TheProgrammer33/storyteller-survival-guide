// The one button component: main (dark), danger (red), plain (outlined) and quiet (text only).
import type { ButtonHTMLAttributes } from 'react';
import styles from './Button.module.css';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: 'primary' | 'danger' | 'normal' | 'quiet';
  size?: 'normal' | 'small' | 'large';
}

export function Button({ tone = 'normal', size = 'normal', className, type = 'button', ...rest }: ButtonProps) {
  return <button type={type} className={[styles.button, styles[tone], styles[size], className].filter(Boolean).join(' ')} {...rest} />;
}
