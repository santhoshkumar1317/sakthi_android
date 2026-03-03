import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import HomeScreen from '../screens/HomeScreen';
import CalendarScreen from '../screens/CalendarScreen';
import SOSScreen from '../screens/SOSScreen';
import AnalysisScreen from '../screens/AnalysisScreen';
import MoodLogsScreen from '../screens/MoodLogsScreen';
import ProfileScreen from '../screens/ProfileScreen';
import {
  CycleIcon,
  CalendarIcon,
  SOSIcon,
  AnalysisIcon,
  MoodsIcon,
  ProfileIcon,
} from '../components/TabIcons';
import { useNavigation } from '@react-navigation/native';
import { View, Text, StyleSheet } from 'react-native';

const Tab = createBottomTabNavigator();

const TabIcon = ({ name, focused }: { name: string; focused: boolean }) => {
  const color = focused ? '#7B5EA7' : '#757575'; // Professional teal for active, grey for inactive
  const size = 20;

  const renderIcon = () => {
    switch (name) {
      case 'Cycle': return <CycleIcon color={color} size={size} />;
      case 'Calendar': return <CalendarIcon color={color} size={size} />;
      case 'SOS': return <SOSIcon color={color} size={size} />;
      case 'Analysis': return <AnalysisIcon color={color} size={size} />;
      case 'Moods': return <MoodsIcon color={color} size={size} />;
      case 'Profile': return <ProfileIcon color={color} size={size} />;
      default: return null;
    }
  };

  return (
    <View style={[styles.iconContainer, focused && styles.iconContainerFocused]}>
      {renderIcon()}
    </View>
  );
};

const BottomTabNavigator = () => {
  const navigation = useNavigation<any>();

  return (
    <View style={{ flex: 1 }}>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarStyle: styles.tabBar,
          tabBarActiveTintColor: '#7B5EA7',
          tabBarInactiveTintColor: '#757575',
          tabBarLabelStyle: styles.tabBarLabel,
          tabBarIcon: ({ focused }) => (
            <TabIcon name={route.name} focused={focused} />
          ),
        })}
      >
        <Tab.Screen name="Cycle" component={HomeScreen} options={{ title: 'Cycle' }} />
        <Tab.Screen name="Calendar" component={CalendarScreen} options={{ title: 'Calendar' }} />
        <Tab.Screen name="SOS" component={SOSScreen} />
        <Tab.Screen name="Analysis" component={AnalysisScreen} />
        <Tab.Screen name="Moods" component={MoodLogsScreen} options={{ title: 'Daily Log' }} />
        <Tab.Screen name="Profile" component={ProfileScreen} />
      </Tab.Navigator>
    </View>
  );
};

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    height: 60,
    backgroundColor: '#FFF',
    borderRadius: 32.5,
    // Wait, ms is not defined in this file. I should use PixelRatio if needed or just hardcoded values.
    // Actually, I'll just use a fixed number or check if ms is available.
    // Let me check imports. It's not imported.
    borderTopWidth: 0,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    paddingBottom: 0,
    paddingTop: 0,
    overflow: 'hidden',
  },
  tabBarLabel: {
    fontSize: 9,
    fontWeight: '700',
    marginTop: 0,
  },
  iconContainer: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 15,
    marginTop: 5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconContainerFocused: {
    backgroundColor: '#E2D8F7', // Light blue/teal pill background
  },
});

export default BottomTabNavigator;
