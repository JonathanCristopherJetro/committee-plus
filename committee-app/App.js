import React, { useState, useEffect } from 'react';
import { AppNavigator } from './navigation/AppNavigator';
import * as WebBrowser from 'expo-web-browser';
import { useFonts } from 'expo-font';
import * as ExpoSplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';

// Kompleksikan auth session untuk OAuth
WebBrowser.maybeCompleteAuthSession();

// Keep splash screen visible while we fetch resources
ExpoSplashScreen.preventAutoHideAsync();

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    'ProductSans-Regular': require('./assets/fonts/ProductSans-Regular.ttf'),
    'ProductSans-Medium': require('./assets/fonts/ProductSans-Medium.ttf'),
    'ProductSans-Bold': require('./assets/fonts/ProductSans-Bold.ttf'),
  });

  useEffect(() => {
    async function prepare() {
      if (fontsLoaded || fontError) {
        // Fonts are loaded or error occurred, hide the splash screen
        console.log('✅ Fonts loaded:', fontsLoaded);
        console.log('❌ Font error:', fontError);
        
        // Hide Expo splash screen
        await ExpoSplashScreen.hideAsync();
      }
    }
    
    prepare();
  }, [fontsLoaded, fontError]);

  // Wait for fonts to load before showing anything
  if (!fontsLoaded && !fontError) {
    return null;
  }

  // Show the main app navigator after fonts loaded
  return (
    <SafeAreaProvider>
      <AppNavigator />
    </SafeAreaProvider>
  );
}
