import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Platform,
  Alert,
  Dimensions,
  ActivityIndicator,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import auth from '@react-native-firebase/auth';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { api, storage } from '../utils/api';

const { width } = Dimensions.get('window');

GoogleSignin.configure({
  webClientId: '988833221334-9c1mlaurnpv834l8lpomhmelnnirdvvo.apps.googleusercontent.com',
});

const SimpleLoginScreen = ({ navigation }: any) => {
  const [loading, setLoading] = useState(false);

  const onGoogleButtonPress = async () => {
    try {
      setLoading(true);
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      const response = await GoogleSignin.signIn();
      const idToken = response.data?.idToken;

      if (!idToken) throw new Error('Google Sign-In failed - no token received');

      const googleCredential = auth.GoogleAuthProvider.credential(idToken);
      const userCredential = await auth().signInWithCredential(googleCredential);
      const firebaseUser = userCredential.user;

      if (!firebaseUser) throw new Error('Firebase authentication failed');

      let userData = null;
      try {
        userData = await api.createOrGetUser({
          firebaseId: firebaseUser.uid,
          email: firebaseUser.email || '',
          name: firebaseUser.displayName || undefined,
        });
      } catch (apiError: any) {
        console.error('Backend createOrGetUser failed:', apiError);
        // Backend is down - still allow sign-in with Firebase data
        // Store minimal user data locally
        userData = {
          firebaseId: firebaseUser.uid,
          email: firebaseUser.email,
          name: firebaseUser.displayName,
        };
      }

      if (!userData) {
        throw new Error('Unable to create or retrieve user profile');
      }

      await storage.setUser(userData);
      await storage.setFirebaseUser({
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        displayName: firebaseUser.displayName,
        photoURL: firebaseUser.photoURL,
      });

      // Strict check: if age, height, or weight are missing, force onboarding
      if (userData.age && userData.height && userData.weight) {
        navigation.replace('MainApp');
      } else {
        navigation.replace('ProfileSetup');
      }
    } catch (error: any) {
      console.error('Login failed:', error);
      const msg = error.message || 'Something went wrong';
      Alert.alert('Sign-In Failed', msg + '\n\nPlease check your internet connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8ECF5" />

      <View style={styles.content}>
        <View style={styles.logoContainer}>
          <Image
            source={require('../assets/Sakthi Logo.png')}
            style={styles.logoImage}
            resizeMode="contain"
          />
        </View>

        <Text style={styles.title}>Welcome Back</Text>
        <Text style={styles.subtitle}>Sign in to continue your Sakthi journey</Text>
      </View>

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.googleButton}
          onPress={onGoogleButtonPress}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <View style={styles.buttonContent}>
              <Text style={styles.googleIcon}>G</Text>
              <Text style={styles.buttonText}>Continue with Google</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8ECF5',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  logoContainer: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: '#F3EDF9',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 40,
    shadowColor: '#7B5EA7',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
  },
  logoImage: {
    width: 100,
    height: 100,
    borderRadius: 20,
    overflow: 'hidden',
  },
  title: {
    fontSize: 32,
    fontWeight: '900',
    color: '#7B5EA7',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
    opacity: 0.8,
  },
  footer: {
    paddingHorizontal: 30,
    paddingBottom: Platform.OS === 'ios' ? 40 : 50,
  },
  googleButton: {
    backgroundColor: '#7B5EA7',
    width: '100%',
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#7B5EA7',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 15,
    elevation: 8,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  googleIcon: {
    color: 'white',
    fontSize: 24,
    fontWeight: '900',
    marginRight: 12,
  },
  buttonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '800',
  },
});

export default SimpleLoginScreen;
