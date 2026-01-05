import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, TouchableOpacity, Alert, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { makeRedirectUri, useAuthRequest, useAutoDiscovery } from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { Icon } from '../../components/common/Icon';
import { GoogleLogo } from '../../components/common/GoogleLogo';
import { supabase } from '../../services/supabase';
import { COLORS, SPACING, FONT_SIZE, BORDER_RADIUS, FONT_WEIGHT, FONTS } from '../../constants/theme';
import { AuthStackParamList } from '../../navigation/types';

type LoginScreenNavigationProp = NativeStackNavigationProp<AuthStackParamList, 'Login'>;

export const LoginScreen = () => {
  const navigation = useNavigation<LoginScreenNavigationProp>();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [oAuthPolling, setOAuthPolling] = useState<NodeJS.Timeout | null>(null);

  // Cleanup polling when component unmounts
  useEffect(() => {
    return () => {
      if (oAuthPolling) {
        clearInterval(oAuthPolling);
      }
    };
  }, [oAuthPolling]);

  // Polling function to check OAuth completion
  const startOAuthPolling = () => {
    console.log('🔄 Starting OAuth polling (3s intervals, 30s timeout)...');

    const pollingInterval = setInterval(async () => {
      try {
        const { data: session, error } = await supabase.auth.getSession();

        if (error) {
          console.log('Polling error:', error.message);
          return;
        }

        if (session?.session) {
          console.log('🎉 OAuth completed! User:', session.session.user.email);

          // Clear polling
          clearInterval(pollingInterval);
          setOAuthPolling(null);
          setGoogleLoading(false);

          // Show success and navigation will auto-trigger from AppNavigator
          Alert.alert('Login Berhasil!', `Selamat datang ${session.session.user.email}!`);
          return;
        }

        console.log('⏳ Polling check: no auth session yet...');
      } catch (err) {
        console.log('Polling check failed:', err);
      }
    }, 3000); // Check every 3 seconds

    // Set global polling state
    setOAuthPolling(pollingInterval);

    // Auto-stop polling after 30 seconds (10 checks)
    setTimeout(() => {
      if (pollingInterval) {
        clearInterval(pollingInterval);
        setOAuthPolling(null);
        setGoogleLoading(false);

        console.log('⏰ OAuth polling timeout - user may need to refresh manually');
        Alert.alert(
          'OAuth Timeout',
          'Login Google tidak selesai dalam 30 detik. Coba refresh app atau login ulang.',
          [
            { text: 'OK' },
            {
              text: 'Try Again',
              onPress: () => handleGoogleLogin() // Retry if polling failed
            }
          ]
        );
      }
    }, 30000);
  };

  // Email validation function
  const isValidEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleLogin = async () => {
    // Validasi input kosong
    if (!email.trim()) {
      Alert.alert('Error', 'Email harus diisi');
      return;
    }

    // Validasi format email
    if (!isValidEmail(email.trim())) {
      Alert.alert('Error', 'Format email tidak valid. Contoh: user@example.com');
      return;
    }

    if (!password) {
      Alert.alert('Error', 'Password harus diisi');
      return;
    }

    setLoading(true);
    
    try {
      console.log('Attempting to login with email:', email.trim());
      
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password: password,
      });

      if (error) {
        console.error('Login error:', error);
        
        // Pesan error yang lebih user-friendly
        let errorMessage = error.message;
        if (error.message.includes('Invalid login credentials')) {
          errorMessage = 'Email atau password salah. Silakan coba lagi.';
        } else if (error.message.includes('Email not confirmed')) {
          errorMessage = 'Email belum diverifikasi. Silakan cek email Anda.';
        }
        
        Alert.alert('Login Gagal', errorMessage);
        setLoading(false);
        return;
      }

      console.log('Login successful:', data);
      // Navigation akan otomatis di-handle oleh AppNavigator karena auth state berubah
      
    } catch (err) {
      console.error('Unexpected error:', err);
      Alert.alert('Error', 'Terjadi kesalahan yang tidak terduga');
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      console.log('Starting Google login...');

      // Force use custom scheme for mobile testing
      const redirectUri = 'committeeapp://auth/callback';

      console.log('Redirect URI:', redirectUri);

      // Force set google loading state
      setGoogleLoading(true);

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: redirectUri,
          skipBrowserRedirect: false, // Gunakan browser redirect
        },
      });

      if (error) {
        console.error('Google login error:', error);
        Alert.alert('Login Gagal', `Error: ${error.message}\n\nPastikan Google OAuth Provider sudah diaktifkan di Supabase Dashboard.`);
        return;
      }

      if (data?.url) {
        console.log('OAuth URL generated:', data.url);

        // START POLLING immediately before opening browser
        startOAuthPolling();

        try {
          // RE-ENABLE auto browser opening for automatic flow
          await WebBrowser.openBrowserAsync(data.url, {
            dismissButtonStyle: 'cancel',
            presentationStyle: WebBrowser.WebBrowserPresentationStyle.FORM_SHEET,
          });

          console.log('Browser opened successfully for OAuth');
        } catch (browserError) {
          console.error('Browser open failed:', browserError);
          Alert.alert('Browser Error', 'Could not open browser. Please check OAuth URL manually.');

          // Fallback to manual URL in alert
          Alert.alert(
            'OAuth URL (Manual)',
            `Copy this URL manually:\n\n${data.url}`,
            [{ text: 'OK' }]
          );
        }

      } else {
        Alert.alert('Error', 'Gagal membuat URL autentikasi Google');
      }

    } catch (err) {
      console.error('Unexpected Google login error:', err);
      Alert.alert('Error', `Terjadi kesalahan: ${err?.message || 'Unknown error'}`);
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <View style={styles.mainContainer}>
      {/* Top Half - Blue Background with Rounded Bottom */}
      <View style={styles.blueSection}>
        <LinearGradient
          colors={[COLORS.backgroundGradientStart, COLORS.backgroundGradientEnd]}
          style={styles.blueGradient}
        />
      </View>
      
      <KeyboardAvoidingView 
        style={styles.container} 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Logo and Title Section - On Blue Background */}
          <View style={styles.headerSection}>
            <Image
              source={require('../../assets/images/logo-committee+.png')}
              style={styles.logo}
              resizeMode="contain"
              tintColor={COLORS.textWhite}
            />
            <Text style={styles.title}>Sign in to your Account</Text>
            <Text style={styles.subtitle}>Enter your email and password to log in</Text>
          </View>

          {/* White Card with Form */}
          <View style={styles.card}>
            {/* Email Input */}
            <View style={styles.inputWrapper}>
              <Input
                placeholder="Email"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            {/* Password Input */}
            <View style={styles.inputWrapper}>
              <Input
                placeholder="password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />
            </View>

            {/* Remember Me and Forgot Password Row */}
            <View style={styles.rememberRow}>
              <TouchableOpacity 
                style={styles.rememberContainer}
                onPress={() => setRememberMe(!rememberMe)}
              >
                <View style={[styles.checkbox, rememberMe && styles.checkboxChecked]}>
                  {rememberMe && <Icon name="check" size={14} color={COLORS.textWhite} />}
                </View>
                <Text style={styles.rememberText}>Remember me</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                onPress={() => navigation.navigate('ResetPassword')}
              >
                <Text style={styles.forgotPasswordText}>Forgot password?</Text>
              </TouchableOpacity>
            </View>

            {/* Login Button */}
            <Button
              title="Login"
              onPress={handleLogin}
              loading={loading}
            />

            {/* Divider */}
            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>Or login with</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* Google Sign In Button */}
            <TouchableOpacity 
              style={styles.googleButton}
              onPress={handleGoogleLogin}
              disabled={googleLoading}
            >
              <GoogleLogo size={20} />
              <Text style={styles.googleButtonText}>
                {googleLoading ? 'Signing in...' : 'Continue with Google'}
              </Text>
            </TouchableOpacity>

            {/* Sign Up Link */}
            <View style={styles.signupSection}>
              <Text style={styles.signupText}>Don't have an account? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Register')}>
                <Text style={styles.signupLink}>Sign Up</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: COLORS.backgroundSecondary, // White background for bottom half
  },
  blueSection: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '40%', // 40% blue, 60% white
    overflow: 'hidden',
    zIndex: 0,
  },
  blueGradient: {
    flex: 1,
    borderBottomLeftRadius: 40, // Rounded bottom corners
    borderBottomRightRadius: 40,
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xxl,
    paddingBottom: SPACING.xl,
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  logo: {
    width: 160,
    height: 160,
    marginBottom: SPACING.md,
  },
  title: {
    fontSize: FONT_SIZE.xxl,
    fontFamily: FONTS.bold,
    color: COLORS.textWhite,
    marginBottom: SPACING.xs,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textWhite,
    textAlign: 'center',
    opacity: 0.9,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: BORDER_RADIUS.xxl,
    padding: SPACING.xl,
    shadowColor: COLORS.cardShadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  inputWrapper: {
    marginBottom: SPACING.md,
  },
  rememberRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  rememberContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: COLORS.checkbox,
    marginRight: SPACING.xs,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: COLORS.checkboxActive,
    borderColor: COLORS.checkboxActive,
  },
  rememberText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
  },
  forgotPasswordText: {
    color: COLORS.primary,
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: SPACING.lg,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.border,
  },
  dividerText: {
    marginHorizontal: SPACING.md,
    color: COLORS.textSecondary,
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.google,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: 25, // Fully rounded google button
    borderWidth: 1,
    borderColor: COLORS.googleBorder,
    marginBottom: SPACING.md,
  },
  googleButtonText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.medium,
    color: COLORS.googleText,
    marginLeft: SPACING.sm,
  },
  signupSection: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: SPACING.xs,
  },
  signupText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
  },
  signupLink: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.bold,
    color: COLORS.primary,
  },
});
