import React from 'react';
import Svg, { Path, Circle, Polyline, Line } from 'react-native-svg';
import { useTheme } from '../App';

interface IconProps {
  name: string;
  className?: string; // Note: className is not used in React Native, but kept for signature consistency
  color?: string;
  width?: number;
  height?: number;
}

const Icon: React.FC<IconProps> = ({ name, color, width = 24, height = 24 }) => {
  const { colors } = useTheme();
  const strokeColor = color || colors.text;

  const icons: { [key: string]: React.ReactNode } = {
    home: <Path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
    chart: <><Path d="M3 3v18h18" /><Path d="m3 12 5-7 5 7 7-5" /></>,
    'plus-circle': <><Circle cx="12" cy="12" r="10" /><Path d="M8 12h8" /><Path d="M12 8v8" /></>,
    user: <><Path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><Circle cx="12" cy="7" r="4" /></>,
    sun: <><Circle cx="12" cy="12" r="4" /><Path d="M12 2v2" /><Path d="M12 20v2" /><Path d="m4.93 4.93 1.41 1.41" /><Path d="m17.66 17.66 1.41 1.41" /><Path d="M2 12h2" /><Path d="M20 12h2" /><Path d="m6.34 17.66-1.41 1.41" /><Path d="m19.07 4.93-1.41 1.41" /></>,
    moon: <Path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />,
    logout: <><Path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><Polyline points="16 17 21 12 16 7" /><Line x1="21" x2="9" y1="12" y2="12" /></>,
    'chevron-left': <Path d="m15 18-6-6 6-6" />,
    'chevron-right': <Path d="m9 6 6 6-6 6" />,
    lightbulb: <><Path d="M15 14c.2-1 .7-1.7 1.5-2.5C17.7 10.2 18 9 18 8c0-2.2-1.8-4-4-4-3.5 0-4 3-4 3s-1.5-3-4-3C4.8 4 3 5.8 3 8c0 1 .3 2.2 1.5 3.5.7.8 1.3 1.5 1.5 2.5" /><Path d="M9 18h6" /><Path d="M10 22h4" /></>,
    fan: <><Path d="M10.19 12.44 5.23 4.51A2 2 0 0 1 7 3h1.34a2 2 0 0 1 1.97 1.51l3.56 8.89a2 2 0 0 1-1.68 2.53 2 2 0 0 1-2.53-1.68Z" /><Path d="m14 12 4.96-7.93A2 2 0 0 1 21 3h-1.34a2 2 0 0 1-1.97 1.51L14.13 11a2 2 0 0 1-1.68 2.53 2 2 0 0 1-2.53-1.68Z" /></>,
  'google-g': <><Path d="M20.94 11.536a9.98 9.98 0 0 0-.14-1.536H12v2.88h5.024a4.414 4.414 0 0 1-1.82 2.864v2.4h3.097c1.8-1.664 2.835-4.168 2.835-7.148Z" fill="#4285F4" stroke="none" /><Path d="M12 21a9.52 9.52 0 0 0 6.545-2.4l-3.097-2.4a5.93 5.93 0 0 1-3.448 1.008 6.01 6.01 0 0 1-5.632-4.128H3.143v2.48C4.893 18.448 8.16 21 12 21Z" fill="#34A853" stroke="none" /><Path d="M6.368 12.72a5.74 5.74 0 0 1 0-3.44V6.8H3.143a9.996 9.996 0 0 0 0 8.4L6.368 12.72Z" fill="#FBBC05" stroke="none" /><Path d="M12 6.168a5.22 5.22 0 0 1 3.696 1.456l2.672-2.672A9.6 9.6 0 0 0 12 3c-3.84 0-7.107 2.552-8.857 6.024l3.225 2.48A6.01 6.01 0 0 1 12 6.168Z" fill="#EA4335" stroke="none" /></>,
    'arrow-right': <><Path d="M5 12h14" /><Path d="m12 5 7 7-7 7" /></>,
    'send': <><Path d="m22 2-7 20-4-9-9-4Z"/><Path d="m22 2-11 11"/></>,
    'trash': <><Path d="M3 6h18"/><Path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></>,
    'plus': <><Path d="M5 12h14"/><Path d="M12 5v14"/></>
  };

  return (
    <Svg
      width={width}
      height={height}
      viewBox="0 0 24 24"
      fill="none"
      stroke={strokeColor}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {icons[name] ?? icons['home']}
    </Svg>
  );
};

export default Icon;