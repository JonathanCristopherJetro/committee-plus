import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Image,
  Dimensions,
} from 'react-native';
import { COLORS, FONTS, FONT_SIZE, SPACING } from '../constants/theme';

const { width, height } = Dimensions.get('window');

export const SplashScreen = ({ onFinish }: { onFinish: () => void }) => {
  useEffect(() => {
    // Simulate loading time or wait for resources
    const timer = setTimeout(() => {
      onFinish();
    }, 2000); // 2 seconds for demo, adjust as needed

    return () => clearTimeout(timer);
  }, [onFinish]);

  return (
    <View style={[styles.container, { backgroundColor: COLORS.primary }]}>
      <View style={styles.content}>
        {/* App Logo/Icon */}
        <View style={styles.logoContainer}>
          <Image
            source={require('../assets/images/logo-comittee++.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>

        {/* Loading Text */}
        <Text style={styles.loadingText}>Loading...</Text>

        {/* Spinner */}
        <ActivityIndicator
          size="large"
          color={COLORS.textWhite}
          style={styles.spinner}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
  },
  logoContainer: {
    marginBottom: SPACING.xxl,
  },
  logo: {
    width: width * 0.3,
    height: width * 0.3,
  },
  loadingText: {
    fontFamily: FONTS.medium,
    fontSize: FONT_SIZE.lg,
    color: COLORS.textWhite,
    marginBottom: SPACING.lg,
  },
  spinner: {
    marginBottom: SPACING.xl,
  },
});
