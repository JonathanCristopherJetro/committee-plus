// 👤 Profile Service - All operations related to user profiles
import { supabase } from './supabase';
import { Profile, ProfileInsert, ProfileUpdate } from '../types/database.types';
import * as FileSystem from 'expo-file-system/legacy';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Get current user's profile
 * Auto-creates profile if it doesn't exist
 * @returns User profile or null
 */
export const getCurrentUserProfile = async (): Promise<Profile | null> => {
  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      console.error('❌ [ProfileService] No user found:', userError);
      return null;
    }

    console.log('🔍 [ProfileService] Fetching profile for user:', user.id);

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle(); // ✅ Use maybeSingle() instead of single() to allow 0 rows

    if (error) {
      console.error('❌ [ProfileService] Error fetching profile:', error);
      return null;
    }

    // ✅ If profile doesn't exist, create it automatically
    if (!data) {
      console.log('⚠️ [ProfileService] Profile not found, creating new profile...');
      
      // Get user metadata from auth
      const fullName = user.user_metadata?.full_name || 
                      user.email?.split('@')[0] || 
                      'User';
      
      const newProfile: ProfileInsert = {
        id: user.id,
        full_name: fullName,
        avatar_url: user.user_metadata?.avatar_url || null,
        phone: user.user_metadata?.phone || null,
        bio: null,
      };

      const { data: createdProfile, error: createError } = await supabase
        .from('profiles')
        .insert(newProfile)
        .select()
        .single();

      if (createError) {
        console.error('❌ [ProfileService] Error creating profile:', createError);
        return null;
      }

      console.log('✅ [ProfileService] Profile created successfully:', createdProfile);
      return createdProfile as Profile;
    }

    console.log('✅ [ProfileService] Profile fetched successfully');
    return data as Profile;
  } catch (error) {
    console.error('❌ [ProfileService] getCurrentUserProfile error:', error);
    return null;
  }
};

/**
 * Get profile by user ID
 * @param userId User UUID
 * @returns User profile or null
 */
export const getProfileById = async (userId: string): Promise<Profile | null> => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle(); // ✅ Use maybeSingle() to allow 0 rows

    if (error) {
      console.error('❌ [ProfileService] Error fetching profile by ID:', error);
      return null;
    }

    if (!data) {
      console.log('⚠️ [ProfileService] Profile not found for user:', userId);
      return null;
    }

    return data as Profile;
  } catch (error) {
    console.error('❌ [ProfileService] getProfileById error:', error);
    return null;
  }
};

/**
 * Create a new profile (usually called after registration)
 * @param profileData Profile data to insert
 * @returns Created profile
 */
export const createProfile = async (profileData: ProfileInsert): Promise<Profile> => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .insert(profileData)
      .select()
      .single();

    if (error) {
      console.error('Error creating profile:', error);
      throw error;
    }

    return data as Profile;
  } catch (error) {
    console.error('createProfile error:', error);
    throw error;
  }
};

/**
 * Update current user's profile
 * @param updates Partial profile data to update
 * @returns Updated profile
 */
export const updateProfile = async (updates: ProfileUpdate): Promise<Profile> => {
  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      throw new Error('User not authenticated');
    }

    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', user.id)
      .select()
      .single();

    if (error) {
      console.error('Error updating profile:', error);
      throw error;
    }

    return data as Profile;
  } catch (error) {
    console.error('updateProfile error:', error);
    throw error;
  }
};

/**
 * Upload avatar image to Supabase Storage
 * @param imageUri Local image URI
 * @param userId User UUID
 * @returns Public URL of uploaded image
 */
