// COLORS - Based on Committee+ Design (Blue Theme)
export const COLORS = {
  // Primary - Bright Blue theme (from design)
  primary: '#3BB9FF', // Bright Blue
  primaryDark: '#2A9FE6',
  primaryLight: '#5DC7FF',
  primaryGradientStart: '#3BB9FF',
  primaryGradientEnd: '#2A9FE6',
  
  // Secondary
  secondary: '#64748b', 
  
  // Status colors
  success: '#10b981',
  danger: '#ef4444',
  warning: '#f59e0b',
  info: '#3BB9FF',
  
  // Background
  background: '#3BB9FF', // Blue background (matching design)
  backgroundGradientStart: '#3BB9FF',
  backgroundGradientEnd: '#5DC7FF',
  backgroundSecondary: '#F8F9FC', // Light gray
  backgroundDark: '#1e293b',
  
  // Card & Surface
  card: '#FFFFFF', // White card for individual cards
  cardbg: '#fafafa', // Light gray background card
  cardDark: '#334155',
  cardShadow: 'rgba(0, 0, 0, 0.08)',
  
  // Text
  text: '#1F2937', // Dark gray (for card text)
  textSecondary: '#6B7280', // Medium gray
  textLight: '#9CA3AF', // Light gray
  textWhite: '#FFFFFF', // White (for blue background)
  textOnPrimary: '#FFFFFF', // White text on blue
  
  // Input & Form
  inputBg: '#F9FAFB',
  inputBorder: '#E5E7EB',
  inputBorderFocus: '#3BB9FF',
  placeholder: '#A0A0A0',
  
  // Borders
  border: '#E5E7EB',
  borderLight: '#F3F4F6',
  
  // Special
  overlay: 'rgba(0, 0, 0, 0.5)',
  shadow: 'rgba(0, 0, 0, 0.1)',
  
  // Buttons
  buttonPrimary: '#3BB9FF',
  buttonPrimaryHover: '#2A9FE6',
  buttonSecondary: '#FFFFFF',
  buttonSecondaryBorder: '#E5E7EB',
  
  // Checkbox
  checkbox: '#E5E7EB',
  checkboxActive: '#3BB9FF',
  
  // Google button
  google: '#FFFFFF',
  googleBorder: '#E5E7EB',
  googleText: '#1F2937',
};

// FONTS - Product Sans
export const FONTS = {
  regular: 'ProductSans-Regular', // Will fallback to system font if not loaded
  medium: 'ProductSans-Medium',
  bold: 'ProductSans-Bold',
  // Fallback to system fonts
  system: 'System',
  systemBold: 'System',
};

export const FONT_SIZE = {
  xs: 12,
  sm: 14,
  base: 16,
  md: 16,
  lg: 18,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  title: 28,
  hero: 36,
};

export const FONT_WEIGHT = {
  regular: '400' as '400',
  medium: '500' as '500',
  semibold: '600' as '600',
  bold: '700' as '700',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  xxxl: 64,
};

export const BORDER_RADIUS = {
  xs: 2,
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  xxl: 20,
  full: 9999,
};
