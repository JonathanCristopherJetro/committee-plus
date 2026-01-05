import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../services/supabase';
import { ImagePickerComponent } from '../../components/common/ImagePicker';
import { COLORS, FONT_SIZE, SPACING, BORDER_RADIUS, FONTS } from '../../constants/theme';

type RootStackParamList = {
  EditEventImages: {
    eventId: string;
    eventName: string;
    currentLogo?: string;
    currentBanner?: string;
    onImagesUpdated?: (logo: string, banner: string) => void;
  };
};

type EditEventImagesRouteProp = RouteProp<RootStackParamList, 'EditEventImages'>;

export const EditEventImagesScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute<EditEventImagesRouteProp>();
  const { eventId, eventName, currentLogo, currentBanner, onImagesUpdated } = route.params;

  const [loading, setLoading] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string | undefined>(currentLogo);
  const [bannerUrl, setBannerUrl] = useState<string | undefined>(currentBanner);

  useEffect(() => {
    navigation.setOptions({
      title: 'Edit Event Images',
      headerRight: () => (
        <TouchableOpacity
          onPress={handleSave}
          disabled={loading}
          style={styles.headerButton}
        >
          {loading ? (
            <ActivityIndicator size="small" color={COLORS.primary} />
          ) : (
            <Text style={styles.headerButtonText}>Save</Text>
          )}
        </TouchableOpacity>
      ),
    });
  }, [logoUrl, bannerUrl, loading]);

  const handleLogoSelected = (url: string) => {
    setLogoUrl(url);
  };

  const handleBannerSelected = (url: string) => {
    setBannerUrl(url);
  };

  const handleSave = async () => {
    try {
      setLoading(true);

      const updates: { logo_url?: string; banner_url?: string } = {};

      // Only update if changed
      if (logoUrl !== currentLogo) {
        updates.logo_url = logoUrl || null;
      }
      if (bannerUrl !== currentBanner) {
        updates.banner_url = bannerUrl || null;
      }

      // If no changes, just go back
      if (Object.keys(updates).length === 0) {
        navigation.goBack();
        return;
      }

      const { error } = await supabase
        .from('events')
        .update(updates)
        .eq('id', eventId);

      if (error) throw error;

      // Notify parent component if callback provided
      if (onImagesUpdated) {
        onImagesUpdated(logoUrl || '', bannerUrl || '');
      }

      Alert.alert('Success', 'Event images updated successfully!');
      navigation.goBack();

    } catch (error: any) {
      console.error('Error updating event images:', error);
      Alert.alert('Error', `Failed to update images: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    Alert.alert(
      'Reset Images',
      'Are you sure you want to reset both logo and banner?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: () => {
            setLogoUrl(undefined);
            setBannerUrl(undefined);
          }
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* HEADER SECTION */}
        <View style={styles.header}>
          <Text style={styles.eventName}>{eventName}</Text>
          <Text style={styles.subtitle}>Customize event logo and banner</Text>
        </View>

        {/* LOGO SECTION */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="shield-checkmark" size={24} color={COLORS.primary} />
            <Text style={styles.sectionTitle}>Event Logo</Text>
          </View>
          <Text style={styles.sectionDescription}>
            Upload a square logo for your event. Recommended size: 200x200px
          </Text>

          <View style={styles.imagePickerContainer}>
            <ImagePickerComponent
              currentImage={logoUrl}
              onImageSelected={handleLogoSelected}
              placeholderText="Tap to add event logo"
              buttonText="Upload Logo"
              bucket="event-images"
              folder="logos"
              aspect={[1, 1]}
              size="large"
            />
          </View>
        </View>

        {/* BANNER SECTION */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="image-sharp" size={24} color={COLORS.primary} />
            <Text style={styles.sectionTitle}>Event Banner</Text>
          </View>
          <Text style={styles.sectionDescription}>
            Upload a banner image for your event. Recommended size: 1200x400px (3:1 ratio)
          </Text>

          <View style={styles.bannerContainer}>
            <ImagePickerComponent
              currentImage={bannerUrl}
              onImageSelected={handleBannerSelected}
              placeholderText="Tap to add event banner"
              buttonText="Upload Banner"
              bucket="event-images"
              folder="banners"
              aspect={[3, 1]}
              size="large"
            />
          </View>
        </View>

        {/* RESET BUTTON */}
        {(logoUrl || bannerUrl) && (
          <TouchableOpacity
            style={styles.resetButton}
            onPress={handleReset}
            activeOpacity={0.8}
          >
            <Ionicons name="refresh" size={20} color={COLORS.danger} />
            <Text style={styles.resetButtonText}>Reset Images</Text>
          </TouchableOpacity>
        )}

        {/* SAVE BUTTON */}
        <TouchableOpacity
          style={[
            styles.saveButton,
            (!logoUrl && !bannerUrl) && styles.saveButtonDisabled
          ]}
          onPress={handleSave}
          disabled={!logoUrl && !bannerUrl}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={
              logoUrl || bannerUrl
                ? [COLORS.primary, '#6366F1']
                : [COLORS.textSecondary, COLORS.textSecondary]
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.saveGradient}
          >
            {loading ? (
              <ActivityIndicator size="small" color={COLORS.textWhite} />
            ) : (
              <>
                <Ionicons name="checkmark" size={20} color={COLORS.textWhite} />
                <Text style={styles.saveButtonText}>Save Changes</Text>
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>

      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xl * 2,
  },

  // HEADER
  header: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
    paddingVertical: SPACING.lg,
  },
  eventName: {
    fontSize: FONT_SIZE.xl,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  subtitle: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },

  // SECTIONS
  section: {
    backgroundColor: COLORS.textWhite,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
    gap: SPACING.sm,
  },
  sectionTitle: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  sectionDescription: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
    lineHeight: 20,
  },

  // IMAGE PICKERS
  imagePickerContainer: {
    alignItems: 'center',
    paddingVertical: SPACING.md,
  },
  bannerContainer: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: SPACING.md,
  },

  // BUTTONS
  resetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.danger + '15',
    borderWidth: 1,
    borderColor: COLORS.danger,
    borderRadius: BORDER_RADIUS.lg,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
    gap: SPACING.sm,
  },
  resetButtonText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.medium,
    color: COLORS.danger,
  },

  saveButton: {
    borderRadius: BORDER_RADIUS.xl,
    overflow: 'hidden',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
  },
  saveButtonDisabled: {
    shadowOpacity: 0,
    elevation: 0,
  },
  saveGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.lg,
    gap: SPACING.sm,
  },
  saveButtonText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.bold,
    color: COLORS.textWhite,
  },

  // HEADER BUTTON
  headerButton: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  headerButtonText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.medium,
    color: COLORS.primary,
  },
});

export default EditEventImagesScreen;
