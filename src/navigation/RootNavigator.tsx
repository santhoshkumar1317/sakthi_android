import React, { useEffect, useState } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import LoginScreen from '../screens/LoginScreen';
import SimpleLoginScreen from '../screens/SimpleLoginScreen';
import OnboardingScreen from '../screens/OnboardingScreen';
import ProfileSetupScreen from '../screens/ProfileSetupScreen';
import NotificationScreen from '../screens/NotificationScreen';
import TermsScreen from '../screens/TermsScreen';
import PrivacyScreen from '../screens/PrivacyScreen';
import ContentScreen from '../screens/ContentScreen';
import BottomTabNavigator from './BottomTabNavigator';
import { storage } from '../utils/api';
import auth from '@react-native-firebase/auth';

const Stack = createNativeStackNavigator();

const RootNavigator = () => {
  const [loading, setLoading] = useState(true);
  const [initialRoute, setInitialRoute] = useState('Onboarding');

  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    try {
      const onboardingCompleted = await storage.isOnboardingComplete();

      if (!onboardingCompleted) {
        setInitialRoute('Onboarding');
      } else {
        // Check if user is logged in
        const firebaseUser = auth().currentUser;
        const localUser = await storage.getUser();

        if (firebaseUser && localUser) {
          // Strict check: if age, height, or weight are missing, force resume setup
          if (localUser.age && localUser.height && localUser.weight) {
            setInitialRoute('MainApp');
          } else {
            console.log('Profile incomplete, redirecting to Setup');
            setInitialRoute('ProfileSetup');
          }
        } else {
          setInitialRoute('SimpleLogin');
        }
      }
    } catch (error) {
      console.error('Initialization error:', error);
      setInitialRoute('Onboarding');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#7B5EA7" />
      </View>
    );
  }

  return (
    <Stack.Navigator
      initialRouteName={initialRoute}
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="Onboarding" component={OnboardingScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="SimpleLogin" component={SimpleLoginScreen} />
      <Stack.Screen name="ProfileSetup" component={ProfileSetupScreen} />
      <Stack.Screen name="MainApp" component={BottomTabNavigator} />
      <Stack.Screen name="Notifications" component={NotificationScreen} />
      <Stack.Screen name="Terms" component={TermsScreen} />
      <Stack.Screen name="Privacy" component={PrivacyScreen} />
      <Stack.Screen name="Content" component={ContentScreen} />
    </Stack.Navigator>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8ECF5',
  },
});

export default RootNavigator;
