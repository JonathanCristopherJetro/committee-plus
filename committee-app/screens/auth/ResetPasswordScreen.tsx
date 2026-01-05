import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, TouchableOpacity, Alert, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { Icon } from '../../components/common/Icon';
import { supabase } from '../../services/supabase';
import { COLORS, SPACING, FONT_SIZE, BORDER_RADIUS, FONT_WEIGHT, FONTS } from '../../constants/theme';
import { AuthStackParamList } from '../../navigation/types';

type ResetPasswordScreenNavigationProp = NativeStackNavigationProp<AuthStackParamList, 'ResetPassword'>;

export const ResetPasswordScreen = () => {
  const navigation = useNavigation<ResetPasswordScreenNavigationProp>();
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [activeTab, setActiveTab] = useState<'email' | 'phone'>('email'); // Tab state
  const [loading, setLoading] = useState(false);

  // Email validation function
  const isValidEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  // Phone validation function
  const isValidPhone = (phone: string) => {
    const phoneRegex = /^[0-9]{10,15}$/; // 10-15 digits
    return phoneRegex.test(phone.replace(/[\s\-\(\)]/g, '')); // Remove formatting
  };

  const handleResetPassword = async () => {
    if (activeTab === 'email') {
      // Validasi email
      if (!email.trim()) {
        Alert.alert('Error', 'Email harus diisi');
        return;
      }

      if (!isValidEmail(email.trim())) {
        Alert.alert('Error', 'Format email tidak valid. Contoh: user@example.com');
        return;
      }

      setLoading(true);
      
      try {
        console.log('Attempting to send reset password email to:', email.trim());
        
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
          redirectTo: 'committeeapp://reset-password',
        });

        if (error) {
          console.error('Reset password error:', error);
          Alert.alert('Reset Password Gagal', error.message);
          setLoading(false);
          return;
        }

        console.log('Reset password email sent successfully');
        
        Alert.alert(
          'Email Terkirim!',
          `Link reset password telah dikirim ke ${email.trim()}. Silakan cek email Anda.`,
          [{ text: 'OK', onPress: () => navigation.goBack() }]
        );
        
      } catch (err) {
        console.error('Unexpected error:', err);
        Alert.alert('Error', 'Terjadi kesalahan yang tidak terduga');
      } finally {
        setLoading(false);
      }
    } else {
      // Phone number reset (placeholder - belum fully implemented di Supabase)
      if (!phoneNumber.trim()) {
        Alert.alert('Error', 'Nomor telepon harus diisi');
        return;
      }

      if (!isValidPhone(phoneNumber.trim())) {
        Alert.alert('Error', 'Format nomor telepon tidak valid. Contoh: 08123456789');
        return;
      }

      Alert.alert(
        'Coming Soon',
        'Fitur reset password via SMS akan segera tersedia. Silakan gunakan email untuk saat ini.',
        [{ text: 'OK' }]
      );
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
          {/* Back Button */}
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Icon name="arrow-back" size={24} color={COLORS.textWhite} />
          </TouchableOpacity>

          {/* Logo and Title Section - Outside Card */}
          <View style={styles.headerSection}>
            <Text style={styles.title}>Reset Password</Text>
            <Text style={styles.subtitle}>
              Enter your email or your phone number{'\n'}we will send you verification code
            </Text>
          </View>

          {/* White Card with Form */}
          <View style={styles.card}>
            {/* Tab Switcher - Email / Phone Number */}
            <View style={styles.tabContainer}>
              <TouchableOpacity 
                style={[styles.tab, activeTab === 'email' && styles.activeTab]}
                onPress={() => setActiveTab('email')}
              >
                <Text style={[styles.tabText, activeTab === 'email' && styles.activeTabText]}>
                  Email
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.tab, activeTab === 'phone' && styles.activeTab]}
                onPress={() => setActiveTab('phone')}
              >
                <Text style={[styles.tabText, activeTab === 'phone' && styles.activeTabText]}>
                  Phone Number
                </Text>
              </TouchableOpacity>
            </View>

            {/* Conditional Input based on active tab */}
            <View style={styles.inputWrapper}>
              {activeTab === 'email' ? (
                <Input
                  placeholder="Enter email"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              ) : (
                <Input
                  placeholder="Enter phone number"
                  value={phoneNumber}
                  onChangeText={setPhoneNumber}
                  keyboardType="phone-pad"
                  autoCapitalize="none"
                />
              )}
            </View>

            <Button
              title="Send Code"
              onPress={handleResetPassword}
              loading={loading}
            />

            {/* Sign In Link */}
            <View style={styles.signinSection}>
              <Text style={styles.signinText}>Remember your password? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                <Text style={styles.signinLink}>Sign In</Text>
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
    backgroundColor: COLORS.backgroundSecondary,
  },
  blueSection: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '40%', // 40% blue for reset password
    overflow: 'hidden',
    zIndex: 0,
  },
  blueGradient: {
    flex: 1,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xl,
    paddingBottom: SPACING.xl,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  headerSection: {
    alignItems: 'center',
    marginTop: SPACING.xl,
    marginBottom: SPACING.xl,
  },
  logo: {
    width: 80,
    height: 80,
    marginBottom: SPACING.lg,
  },
  title: {
    fontSize: FONT_SIZE.xxxl,
    fontFamily: FONTS.bold,
    color: COLORS.textWhite,
    marginBottom: SPACING.sm,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textWhite,
    textAlign: 'center',
    opacity: 0.9,
    marginBottom: SPACING.md,
    paddingHorizontal: SPACING.md,
    lineHeight: 20,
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
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: COLORS.inputBg,
    borderRadius: 25,
    padding: 4,
    marginBottom: SPACING.lg,
  },
  tab: {
    flex: 1,
    paddingVertical: SPACING.sm + 2,
    paddingHorizontal: SPACING.md,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeTab: {
    backgroundColor: COLORS.card,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  tabText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
  },
  activeTabText: {
    fontFamily: FONTS.medium,
    color: COLORS.primary,
  },
  inputWrapper: {
    marginBottom: SPACING.lg,
  },
  signinSection: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: SPACING.md,
  },
  signinText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
  },
  signinLink: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.bold,
    color: COLORS.primary,
  },
});
