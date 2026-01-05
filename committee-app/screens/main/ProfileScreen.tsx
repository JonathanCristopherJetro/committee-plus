import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Alert, Image, TouchableOpacity, TextInput, Modal, ActivityIndicator, Switch, Animated } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../navigation/types';

import { supabase } from '../../services/supabase';
import { COLORS, FONT_SIZE, FONTS, SPACING } from '../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { getCurrentUserProfile, saveProfileChanges } from '../../services/profileService';

import { useTheme } from '../../navigation/AppNavigator';

export const ProfileScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const insets = useSafeAreaInsets();
  const safeAreaTop = Math.max(insets.top, 0);
  const { isDark, toggleDarkMode, palette } = useTheme();
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [editVisible, setEditVisible] = useState(false);
  const [fullName, setFullName] = useState('');
  // Hapus nomor telepon dari form sesuai permintaan
  const [avatarUri, setAvatarUri] = useState<string | undefined>(undefined);
  const [saving, setSaving] = useState(false);

  const fadeAnim = useState(new Animated.Value(1))[0];

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);
      const p = await getCurrentUserProfile();
      setProfile(p);
    };
    init();
  }, []);

  const openEdit = () => {
    setFullName(profile?.full_name || '');
    // Nomor telepon dihapus dari form
    setAvatarUri(undefined);
    setEditVisible(true);
  };

  const chooseAvatar = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission required', 'Izinkan akses galeri untuk mengubah foto profil');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.8 });
    if (!result.canceled && result.assets && result.assets.length > 0) {
      setAvatarUri(result.assets[0].uri);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const updated = await saveProfileChanges({ full_name: fullName, avatarUri });
      setProfile(updated);
      setEditVisible(false);
      Alert.alert('Sukses', 'Profil berhasil diperbarui');
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Gagal menyimpan profil');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    Alert.alert('Konfirmasi', 'Batalkan perubahan?', [
      { text: 'Tidak' },
      { text: 'Ya', style: 'destructive', onPress: () => {
        setAvatarUri(undefined);
        setFullName(profile?.full_name || '');
        setEditVisible(false);
      } },
    ]);
  };

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) {
      Alert.alert('Error', error.message);
    }
  };



  const handleMenuPress = (id: string) => {
    switch (id) {
      case 'history':
        navigation.navigate('History');
        break;
      case 'help':
        navigation.navigate('HelpCenter');
        break;
      case 'rate':
        Alert.alert('Rate the App', 'Thank you for using our app! Rating feature coming soon.');
        break;
      default:
        break;
    }
  };

  const menuItems = [
    {
      id: 'history',
      icon: 'time-outline',
      title: 'History',
      color: COLORS.primary, // Changed from red/danger to primary blue
    },
    {
      id: 'help',
      icon: 'help-circle',
      title: 'Help Center',
      color: COLORS.primary, // Changed from red/danger to primary blue
    },
    {
      id: 'rate',
      icon: 'star',
      title: 'Rate the App',
      color: COLORS.primary, // Changed from red/danger to primary blue
    },
  ];

  const renderMenuItem = (item: any) => (
    <TouchableOpacity key={item.id} style={[styles.menuItem, { borderBottomColor: palette.border }]} activeOpacity={0.85} onPress={() => handleMenuPress(item.id)}>
      <View style={styles.menuIconContainer}>
        <Ionicons name={item.icon} size={24} color={item.color} />
      </View>
      <Text style={[styles.menuText, { color: palette.text }]}>{item.title}</Text>
      <Ionicons name="chevron-forward" size={24} color={palette.textSecondary} />
    </TouchableOpacity>
  );

  const isGoogleDefault = !!profile?.avatar_url && profile.avatar_url.includes('googleusercontent');
  const displayAvatar = avatarUri || (!isGoogleDefault && profile?.avatar_url) || undefined;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: palette.backgroundSecondary }]}>
      <StatusBar style={isDark ? "light" : "dark"} backgroundColor={isDark ? palette.bottomBar : COLORS.primary} />
      <View style={[styles.header, { backgroundColor: isDark ? palette.bottomBar : COLORS.primary }]}>
        <Text style={[styles.headerTitle, { color: COLORS.textWhite }]}>Profile</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity style={[styles.headerButton, { backgroundColor: isDark ? 'rgba(255,255,255,0.15)' : COLORS.textWhite + '20' }]} onPress={toggleDarkMode}>
            <Ionicons name={isDark ? 'moon' : 'sunny'} size={22} color={COLORS.textWhite} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={{ alignItems: 'center', marginTop: SPACING.lg }}>
        <View style={styles.avatarContainer}>
          {displayAvatar ? (
            <Image source={{ uri: displayAvatar }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatarPlaceholder, { backgroundColor: palette.backgroundSecondary, borderColor: palette.border }]}>
              <Ionicons name="person" size={40} color={palette.textSecondary} />
            </View>
          )}

        </View>
        <Text style={[styles.name, { color: palette.text }]}>{profile?.full_name || 'User'}</Text>
        <Text style={[styles.email, { color: palette.textSecondary }]}>{user?.email || ''}</Text>
        <TouchableOpacity style={[styles.editButton, { backgroundColor: COLORS.primary }]} onPress={openEdit}>
          <Text style={[styles.editButtonText, { color: COLORS.textWhite }]}>Edit Profile</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={editVisible} transparent animationType="fade" onRequestClose={handleCancel}>
        <View style={[styles.modalOverlay, isDark && { backgroundColor: 'rgba(0,0,0,0.6)' }]}>
          <View style={[styles.modalContent, { backgroundColor: palette.backgroundSecondary }]}>
            <View style={styles.avatarContainer}>
              {avatarUri || displayAvatar ? (
                <Image source={{ uri: avatarUri || displayAvatar }} style={styles.avatar} />
              ) : (
                <View style={[styles.avatarPlaceholder, { backgroundColor: palette.backgroundSecondary, borderColor: palette.border }]}>
                  <Ionicons name="person" size={40} color={palette.textSecondary} />
                </View>
              )}
              <TouchableOpacity style={[styles.cameraButton, { backgroundColor: COLORS.primary, borderColor: palette.backgroundSecondary }]} onPress={chooseAvatar}>
                <Ionicons name="camera" size={18} color={COLORS.textWhite} />
              </TouchableOpacity>
            </View>
            <TextInput
              style={[styles.input, { backgroundColor: palette.backgroundSecondary, color: palette.text, borderColor: palette.border, borderWidth: 1 }]}
              placeholder="Full Name"
              placeholderTextColor={palette.textSecondary}
              value={fullName}
              onChangeText={setFullName}
            />
            <View style={styles.actionRow}>
              <TouchableOpacity style={[styles.cancelBtn, { borderColor: palette.textSecondary }]} onPress={handleCancel}>
                <Text style={[styles.cancelText, { color: palette.text }]}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.saveBtn, { backgroundColor: COLORS.primary }]} onPress={handleSave} disabled={saving}>
                {saving ? (
                  <ActivityIndicator color={COLORS.textWhite} />
                ) : (
                  <Text style={[styles.saveText, { color: COLORS.textWhite }]}>Simpan</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <View style={[styles.menuContainer, { backgroundColor: palette.backgroundSecondary }]}>
        {menuItems.map(renderMenuItem)}
        <TouchableOpacity
          style={[styles.logoutButton, { backgroundColor: palette.backgroundSecondary }]}
          onPress={handleLogout}
        >
          <View style={[styles.menuIconContainer, { backgroundColor: palette.backgroundSecondary, borderRadius: 20 }]}>
            <Ionicons name="log-out" size={24} color={COLORS.primary} />
          </View>
          <Text style={[styles.menuText, { color: palette.text }]}>Logout</Text>
          <Ionicons name="chevron-forward" size={24} color={palette.textSecondary} />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    // backgroundColor will be set dynamically
  },
  header: {
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xs,
    paddingTop: SPACING.md,
    alignItems: 'center',
    borderBottomWidth: 0,
    zIndex: 10,
    elevation: 10,
  },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  headerButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22, backgroundColor: COLORS.textWhite + '20' },
  headerTitle: {
    fontSize: FONT_SIZE.xl,
    fontFamily: FONTS.bold,
    color: COLORS.textWhite,
  },

  contentCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contentTitle: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  darkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '90%',
    marginBottom: SPACING.md,
  },
  darkLabel: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.medium,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: SPACING.lg,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: COLORS.primary,
  },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: COLORS.border,
    backgroundColor: '#E5E7EB',
  },
  cameraButton: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.primary,
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: COLORS.backgroundSecondary,
  },
  name: {
    fontSize: FONT_SIZE.xl,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  email: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
  },
  editButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.sm,
    borderRadius: 25,
  },
  editButtonText: {
    color: COLORS.backgroundSecondary,
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.medium,
  },
  menuContainer: {
    paddingHorizontal: SPACING.lg,
    marginTop: SPACING.lg,
    paddingBottom: SPACING.xl * 3,
  },
  rateCard: {
    marginBottom: SPACING.md,
  },
  premiumCard: {
    marginBottom: SPACING.md,
  },
  gradientCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderRadius: 16,
  },
  gradientText: {
    flex: 1,
    marginHorizontal: SPACING.md,
    color: COLORS.textWhite,
    fontFamily: FONTS.bold,
    fontSize: FONT_SIZE.base,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  menuIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.backgroundSecondary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  menuText: {
    flex: 1,
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.medium,
    color: COLORS.text,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    marginTop: SPACING.xs,
    marginBottom: SPACING.md,
  },

  input: {
    width: '100%',
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: 12,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.regular,
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    backgroundColor: COLORS.textWhite,
    borderRadius: 16,
    padding: SPACING.lg,
    alignItems: 'center',
    zIndex: 2,
    elevation: 2,
  },
  actionRow: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginTop: SPACING.md,
  },
  saveBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: 16,
  },
  cancelBtn: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: COLORS.textSecondary,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: 16,
  },
  saveText: {
    color: COLORS.textWhite,
    fontFamily: FONTS.medium,
  },
  cancelText: {
    color: COLORS.text,
    fontFamily: FONTS.medium,
  },
  keepPhotoText: {
    marginTop: SPACING.xs,
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    textAlign: 'center',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: 12,
    padding: 4,
    marginTop: SPACING.lg,
    marginBottom: SPACING.md,
  },
  tabButton: {
    flex: 1,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
    borderRadius: 8,
  },
  activeTab: {
    backgroundColor: COLORS.textWhite,
  },
  tabText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.medium,
    color: COLORS.textSecondary,
  },
  activeTabText: {
    color: COLORS.primary,
    fontFamily: FONTS.bold,
  },
  historySection: {
    paddingVertical: SPACING.md,
  },
  historyTitle: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    marginBottom: SPACING.xs,
  },
  historyEmpty: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.regular,
  },
});
