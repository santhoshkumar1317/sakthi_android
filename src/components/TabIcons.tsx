import React from 'react';
import Svg, { Path, Circle, Rect } from 'react-native-svg';

interface IconProps {
  color: string;
  size?: number;
}

export const CycleIcon = ({ color, size = 24 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path 
      d="M3 10L12 3L21 10V20C21 20.5523 20.5523 21 20 21H15V14H9V21H4C3.44772 21 3 20.5523 3 20V10Z" 
      stroke={color} 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round"
    />
  </Svg>
);

export const CalendarIcon = ({ color, size = 24 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="3" y="4" width="18" height="18" rx="2" stroke={color} strokeWidth="2" />
    <Path d="M16 2V6" stroke={color} strokeWidth="2" strokeLinecap="round" />
    <Path d="M8 2V6" stroke={color} strokeWidth="2" strokeLinecap="round" />
    <Path d="M3 10H21" stroke={color} strokeWidth="2" />
  </Svg>
);

export const AnalysisIcon = ({ color, size = 24 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path 
      d="M21 21H3V3" 
      stroke={color} 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
    <Path 
      d="M7 14L12 9L16 13L21 8" 
      stroke={color} 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
  </Svg>
);

export const MoodsIcon = ({ color, size = 24 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="9" stroke={color} strokeWidth="2" />
    <Path d="M8 14C8 14 9.5 16 12 16C14.5 16 16 14 16 14" stroke={color} strokeWidth="2" strokeLinecap="round" />
    <Circle cx="9" cy="9" r="1" fill={color} />
    <Circle cx="15" cy="9" r="1" fill={color} />
  </Svg>
);

export const ProfileIcon = ({ color, size = 24 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path 
      d="M20 21C20 18.2386 16.4183 16 12 16C7.58172 16 4 18.2386 4 21" 
      stroke={color} 
      strokeWidth="2" 
      strokeLinecap="round" 
    />
    <Circle cx="12" cy="7" r="4" stroke={color} strokeWidth="2" />
  </Svg>
);

export const SOSIcon = ({ color, size = 24 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="9" stroke={color} strokeWidth="2" />
    <Circle cx="12" cy="12" r="4" stroke={color} strokeWidth="2" />
    <Path d="M12 2V8" stroke={color} strokeWidth="2" />
    <Path d="M12 16V22" stroke={color} strokeWidth="2" />
    <Path d="M2 12H8" stroke={color} strokeWidth="2" />
    <Path d="M16 12H22" stroke={color} strokeWidth="2" />
  </Svg>
);

export const CallIcon = ({ color, size = 24 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path 
      d="M22 16.92V19.92C22 20.4504 21.7893 20.9591 21.4142 21.3342C21.0391 21.7093 20.5304 21.92 20 21.92C18.4907 21.8988 17.016 21.5794 15.65 20.98C14.3642 20.4284 13.1819 19.6421 12.18 18.67C11.2079 17.6681 10.4216 16.4858 9.87 15.2C9.27056 13.834 8.95123 12.3593 8.93 10.85C8.93 10.3196 9.14071 9.81086 9.51582 9.43574C9.89094 9.06063 10.3996 8.85 10.93 8.85H13.93C14.4063 8.84755 14.8698 9.01185 15.24 9.31422C15.6102 9.6166 15.864 10.0371 15.96 10.51C16.1362 11.4379 16.438 12.3411 16.86 13.2L15.59 14.47C16.1042 15.3776 16.7824 16.1824 17.6 16.86L18.87 15.59C19.2319 15.2281 19.7225 15.0247 20.235 15.0247C20.7475 15.0247 21.2381 15.2281 21.6 15.59C22.4589 16.012 23.3621 16.3138 24.29 16.49C24.7629 16.586 25.1834 16.8398 25.4858 17.21C25.7882 17.5802 25.9524 18.0437 25.95 18.52V16.92H22Z" 
      stroke={color} 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round"
    />
  </Svg>
);
