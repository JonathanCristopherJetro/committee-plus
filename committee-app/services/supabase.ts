import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';

const supabaseUrl = Constants.expoConfig?.extra?.supabaseUrl || 'https://zbmfvmlnlzbuuxzipyfv.supabase.co';
const supabaseAnonKey = Constants.expoConfig?.extra?.supabaseAnonKey || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpibWZ2bWxubHpidXV4emlweWZ2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjExNjcyMTAsImV4cCI6MjA3Njc0MzIxMH0.8uZ8PVpRdSGBFs_6oIHP2gDxwngx1zoXMmVo6VW8UOI';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
