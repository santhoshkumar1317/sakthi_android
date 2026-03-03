import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Platform,
  Alert,
  Animated,
  Dimensions,
  ActivityIndicator,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import auth from '@react-native-firebase/auth';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import Svg, { Circle, Path, G } from 'react-native-svg';
import { api, storage } from '../utils/api';

const { height, width } = Dimensions.get('window');

GoogleSignin.configure({
  webClientId: '988833221334-9c1mlaurnpv834l8lpomhmelnnirdvvo.apps.googleusercontent.com',
});

// --- Custom Components ---


const Checkbox = ({ checked, onPress }: { checked: boolean; onPress: () => void }) => (
  <TouchableOpacity style={[styles.checkbox, checked && styles.checkboxChecked]} onPress={onPress}>
    {checked && <Text style={styles.checkmark}>✓</Text>}
  </TouchableOpacity>
);

const CheckItem = ({
  label,
  highlight,
  checked,
  onPress,
  onHighlightPress
}: {
  label: string;
  highlight?: string;
  checked: boolean;
  onPress: () => void;
  onHighlightPress?: () => void;
}) => (
  <View style={styles.checkItem}>
    <Checkbox checked={checked} onPress={onPress} />
    <Text style={styles.checkText}>
      {label}
      {highlight && (
        <Text style={styles.highlightText} onPress={onHighlightPress}> {highlight}</Text>
      )}
      .
    </Text>
  </View>
);

const LoginScreen = ({ navigation }: any) => {
  const [loading, setLoading] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [readPrivacy, setReadPrivacy] = useState(false);
  const [agreeHealthData, setAgreeHealthData] = useState(false);

  const canContinue = agreeTerms && readPrivacy && agreeHealthData;

  const onGoogleButtonPress = async () => {
    if (!canContinue) return;

    try {
      setLoading(true);
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      const response = await GoogleSignin.signIn();
      const idToken = response.data?.idToken;

      if (!idToken) throw new Error('Google Sign-In failed');

      const googleCredential = auth.GoogleAuthProvider.credential(idToken);
      const userCredential = await auth().signInWithCredential(googleCredential);
      const firebaseUser = userCredential.user;

      if (!firebaseUser) throw new Error('Firebase auth failed');

      const userData = await api.createOrGetUser({
        firebaseId: firebaseUser.uid,
        email: firebaseUser.email || '',
        name: firebaseUser.displayName || undefined,
      });

      if (!userData) {
        throw new Error('Failed to retrieve user profile');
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
        await storage.setOnboardingComplete();
        navigation.replace('MainApp');
      } else {
        navigation.replace('ProfileSetup');
      }
    } catch (error: any) {
      console.error('Login failed:', error);
      Alert.alert('Login Failed', error.message || 'Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8ECF5" />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <Image
          source={require('../assets/Sakthi Logo.png')}
          style={styles.logoImage}
          resizeMode="contain"
        />

        <Text style={styles.title}>You and Sakthi</Text>

        <Text style={styles.introText}>
          We promise to keep your data safe, secure and private. Please take a moment to get to know our policies.
        </Text>

        <View style={styles.checkContainer}>
          <CheckItem
            label="I agree to Sakthi's"
            highlight="Terms of Service"
            checked={agreeTerms}
            onPress={() => setAgreeTerms(!agreeTerms)}
            onHighlightPress={() => navigation.navigate('Terms')}
          />
          <CheckItem
            label="I have read Sakthi's"
            highlight="Privacy Policy"
            checked={readPrivacy}
            onPress={() => setReadPrivacy(!readPrivacy)}
            onHighlightPress={() => navigation.navigate('Privacy')}
          />
          <CheckItem
            label="I agree to Sakthi processing the health data I choose to share with the app, so they can provide their service"
            checked={agreeHealthData}
            onPress={() => setAgreeHealthData(!agreeHealthData)}
          />
        </View>
      </View>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.nextButton, !canContinue && styles.disabledButton]}
          onPress={onGoogleButtonPress}
          disabled={loading || !canContinue}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.nextButtonText}>Next</Text>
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
  header: {
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  backArrow: {
    fontSize: 28,
    color: '#7B5EA7',
    fontWeight: '300',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 30,
  },
  logoImage: {
    width: 120,
    height: 120,
    marginTop: 20,
    marginBottom: 30,
    borderRadius: 25,
    overflow: 'hidden',
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#333',
    marginBottom: 20,
  },
  introText: {
    fontSize: 15,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 40,
  },
  checkContainer: {
    width: '100%',
  },
  checkItem: {
    flexDirection: 'row',
    marginBottom: 25,
    alignItems: 'flex-start',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#7B5EA7',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
    marginTop: 2,
  },
  checkboxChecked: {
    backgroundColor: '#7B5EA7',
  },
  checkmark: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
  checkText: {
    flex: 1,
    fontSize: 15,
    color: '#444',
    lineHeight: 22,
  },
  highlightText: {
    color: '#7B5EA7',
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  footer: {
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === 'ios' ? 20 : 30,
  },
  nextButton: {
    backgroundColor: '#7B5EA7',
    width: '100%',
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  disabledButton: {
    backgroundColor: '#E2D8F7',
  },
  nextButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '700',
  },
});

export default LoginScreen;
