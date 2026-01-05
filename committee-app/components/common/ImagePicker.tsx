import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Image,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../services/supabase';
import { COLORS, FONT_SIZE, SPACING, BORDER_RADIUS } from '../../constants/theme';

interface ImagePickerProps {
  currentImage?: string;
  onImageSelected: (url: string) => void;
  placeholderText: string;
  buttonText?: string;
  bucket?: string;
  folder?: string;
  aspect?: [number, number]; // width, height ratio
  size?: 'small' | 'medium' | 'large';
}

export const ImagePickerComponent: React.FC<ImagePickerProps> = ({
  currentImage,
  onImageSelected,
  placeholderText,
  buttonText = 'Pilih Gambar',
  bucket = 'event-images',
  folder = 'logos',
  aspect = [1, 1], // square by default
  size = 'medium',
}) => {
  const [uploading, setUploading] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | undefined>(currentImage);

  React.useEffect(() => {
    setImageUrl(currentImage);
  }, [currentImage]);

  const requestPermissions = async () => {
    const { status: mediaStatus } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    const { status: cameraStatus } = await ImagePicker.requestCameraPermissionsAsync();

    if (mediaStatus !== 'granted' || cameraStatus !== 'granted') {
      Alert.alert(
        'Permission Required',
        'Camera and media library permissions are required to select images.',
        [{ text: 'OK' }]
      );
      return false;
    }
    return true;
  };

  const pickImage = async () => {
    if (!(await requestPermissions())) return;

    Alert.alert(
      'Pilih Sumber Gambar',
      'Dari mana Anda ingin mengambil gambar?',
      [
        { text: 'Kamera', onPress: () => takePhoto() },
        { text: 'Galeri', onPress: () => selectFromGallery() },
        { text: 'Batal', style: 'cancel' },
      ]
    );
  };

  const takePhoto = async () => {
    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: aspect,
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        await uploadImage(result.assets[0]);
      }
    } catch (error) {
      console.error('Camera error:', error);
      Alert.alert('Error', 'Failed to take photo');
    }
  };

  const selectFromGallery = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: aspect,
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        await uploadImage(result.assets[0]);
      }
    } catch (error) {
      console.error('Gallery error:', error);
      Alert.alert('Error', 'Failed to select image from gallery');
    }
  };

  const uploadImage = async (asset: ImagePicker.ImagePickerAsset) => {
    try {
      setUploading(true);

      // Generate unique filename
      const extension = asset.uri.split('.').pop() || 'jpg';
      const filename = `${folder}/${Date.now()}-${Math.random().toString(36).substring(2)}.${extension}`;

      // Convert URI to blob
      const response = await fetch(asset.uri);
      const blob = await response.blob();

      // Upload to Supabase Storage
      const { data, error } = await supabase.storage
        .from(bucket)
        .upload(filename, blob, {
          cacheControl: '3600',
          upsert: false,
        });

      if (error) {
        console.error('Upload error:', error);
        throw error;
      }

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from(bucket)
        .getPublicUrl(filename);

      if (publicUrl) {
        setImageUrl(publicUrl);
        onImageSelected(publicUrl);
        Alert.alert('Success', 'Image uploaded successfully!');
      }

    } catch (error: any) {
      console.error('Upload error:', error);
      Alert.alert('Error', `Failed to upload image: ${error.message}`);
    } finally {
      setUploading(false);
    }
  };

  const removeImage = () => {
    Alert.alert(
      'Remove Image',
      'Are you sure you want to remove this image?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Remove', style: 'destructive', onPress: () => {
          setImageUrl(undefined);
          onImageSelected('');
        }},
      ]
    );
  };

  const getSize = () => {
    switch (size) {
      case 'small':
        return { width: 80, height: 80 };
      case 'large':
        return { width: 200, height: 200 };
      default: // medium
        return { width: 120, height: 120 };
    }
  };

  const containerSize = getSize();
  const buttonSize = size === 'small' ? 'small' : 'default';

  return (
    <View style={styles.container}>
      {imageUrl ? (
        <View style={styles.imageContainer}>
          <Image
            source={{ uri: imageUrl }}
            style={[styles.image, containerSize]}
            resizeMode="cover"
          />
          <View style={styles.overlay}>
            <TouchableOpacity
              style={styles.changeButton}
              onPress={pickImage}
              disabled={uploading}
            >
              {uploading ? (
                <ActivityIndicator size="small" color={COLORS.textWhite} />
              ) : (
                <Ionicons name="camera" size={16} color={COLORS.textWhite} />
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.removeButton}
              onPress={removeImage}
              disabled={uploading}
            >
              <Ionicons name="trash" size={16} color={COLORS.textWhite} />
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <TouchableOpacity
          style={[styles.placeholder, containerSize]}
          onPress={pickImage}
          disabled={uploading}
        >
          {uploading ? (
            <ActivityIndicator size="large" color={COLORS.primary} />
          ) : (
            <>
              <Ionicons name="camera" size={32} color={COLORS.primary} />
              <Text style={styles.placeholderText}>{placeholderText}</Text>
              <Text style={styles.buttonText}>{buttonText}</Text>
            </>
          )}
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  imageContainer: {
    position: 'relative',
  },
  image: {
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.textSecondary + '20',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    left: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: BORDER_RADIUS.lg,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  changeButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 20,
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeButton: {
    backgroundColor: COLORS.danger,
    borderRadius: 20,
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholder: {
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderStyle: 'dashed',
    borderRadius: BORDER_RADIUS.lg,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.primary + '10',
    gap: SPACING.sm,
    padding: SPACING.md,
  },
  placeholderText: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.primary,
    fontWeight: '500',
    textAlign: 'center',
  },
  buttonText: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.primary,
    fontWeight: '600',
  },
});

export default ImagePickerComponent;
