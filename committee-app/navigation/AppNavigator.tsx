import React, { useEffect, useState, createContext, useContext } from 'react';
import { NavigationContainer, DarkTheme as NavDarkTheme, DefaultTheme as NavDefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootStackParamList } from './types';
import { AuthNavigator } from './AuthNavigator';
import { MainNavigator } from './MainNavigator';
import { SplashScreen } from '../screens/SplashScreen';
import { OnboardingScreen } from '../screens/OnboardingScreen';
import { supabase } from '../services/supabase';
import { checkOnboardingStatus } from '../utils/onboarding';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { COLORS } from '../constants/theme';

// Theme Context
export const ThemeContext = createContext<{ isDark: boolean; toggleDarkMode: () => void; palette: any }>({
  isDark: false,
  toggleDarkMode: () => {},
  palette: {},
});

export const useTheme = () => useContext(ThemeContext);

const Stack = createNativeStackNavigator<RootStackParamList>();

type AppState = 'loading' | 'onboarding' | 'auth' | 'main';

export const AppNavigator = () => {
  const [appState, setAppState] = useState<AppState>('loading');
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [isDark, setIsDark] = useState<boolean>(false);

  // Theme palette definition
  const DARK = {
    backgroundPrimary: '#0F172A',
    backgroundSecondary: '#0F172A',
    text: '#F8FAFC',
    textSecondary: '#CBD5E1',
    textWhite: '#FFFFFF',
    border: '#334155',
    primary: COLORS.primary,
    danger: COLORS.danger,
    // Berbagai warna dark untuk card yang berbeda
    card: '#111827',
    cardSecondary: '#1E293B',
    cardTertiary: '#334155',
    backgroundCard: '#1E293B',
    extraBlue: '#1E293B', // Lebih gelap dari primary background
    navbar: '#0F172A',
    bottomBar: '#0F172A',
  };
  const LIGHT = {
    backgroundPrimary: COLORS.backgroundSecondary,
    backgroundSecondary: COLORS.backgroundSecondary,
    text: COLORS.text,
    textSecondary: COLORS.textSecondary,
    textWhite: COLORS.textWhite,
    border: COLORS.border,
    primary: COLORS.primary,
    danger: COLORS.danger,
    // Light variants tetap sama
    card: COLORS.card,
    cardSecondary: COLORS.card,
    cardTertiary: COLORS.card,
    backgroundCard: COLORS.cardbg,
    extraBlue: COLORS.primary, // Tetap biru di light mode
    navbar: COLORS.backgroundSecondary,
    bottomBar: '#FFFFFF',
  };

  const palette = isDark ? DARK : LIGHT;

  const toggleDarkMode = async () => {
    const newIsDark = !isDark;
    setIsDark(newIsDark);
    await AsyncStorage.setItem('theme_preference', newIsDark ? 'dark' : 'light');
  };

  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    try {
      const pref = await AsyncStorage.getItem('theme_preference');
      setIsDark(pref === 'dark');

      // Check authentication status first
      const { data: { session } } = await supabase.auth.getSession();
      const hasSession = !!session;

      console.log('🔍 [APP INIT] Session status:', hasSession ? 'Authenticated' : 'Not authenticated');

      // If user is authenticated, skip onboarding and go straight to main
      if (hasSession) {
        console.log('✅ [APP INIT] User authenticated, navigating to main app');
        setIsAuthenticated(true);
        setAppState('main');
        return;
      }

      // If not authenticated, check if onboarding is completed
      const onboardingCompleted = await checkOnboardingStatus();
      console.log('🔍 [APP INIT] Onboarding completed:', onboardingCompleted);

      if (!onboardingCompleted) {
        console.log('📱 [APP INIT] Showing onboarding screen');
        setAppState('onboarding');
        setIsAuthenticated(false);
      } else {
        console.log('🔐 [APP INIT] Showing auth screen');
        setAppState('auth');
        setIsAuthenticated(false);
      }
    } catch (error) {
      console.error('❌ [APP INIT] Error initializing app:', error);
      // Fallback to auth flow
      setIsAuthenticated(false);
      setAppState('auth');
    }
  };

  const handleOnboardingComplete = () => {
    console.log('✅ [ONBOARDING] Onboarding completed, navigating to auth');
    setAppState('auth');
    setIsAuthenticated(false);
  };

  useEffect(() => {
    (globalThis as any).__setAppTheme = async (value: boolean) => {
      setIsDark(value);
      await AsyncStorage.setItem('theme_preference', value ? 'dark' : 'light');
    };
  }, []);

  const DarkTheme = {
    ...NavDarkTheme,
    colors: {
      ...NavDarkTheme.colors,
      background: DARK.backgroundSecondary,
      text: DARK.text,
      border: DARK.border,
      primary: COLORS.primary,
      card: DARK.card,
    },
  };
  const LightTheme = {
    ...NavDefaultTheme,
    colors: {
      ...NavDefaultTheme.colors,
      background: LIGHT.backgroundSecondary,
      text: LIGHT.text,
      border: LIGHT.border,
      primary: COLORS.primary,
      card: LIGHT.card,
    },
  };

  useEffect(() => {
    if (appState === 'auth' || appState === 'main') {
      const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
        console.log('🔄 [AUTH STATE] Auth state changed:', {
          event,
          userEmail: session?.user?.email || 'none',
          hasSession: !!session,
        });

        setIsAuthenticated(!!session);
        setAppState(!!session ? 'main' : 'auth');
      });

      return () => authListener?.subscription.unsubscribe();
    }
  }, [appState]);

  const renderCurrentScreen = () => {
    switch (appState) {
      case 'loading':
        return <SplashScreen onFinish={() => setAppState('auth')} />;
      case 'onboarding':
        return <OnboardingScreen onComplete={handleOnboardingComplete} />;
      default:
        return (
          <NavigationContainer theme={isDark ? DarkTheme : LightTheme}>
            <Stack.Navigator screenOptions={{ headerShown: false }}>
              {isAuthenticated ? (
                <Stack.Screen name="Main" component={MainNavigator} />
              ) : (
                <Stack.Screen name="Auth" component={AuthNavigator} />
              )}
            </Stack.Navigator>
          </NavigationContainer>
        );
    }
  };

  return (
    <ThemeContext.Provider value={{ isDark, toggleDarkMode, palette }}>
      {renderCurrentScreen()}
    </ThemeContext.Provider>
  );
};
