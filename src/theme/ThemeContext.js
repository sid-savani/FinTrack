import React, { createContext, useContext, useEffect, useState } from 'react';
import { Appearance, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { darkTheme, getShadows, lightTheme, radii, spacing } from './theme';

const THEME_STORAGE_KEY = '@fintrack_theme_mode';

const ThemeContext = createContext();

export function ThemeProvider({ children }) {
  const hookColorScheme = useColorScheme();
  const [systemScheme, setSystemScheme] = useState(Appearance.getColorScheme() || 'light');
  const [themeMode, setThemeModeState] = useState('system');
  const [isLoaded, setIsLoaded] = useState(false);

  // Sync hook color scheme when updated by React Native
  useEffect(() => {
    if (hookColorScheme) {
      setSystemScheme(hookColorScheme);
    }
  }, [hookColorScheme]);

  // Listen for live system appearance changes (e.g. Android notification shade toggle)
  useEffect(() => {
    const subscription = Appearance.addChangeListener(({ colorScheme }) => {
      if (colorScheme) {
        setSystemScheme(colorScheme);
      }
    });

    return () => {
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then((savedMode) => {
        if (isMounted && savedMode && ['light', 'dark', 'system'].includes(savedMode)) {
          setThemeModeState(savedMode);
        }
      })
      .catch((err) => {
        console.error('[ThemeContext] Error restoring theme mode:', err);
      })
      .finally(() => {
        if (isMounted) setIsLoaded(true);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const setThemeMode = async (newMode) => {
    if (!['light', 'dark', 'system'].includes(newMode)) return;
    setThemeModeState(newMode);
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, newMode);
    } catch (err) {
      console.error('[ThemeContext] Error saving theme mode:', err);
    }
  };

  const currentAppearance = Appearance.getColorScheme();
  const activeSystemScheme = (hookColorScheme === 'dark' || hookColorScheme === 'light') 
    ? hookColorScheme 
    : (systemScheme === 'dark' || systemScheme === 'light')
      ? systemScheme
      : (currentAppearance === 'dark' || currentAppearance === 'light')
        ? currentAppearance
        : 'light';

  const effectiveScheme =
    themeMode === 'system'
      ? activeSystemScheme === 'dark'
        ? 'dark'
        : 'light'
      : themeMode;

  const isDark = effectiveScheme === 'dark';
  const colors = isDark ? darkTheme : lightTheme;
  const shadows = getShadows(colors);

  const theme = {
    colors,
    spacing,
    radii,
    shadows,
    isDark,
    themeMode,
  };

  const value = {
    colors,
    theme,
    currentTheme: theme,
    themeMode,
    setThemeMode,
    isDark,
    isLoaded,
  };

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    return {
      colors: lightTheme,
      theme: { colors: lightTheme, spacing, radii, shadows: getShadows(lightTheme), isDark: false, themeMode: 'light' },
      currentTheme: { colors: lightTheme, spacing, radii, shadows: getShadows(lightTheme), isDark: false, themeMode: 'light' },
      themeMode: 'light',
      setThemeMode: () => {},
      isDark: false,
      isLoaded: true,
    };
  }
  return context;
}