export const uploadAvatar = async (
  imageUri: string,
  userId: string
): Promise<string> => {
  try {
    const fileExtGuess = imageUri.split('.').pop();
    const fileExt = (fileExtGuess && fileExtGuess.length <= 5) ? fileExtGuess : 'jpg';
    const fileName = `${userId}-${Date.now()}.${fileExt}`;
    const filePath = `avatars/${fileName}`;

    let arrayBuffer: ArrayBuffer;
    if (imageUri.startsWith('file://')) {
      const base64 = await FileSystem.readAsStringAsync(imageUri, { encoding: 'base64' });

      const uint8 = base64ToUint8Array(base64);
      arrayBuffer = uint8.buffer.slice(0) as ArrayBuffer;
    } else {
      const response = await fetch(imageUri);
      arrayBuffer = await response.arrayBuffer();
    }

    const { error: uploadError } = await supabase.storage
      .from('chat-images')
      .upload(filePath, arrayBuffer, {
        contentType: `image/${fileExt}`,
        upsert: true,
      });

    if (uploadError) {
      console.error('Error uploading avatar:', uploadError);
      throw uploadError;
    }

    const { data: { publicUrl } } = supabase.storage
      .from('chat-images')
      .getPublicUrl(filePath);

    await updateProfile({ avatar_url: publicUrl });
    return publicUrl;
  } catch (error) {
    console.error('uploadAvatar error:', error);
    throw new Error('Gagal mengunggah foto profil. Pastikan format JPG/PNG dan ukuran kurang dari 5MB.');
  }
};

const base64ToUint8Array = (base64: string): Uint8Array => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
  let output: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (let i = 0; i < base64.length; i++) {
    const c = chars.indexOf(base64[i]);
    if (c < 0) continue;
    buffer = (buffer << 6) | c;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      output.push((buffer >> bits) & 0xff);
    }
  }
  return new Uint8Array(output);
};

/**
 * Delete avatar image from Storage
 * @param avatarUrl Current avatar URL
 */
export const deleteAvatar = async (avatarUrl: string): Promise<void> => {
  try {
    // Extract file path from URL
    const urlParts = avatarUrl.split('/chat-images/');
    if (urlParts.length < 2) {
      throw new Error('Invalid avatar URL');
    }
    
    const filePath = urlParts[1];

    const { error } = await supabase.storage
      .from('chat-images')
      .remove([filePath]);

    if (error) {
      console.error('Error deleting avatar:', error);
      throw error;
    }

    // Update profile to remove avatar URL
    await updateProfile({ avatar_url: null });
  } catch (error) {
    console.error('deleteAvatar error:', error);
    throw error;
  }
};

/**
 * Search profiles by name
 * @param searchQuery Search string
 * @param limit Maximum results
 * @returns Array of matching profiles
 */
export const searchProfiles = async (
  searchQuery: string,
  limit: number = 20
): Promise<Profile[]> => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .ilike('full_name', `%${searchQuery}%`)
      .limit(limit);

    if (error) {
      console.error('Error searching profiles:', error);
      throw error;
    }

    return data as Profile[];
  } catch (error) {
    console.error('searchProfiles error:', error);
    throw error;
  }
};

const PROFILE_CACHE_KEY = 'profile_current';

export const getCachedProfile = async (): Promise<Profile | null> => {
  try {
    const raw = await AsyncStorage.getItem(PROFILE_CACHE_KEY);
    return raw ? JSON.parse(raw) as Profile : null;
  } catch {
    return null;
  }
};

export const cacheCurrentProfile = async (profile: Profile) => {
  try {
    await AsyncStorage.setItem(PROFILE_CACHE_KEY, JSON.stringify(profile));
  } catch {}
};

const validateProfileData = (data: { full_name?: string; phone?: string }) => {
  if (data.full_name && data.full_name.trim().length < 3) {
    throw new Error('Nama lengkap minimal 3 karakter');
  }
  if (data.phone && !/^\+?\d{8,15}$/.test(data.phone)) {
    throw new Error('Nomor telepon tidak valid');
  }
};

export const saveProfileChanges = async (
  params: { full_name?: string; phone?: string; avatarUri?: string }
): Promise<Profile> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('User not authenticated');
  validateProfileData(params);
  let avatarUrl: string | undefined;
  if (params.avatarUri) {
    try {
      if (params.avatarUri.startsWith('file://')) {
        const info = await FileSystem.getInfoAsync(params.avatarUri);
        if (info.exists && 'size' in info && info.size && info.size > 5 * 1024 * 1024) {
          throw new Error('Ukuran gambar melebihi 5MB');
        }
      }
    } catch {}
    avatarUrl = await uploadAvatar(params.avatarUri, user.id);
  }
  const updated = await updateProfile({
    ...(params.full_name ? { full_name: params.full_name } : {}),
    ...(params.phone ? { phone: params.phone } : {}),
    ...(avatarUrl ? { avatar_url: avatarUrl } : {}),
  });
  await cacheCurrentProfile(updated);
  return updated;
};
