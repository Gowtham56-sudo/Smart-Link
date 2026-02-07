// This file centralizes the color palette for the application,
// making it easy to manage themes and maintain consistency.

const primary = '#3b82f6'; // primary-500
const primaryDark = '#60a5fa'; // primary-400

export const Colors = {
  light: {
    text: '#1f2937', // slate-800
    textSecondary: '#64748b', // slate-500
    background: '#f8fafc', // slate-50
    card: '#ffffff',
    primary: primary,
    border: '#e2e8f0', // slate-200
    switchBackground: '#cbd5e1' // slate-300
  },
  dark: {
    text: '#e2e8f0', // slate-200
    textSecondary: '#94a3b8', // slate-400
    background: '#0f172a', // slate-900
    card: '#1e293b', // slate-800 / 950
    primary: primaryDark,
    border: '#334155', // slate-700
    switchBackground: '#475569' // slate-600
  },
};
