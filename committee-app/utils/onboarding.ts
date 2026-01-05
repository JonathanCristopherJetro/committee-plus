import AsyncStorage from '@react-native-async-storage/async-storage';

const ONBOARDING_COMPLETED_KEY = 'onboarding_completed';

/**
 * Check if onboarding has been completed
 * Checks AsyncStorage for onboarding completion status
 */
export const checkOnboardingStatus = async (): Promise<boolean> => {
  try {
    // Check if user has completed onboarding
    const completed = await AsyncStorage.getItem(ONBOARDING_COMPLETED_KEY);
    const isCompleted = completed === 'true';
    
    console.log('🔍 [ONBOARDING] Checking status:', isCompleted ? 'Completed' : 'Not completed');
    
    return isCompleted;
  } catch (error) {
    console.error('❌ [ONBOARDING] Error checking onboarding status:', error);
    // If error, assume onboarding not completed
    return false;
  }
};

/**
 * Mark onboarding as completed
 */
export const markOnboardingCompleted = async (): Promise<void> => {
  try {
    await AsyncStorage.setItem(ONBOARDING_COMPLETED_KEY, 'true');
    console.log('✅ [ONBOARDING] Marked as completed');
  } catch (error) {
    console.error('❌ [ONBOARDING] Error marking onboarding as completed:', error);
    throw error;
  }
};

/**
 * Reset onboarding status (useful for testing)
 */
export const resetOnboardingStatus = async (): Promise<void> => {
  try {
    await AsyncStorage.removeItem(ONBOARDING_COMPLETED_KEY);
    console.log('🔄 [ONBOARDING] Status reset');
  } catch (error) {
    console.error('❌ [ONBOARDING] Error resetting onboarding status:', error);
    throw error;
  }
};
