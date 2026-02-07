import React from 'react';
import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../App';
import { Colors } from '../constants/Colors';

interface DeviceSwitchProps {
  isOn: boolean;
  onToggle: () => void;
}

const DeviceSwitch: React.FC<DeviceSwitchProps> = ({ isOn, onToggle }) => {
  const { colors } = useTheme();

  return (
    <TouchableOpacity
      onPress={onToggle}
      style={[
        styles.container,
        { backgroundColor: isOn ? colors.primary : colors.switchBackground }
      ]}
      activeOpacity={0.8}
    >
      <View
        style={[
          styles.thumb,
          isOn ? styles.thumbOn : styles.thumbOff
        ]}
      />
       {isOn ? (
        <Text style={[styles.text, styles.textOn]}>ON</Text>
      ) : (
        <Text style={[styles.text, styles.textOff, { color: colors.textSecondary }]}>OFF</Text>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    width: 64,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  thumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    position: 'absolute',
  },
  thumbOn: {
    transform: [{ translateX: 32 }],
  },
  thumbOff: {
    transform: [{ translateX: 0 }],
  },
  text: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  textOn: {
    color: 'white',
    marginLeft: 8,
  },
  textOff: {
    alignSelf: 'flex-end',
    marginRight: 6,
  },
});

export default DeviceSwitch;
