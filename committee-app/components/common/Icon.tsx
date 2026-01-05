import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Feather, MaterialIcons } from '@expo/vector-icons';
import { COLORS } from '../../constants/theme';

export type IconName = 
  | 'search' 
  | 'bell' 
  | 'check' 
  | 'people' 
  | 'eye' 
  | 'eye-off' 
  | 'user' 
  | 'settings' 
  | 'arrow-left'
  | 'arrow-back'
  | 'plus' 
  | 'calendar' 
  | 'clock'
  | 'logo-google';

interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
  style?: any;
}

export const Icon: React.FC<IconProps> = ({
  name,
  size = 24,
  color = COLORS.text,
  style
}) => {
  const renderIcon = () => {
    const iconProps = { name: name as any, size, color };

    switch (name) {
      case 'people':
      case 'user':
      case 'settings':
        return <MaterialIcons {...iconProps} />;
      case 'arrow-back':
        return <MaterialIcons name="arrow-back" size={size} color={color} />;
      case 'logo-google':
        return <MaterialIcons name="g-translate" size={size} color={color} />;
      default:
        return <Feather {...iconProps} />;
    }
  };

  return <View style={style}>{renderIcon()}</View>;
};
