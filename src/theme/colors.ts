export const colors = {
    // Instagram gradient colors
    primary: '#833AB4',
    secondary: '#E1306C',
    tertiary: '#FD1D1D',
    orange: '#F77737',
    yellow: '#FCAF45',

    // UI colors
    background: '#FAFAFA',
    cardBackground: '#FFFFFF',
    text: '#262626',
    textSecondary: '#8E8E8E',
    textLight: '#8E8E8E',
    border: '#DBDBDB',

    // Dark theme
    darkBackground: '#000000',
    darkCard: '#1A1A1A',
    darkText: '#FFFFFF',
    darkTextSecondary: '#A8A8A8',

    // Water Glass theme
    glassBackground: '#050510',
    glassCard: 'rgba(255, 255, 255, 0.05)',
    glassBorder: 'rgba(255, 255, 255, 0.2)',
    glassHighlight: 'rgba(255, 255, 255, 0.3)',
    glassText: '#FFFFFF',
    glassTextSecondary: 'rgba(255, 255, 255, 0.7)',
    glassOverlay1: 'rgba(131, 58, 180, 0.4)', // Instagram Purple
    glassOverlay2: 'rgba(225, 48, 108, 0.3)', // Instagram Pink
    glassOverlay3: 'rgba(56, 151, 240, 0.2)', // Instagram Blue

    // Chart colors
    chartPrimary: '#833AB4',
    chartSecondary: '#E1306C',
    chartTertiary: '#F77737',
    chartQuaternary: '#3897F0',

    // Status colors
    success: '#00C851',
    warning: '#FFBB33',
    error: '#FF4444',
    info: '#33B5E5',

    // Gradients (arrays for LinearGradient)
    instagramGradient: ['#833AB4', '#C13584', '#E1306C', '#FD1D1D', '#F77737'] as const,
    purplePinkGradient: ['#833AB4', '#E1306C'] as const,
    blueGradient: ['#4C63D2', '#3897F0'] as const,
    greenGradient: ['#56AB2F', '#A8E063'] as const,
};

export type Colors = typeof colors;
