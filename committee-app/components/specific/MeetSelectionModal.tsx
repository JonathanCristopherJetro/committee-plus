import React, { useRef, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Animated,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONT_SIZE, SPACING, FONTS, BORDER_RADIUS } from '../../constants/theme';

const { height: SCREEN_HEIGHT, width: SCREEN_WIDTH } = Dimensions.get('window');

type MeetSelectionModalProps = {
  visible: boolean;
  onClose: () => void;
  onCreateInstantMeeting: () => void;
  onJoinMeeting: () => void;
};

export const MeetSelectionModal = ({ 
  visible, 
  onClose, 
  onCreateInstantMeeting, 
  onJoinMeeting 
}: MeetSelectionModalProps) => {
  const [showModal, setShowModal] = useState(false);
  const slideAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    if (visible) {
      setShowModal(true);
      slideAnim.setValue(50);
      fadeAnim.setValue(0);
      scaleAnim.setValue(0.8);
      
      const timer = setTimeout(() => {
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
          }),
          Animated.spring(slideAnim, {
            toValue: 0,
            tension: 65,
            friction: 11,
            useNativeDriver: true,
          }),
          Animated.spring(scaleAnim, {
            toValue: 1,
            tension: 65,
            friction: 11,
            useNativeDriver: true,
          }),
        ]).start();
      }, 50);

      return () => clearTimeout(timer);
    } else if (showModal) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 50,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 0.8,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished) {
          setShowModal(false);
        }
      });
    }
  }, [visible, showModal]);

  const handleCreateInstantMeeting = () => {
    onClose();
    setTimeout(() => onCreateInstantMeeting(), 300);
  };

  const handleJoinMeeting = () => {
    onClose();
    setTimeout(() => onJoinMeeting(), 300);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      <Animated.View style={[styles.overlay, { opacity: fadeAnim }]}>
        <TouchableOpacity 
          style={StyleSheet.absoluteFill} 
          activeOpacity={1} 
          onPress={onClose}
        />
        <Animated.View 
          style={[
            styles.cassetteContainer, 
            { 
              transform: [
                { translateY: slideAnim },
                { scale: scaleAnim }
              ] 
            }
          ]}
        >
          {/* Kaset Rounded Background */}
          <View style={styles.cassetteShape}>
            {/* Left Option - Create Instant Meeting */}
            <TouchableOpacity 
              style={styles.optionTouch}
              onPress={handleCreateInstantMeeting}
              activeOpacity={0.7}
            >
              <View style={styles.iconContainer}>
                <Ionicons name="videocam" size={28} color={COLORS.primary} />
              </View>
              <Text style={styles.optionTitle}>Buat Rapat</Text>
              <Text style={styles.optionSubtitle}>Instan</Text>
            </TouchableOpacity>

            {/* Divider */}
            <View style={styles.divider} />

            {/* Right Option - Join Meeting */}
            <TouchableOpacity 
              style={styles.optionTouch}
              onPress={handleJoinMeeting}
              activeOpacity={0.7}
            >
              <View style={styles.iconContainer}>
                <Ionicons name="enter-outline" size={28} color={COLORS.success} />
              </View>
              <Text style={styles.optionTitle}>Join Rapat</Text>
              <Text style={styles.optionSubtitle}>Dengan Kode</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'flex-end',
  },
  cassetteContainer: {
    position: 'absolute',
    bottom: 120,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 1000,
  },
  cassetteShape: {
    backgroundColor: 'white',
    borderRadius: 50,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.15,
    shadowRadius: 15,
    elevation: 10,
    minWidth: 300,
    maxWidth: SCREEN_WIDTH - 40,
  },
  optionTouch: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: 25,
  },
  divider: {
    width: 1,
    height: 50,
    backgroundColor: COLORS.border,
    marginHorizontal: SPACING.md,
  },
  iconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#f8f9fa',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  optionTitle: {
    fontSize: FONT_SIZE.md,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    textAlign: 'center',
  },
  optionSubtitle: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 2,
  },
});
