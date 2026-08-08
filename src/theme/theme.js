export const lightTheme = {
  background: '#F3F7F4',
  surface: '#FFFFFF',
  surfaceMuted: '#EAF5EF',
  elevatedSurface: '#FFFFFF',
  mintBorder: '#CBEADF',
  blueSoft: '#EFF6FF',
  blueBorder: '#DBEAFE',
  amberSoft: '#FEF9C3',
  amberBorder: '#FDE68A',
  redSoft: '#FEF2F2',
  redBorder: '#FCA5A5',
  primary: '#10B981',
  primaryDark: '#0F766E',
  navy: '#102A43',
  text: '#132238',
  textMuted: '#61738A',
  border: '#DDE8E2',
  blue: '#3B82F6',
  red: '#EF7185',
  amber: '#FBBF24',
  successSoft: '#DDF7EA',
  shadow: '#0B1F33',
};

export const darkTheme = {
  background: '#0F1720',
  surface: '#18232F',
  surfaceMuted: '#142622',
  elevatedSurface: '#213040',
  mintBorder: '#1E3A33',
  blueSoft: '#17253D',
  blueBorder: '#1E3A5F',
  amberSoft: '#332815',
  amberBorder: '#5C481A',
  redSoft: '#3D1B1E',
  redBorder: '#6E2A30',
  primary: '#10B981',
  primaryDark: '#34D399',
  navy: '#F8FAFC',
  text: '#F8FAFC',
  textMuted: '#A8B5C3',
  border: '#263545',
  blue: '#60A5FA',
  red: '#F87171',
  amber: '#FBBF24',
  successSoft: '#13382C',
  shadow: '#000000',
};

// Default fallback export
export const colors = lightTheme;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const radii = {
  sm: 10,
  md: 16,
  lg: 22,
};

export const getShadows = (themeColors = lightTheme) => ({
  card: {
    shadowColor: themeColors.shadow,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: themeColors.shadow === '#000000' ? 0.35 : 0.08,
    shadowRadius: 18,
    elevation: 3,
  },
});

export const shadows = getShadows(lightTheme);
