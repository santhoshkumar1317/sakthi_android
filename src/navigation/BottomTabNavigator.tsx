import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import HomeScreen from '../screens/HomeScreen';
import CalendarScreen from '../screens/CalendarScreen';
import AnalysisScreen from '../screens/AnalysisScreen';
import SOSScreen from '../screens/SOSScreen';
import MoodLogsScreen from '../screens/MoodLogsScreen';
import ProfileScreen from '../screens/ProfileScreen';
import { View, Text, StyleSheet } from 'react-native';
import {
  CycleIcon,
  CalendarIcon,
  SOSIcon,
  AnalysisIcon,
  MoodsIcon,
  ProfileIcon
} from '../components/TabIcons';

const Tab = createBottomTabNavigator();

const TabIcon = ({ name, focused }: { name: string; focused: boolean }) => {
  const color = focused ? '#7B5EA7' : '#757575'; // Professional teal for active, grey for inactive
  const size = 24;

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
  return (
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
  );
};

const styles = StyleSheet.create({
  tabBar: {
    height: 75,
    backgroundColor: '#FFF',
    borderTopWidth: 1,
    borderTopColor: '#E2D8F7',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    paddingBottom: 12,
    paddingTop: 8,
  },
  tabBarLabel: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
  iconContainer: {
    paddingHorizontal: 16,
    paddingVertical: 5,
    borderRadius: 20,
    marginTop: 5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconContainerFocused: {
    backgroundColor: '#E2D8F7', // Light blue/teal pill background
  },
  iconText: {
    fontSize: 18,
    opacity: 0.5,
  },
  iconTextFocused: {
    opacity: 1,
  },
});

export default BottomTabNavigator;
