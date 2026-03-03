import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Platform,
  Alert,
  Animated,
  PermissionsAndroid,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Geolocation from '@react-native-community/geolocation';
import { AnimatedHeartIcon, AnimatedSparkle } from '../components/MenstruationIcons';
import auth from '@react-native-firebase/auth';
import { api, storage } from '../utils/api';
import { useTranslation } from 'react-i18next';
import * as validation from '../utils/validation';

interface ProfileSetupScreenProps {
  navigation: any;
}

const ProfileSetupScreen: React.FC<ProfileSetupScreenProps> = ({ navigation }) => {
  const { t } = useTranslation();
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [dobYear, setDobYear] = useState('');
  const [dobMonth, setDobMonth] = useState('');
  const [dobDay, setDobDay] = useState('');
  const [location, setLocation] = useState('');
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [cycleLength, setCycleLength] = useState('28');
  const [periodLength, setPeriodLength] = useState('5');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetchingLocation, setFetchingLocation] = useState(false);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // SOS Contacts
  const [partnerName, setPartnerName] = useState('');
  const [partnerPhone, setPartnerPhone] = useState('');
  const [parentName, setParentName] = useState('');
  const [parentPhone, setParentPhone] = useState('');

  const dayRef = useRef<TextInput>(null);
  const monthRef = useRef<TextInput>(null);
  const yearRef = useRef<TextInput>(null);

  useEffect(() => {
    const fetchAuthData = async () => {
      const currentUser = auth().currentUser;
      if (currentUser) {
        if (currentUser.displayName && !name) setName(currentUser.displayName);
        if (currentUser.photoURL) setPhotoUrl(currentUser.photoURL);
        if (currentUser.phoneNumber && !phoneNumber) setPhoneNumber(currentUser.phoneNumber);
      }
    };
    fetchAuthData();
  }, []);

  const requestLocationPermission = async () => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: 'Location Permission',
            message: 'Sakthi needs access to your location to personalize your experience.',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          }
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch (err) {
        return false;
      }
    }
    return true; // iOS handles via Info.plist and Geolocation.requestAuthorization
  };

  const fetchLocation = async () => {
    const hasPermission = await requestLocationPermission();
    if (!hasPermission) {
      Alert.alert('Permission Denied', 'Location permission is required to fetch your location automatically.');
      return;
    }

    setFetchingLocation(true);

    const options = { enableHighAccuracy: true, timeout: 30000, maximumAge: 10000 };

    Geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`,
            { headers: { 'User-Agent': 'Sakthi-App/1.0' } }
          );
          const data = await response.json();
          const city = data.address.city || data.address.town || data.address.village || '';
          const country = data.address.country || '';
          setLocation(city && country ? `${city}, ${country}` : city || country);
        } catch (error) {
          Alert.alert('Error', 'Please try again or enter manually, sorry!');
        } finally {
          setFetchingLocation(false);
        }
      },
      (error) => {
        // If high accuracy fails (often indoors/timeout), try with low accuracy
        if (options.enableHighAccuracy) {
          Geolocation.getCurrentPosition(
            async (pos) => {
              // ... same logic as above for reverse geocoding
              try {
                const { latitude, longitude } = pos.coords;
                const response = await fetch(
                  `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`,
                  { headers: { 'User-Agent': 'Sakthi-App/1.0' } }
                );
                const data = await response.json();
                const city = data.address.city || data.address.town || data.address.village || '';
                const country = data.address.country || '';
                setLocation(city && country ? `${city}, ${country}` : city || country);
              } catch (e) {
                Alert.alert('Error', 'Please try again or enter manually, sorry!');
              } finally {
                setFetchingLocation(false);
              }
            },
            () => {
              setFetchingLocation(false);
              Alert.alert('Error', 'Please try again or enter manually, sorry!');
            },
            { enableHighAccuracy: false, timeout: 15000, maximumAge: 10000 }
          );
        } else {
          setFetchingLocation(false);
          Alert.alert('Error', 'Please try again or enter manually, sorry!');
        }
      },
      options
    );
  };

  const calculateAge = (year: string, month: string, day: string) => {
    if (!year || !month || !day) return null;
    try {
      const birthDate = new Date(parseInt(year, 10), parseInt(month, 10) - 1, parseInt(day, 10));
      const today = new Date();
      if (isNaN(birthDate.getTime())) return null;
      let calculatedAge = today.getFullYear() - birthDate.getFullYear();
      const m = today.getMonth() - birthDate.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
        calculatedAge--;
      }
      return calculatedAge;
    } catch (e) {
      return null;
    }
  };

  // Animation state for sliding
  const slideAnim = React.useRef(new Animated.Value(0)).current;

  const totalSteps = 5;

  const validateStep = (currentStep: number, showAlert = false) => {
    const newErrors: Record<string, string> = {};
    let isValid = true;

    switch (currentStep) {
      case 1:
        const nameError = validation.validateName(name);
        const dobError = validation.validateDOB(dobYear, dobMonth, dobDay);
        
        if (nameError) {
          newErrors.name = nameError;
          isValid = false;
        }
        if (dobError) {
          newErrors.dob = dobError;
          isValid = false;
        }
        break;
      case 2:
        const hError = validation.validateHeight(height);
        const wError = validation.validateWeight(weight);
        
        if (hError) {
          newErrors.height = hError;
          isValid = false;
        }
        if (wError) {
          newErrors.weight = wError;
          isValid = false;
        }
        break;
      case 3:
        const pError = validation.validatePhone(phoneNumber);
        if (pError) {
          newErrors.phoneNumber = pError;
          isValid = false;
        }
        if (!location.trim()) {
          newErrors.location = 'Location is required';
          isValid = false;
        }
        break;
      case 4:
        const clError = validation.validateCycleLength(cycleLength);
        if (clError) {
          newErrors.cycleLength = clError;
          isValid = false;
        }
        break;
    }

    setErrors(newErrors);
    if (!isValid && showAlert) {
      const firstError = Object.values(newErrors)[0];
      Alert.alert('Incomplete Form', firstError);
    }
    return isValid;
  };

  const navigateStep = (newStep: number) => {
    if (newStep < 1 || newStep > totalSteps) return;

    if (newStep > step && !validateStep(step, true)) return;

    // Animate transition
    Animated.timing(slideAnim, {
      toValue: newStep > step ? -20 : 20,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      setStep(newStep);
      slideAnim.setValue(newStep > step ? 20 : -20);
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
    });
  };

  const handleSave = async () => {
    try {
      setLoading(true);

      if (!validateStep(1, true) || !validateStep(2, true) || !validateStep(3, true) || !validateStep(4, true)) {
        setLoading(false);
        return;
      }

      const newErrors: Record<string, string> = {};
      if (partnerName || partnerPhone) {
        if (!partnerName) {
          Alert.alert('Validation Error', 'Partner name is required if phone is provided');
          setLoading(false);
          return;
        }
        const pPhoneError = validation.validatePhone(partnerPhone);
        if (pPhoneError) {
          Alert.alert('Validation Error', `Partner Phone: ${pPhoneError}`);
          setLoading(false);
          return;
        }
      }

      if (parentName || parentPhone) {
        if (!parentName) {
          Alert.alert('Validation Error', 'Parent name is required if phone is provided');
          setLoading(false);
          return;
        }
        const pPhoneError = validation.validatePhone(parentPhone);
        if (pPhoneError) {
          Alert.alert('Validation Error', `Parent Phone: ${pPhoneError}`);
          setLoading(false);
          return;
        }
      }

      let userValue = await storage.getUser();
      const firebaseUser = await storage.getFirebaseUser();

      // If user doesn't have an ID, retry createOrGetUser
      if (!userValue || !userValue.id) {
        if (firebaseUser && firebaseUser.uid && firebaseUser.email) {
          const createdUser = await api.createOrGetUser({
            firebaseId: firebaseUser.uid,
            email: firebaseUser.email,
            name: firebaseUser.displayName || name || undefined,
          });
          if (createdUser && createdUser.id) {
            await storage.setUser(createdUser);
            userValue = createdUser;
          }
        }
      }

      if (!userValue || !userValue.id) {
        Alert.alert('Error', 'Unable to connect to server. Please check your internet and login again.');
        setLoading(false);
        return;
      }

      const dobString = `${dobYear}-${dobMonth.padStart(2, '0')}-${dobDay.padStart(2, '0')}`;
      const birthDate = new Date(parseInt(dobYear, 10), parseInt(dobMonth, 10) - 1, parseInt(dobDay, 10));
      const today = new Date();

      if (birthDate > today) {
        Alert.alert('Invalid Date', 'Birth date cannot be in the future.');
        setLoading(false);
        return;
      }

      const calculatedAgeValue = calculateAge(dobYear, dobMonth, dobDay);
      if (calculatedAgeValue !== null && (calculatedAgeValue < 10 || calculatedAgeValue > 100)) {
        const confirm = await new Promise((resolve) => {
          Alert.alert(
            'Confirm Age',
            `You entered your age as ${calculatedAgeValue}. Is this correct?`,
            [
              { text: 'No, Re-enter', onPress: () => resolve(false), style: 'cancel' },
              { text: 'Yes, Correct', onPress: () => resolve(true) },
            ]
          );
        });
        if (!confirm) {
          setLoading(false);
          setStep(1);
          return;
        }
      }

      const updateData: any = {};
      if (name) updateData.name = name;
      if (dobString) updateData.dob = dobString;
      if (calculatedAgeValue !== null) updateData.age = calculatedAgeValue;
      if (location) updateData.location = location;
      if (phoneNumber) updateData.phoneNumber = phoneNumber;
      if (photoUrl) updateData.profilePic = photoUrl;
      if (height) updateData.height = parseFloat(height);
      if (weight) updateData.weight = parseFloat(weight);
      if (cycleLength) updateData.cycleLength = parseInt(cycleLength, 10);
      if (periodLength) updateData.periodLength = parseInt(periodLength, 10);

      const updatedUser = await api.updateProfile(userValue.id, updateData);

      // Save SOS Contacts
      const sosPromises = [];
      if (partnerName && partnerPhone) {
        sosPromises.push(api.addSOSContact({ userId: userValue.id, name: partnerName, phoneNumber: partnerPhone, relation: 'Partner' }));
      }
      if (parentName && parentPhone) {
        sosPromises.push(api.addSOSContact({ userId: userValue.id, name: parentName, phoneNumber: parentPhone, relation: 'Parent' }));
      }

      if (sosPromises.length > 0) {
        await Promise.all(sosPromises);
      }

      await storage.setUser(updatedUser);

      Alert.alert('Success', t('profile.logged_successfully'), [
        {
          text: 'OK',
          onPress: async () => {
            await storage.setOnboardingComplete();
            navigation.replace('MainApp');
          },
        },
      ]);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <Animated.View style={[styles.stepContainer, { transform: [{ translateX: slideAnim }] }]}>
            <Text style={styles.stepTitle}>Let's get to know you</Text>
            <Text style={styles.stepSubtitle}>Tell us your name and when you were born. This helps us personalize your harmony journey.</Text>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>FULL NAME</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter your name"
                placeholderTextColor="#B0BEC5"
                value={name}
                maxLength={32}
                onChangeText={(val) => {
                  setName(val);
                  if (errors.name) setErrors(prev => ({ ...prev, name: '' }));
                }}
              />
              {errors.name && <Text style={styles.errorText}>{errors.name}</Text>}
            </View>

            <View style={styles.dobContainer}>
              <View style={styles.dobInputGroup}>
                <Text style={styles.label}>DAY</Text>
                <TextInput
                  style={styles.dobInput}
                  placeholder="DD"
                  placeholderTextColor="#B0BEC5"
                  keyboardType="number-pad"
                  maxLength={2}
                  value={dobDay}
                  ref={dayRef}
                  onChangeText={(val) => {
                    if (val.length === 1 && parseInt(val, 10) >= 4) {
                      const formatted = `0${val}`;
                      setDobDay(formatted);
                      monthRef.current?.focus();
                    } else {
                      setDobDay(val);
                      if (val.length === 2) monthRef.current?.focus();
                    }
                  }}
                />
              </View>

              <View style={styles.dobInputGroup}>
                <Text style={styles.label}>MONTH</Text>
                <TextInput
                  style={styles.dobInput}
                  placeholder="MM"
                  placeholderTextColor="#B0BEC5"
                  keyboardType="number-pad"
                  maxLength={2}
                  value={dobMonth}
                  ref={monthRef}
                  onChangeText={(val) => {
                    if (val.length === 1 && parseInt(val, 10) >= 2) {
                      const formatted = `0${val}`;
                      setDobMonth(formatted);
                      yearRef.current?.focus();
                    } else {
                      setDobMonth(val);
                      if (val.length === 2) yearRef.current?.focus();
                    }
                  }}
                  onKeyPress={({ nativeEvent }) => {
                    if (nativeEvent.key === 'Backspace' && dobMonth === '') {
                      dayRef.current?.focus();
                    }
                  }}
                />
              </View>

              <View style={styles.dobInputGroup}>
                <Text style={styles.label}>YEAR</Text>
                <TextInput
                  style={styles.dobInput}
                  placeholder="YYYY"
                  placeholderTextColor="#B0BEC5"
                  keyboardType="number-pad"
                  maxLength={4}
                  value={dobYear}
                  ref={yearRef}
                  onChangeText={setDobYear}
                  onKeyPress={({ nativeEvent }) => {
                    if (nativeEvent.key === 'Backspace' && dobYear === '') {
                      monthRef.current?.focus();
                    }
                  }}
                />
              </View>
            </View>

          </Animated.View>
        );
      case 2:
        return (
          <Animated.View style={[styles.stepContainer, { transform: [{ translateX: slideAnim }] }]}>
            <Text style={styles.stepTitle}>Body Metrics</Text>
            <Text style={styles.stepSubtitle}>Essential stats for flow and health analysis.</Text>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>{t('profile.height_label')}</Text>
              <TextInput
                style={styles.input}
                placeholder="165"
                placeholderTextColor="#B0BEC5"
                keyboardType="decimal-pad"
                value={height}
                onChangeText={(val) => {
                  setHeight(val);
                  if (errors.height) setErrors(prev => ({ ...prev, height: '' }));
                }}
              />
              {errors.height && <Text style={styles.errorText}>{errors.height}</Text>}
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>{t('profile.weight_label')}</Text>
              <TextInput
                style={styles.input}
                placeholder="60"
                placeholderTextColor="#B0BEC5"
                keyboardType="decimal-pad"
                value={weight}
                onChangeText={(val) => {
                  setWeight(val);
                  if (errors.weight) setErrors(prev => ({ ...prev, weight: '' }));
                }}
              />
              {errors.weight && <Text style={styles.errorText}>{errors.weight}</Text>}
            </View>
          </Animated.View>
        );
      case 3:
        return (
          <Animated.View style={[styles.stepContainer, { transform: [{ translateX: slideAnim }] }]}>
            <Text style={styles.stepTitle}>Who are you?</Text>
            <Text style={styles.stepSubtitle}>Personalize your Sakthi experience.</Text>
            {/* <View style={styles.inputGroup}>
              <Text style={styles.label}>NAME</Text>
              <TextInput
                style={styles.input}
                placeholder="Sakthi"
                placeholderTextColor="#B0BEC5"
                value={name}
                onChangeText={setName}
              />
            </View> */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>PHONE NUMBER</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 9876543210"
                placeholderTextColor="#B0BEC5"
                keyboardType="phone-pad"
                value={phoneNumber}
                maxLength={15}
                onChangeText={(val) => {
                  setPhoneNumber(val);
                  if (errors.phoneNumber) setErrors(prev => ({ ...prev, phoneNumber: '' }));
                }}
              />
              {errors.phoneNumber && <Text style={styles.errorText}>{errors.phoneNumber}</Text>}
            </View>
            <View style={styles.inputGroup}>
              <View style={styles.labelRow}>
                <Text style={styles.label}>LOCATION</Text>
                <TouchableOpacity onPress={fetchLocation} disabled={fetchingLocation}>
                  {fetchingLocation ? (
                    <ActivityIndicator size="small" color="#7B5EA7" />
                  ) : (
                    <Text style={styles.autoLink}>Use Current Location</Text>
                  )}
                </TouchableOpacity>
              </View>
              <TextInput
                style={styles.input}
                placeholder="City, Country"
                placeholderTextColor="#B0BEC5"
                value={location}
                onChangeText={(val) => {
                  setLocation(val);
                  if (errors.location) setErrors(prev => ({ ...prev, location: '' }));
                }}
              />
              {errors.location && <Text style={styles.errorText}>{errors.location}</Text>}
            </View>
          </Animated.View>
        );
      case 4:
        return (
          <Animated.View style={[styles.stepContainer, { transform: [{ translateX: slideAnim }] }]}>
            <Text style={styles.stepTitle}>Cycle Details</Text>
            <Text style={styles.stepSubtitle}>Your regular period patterns.</Text>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>{t('profile.cycle_label')}</Text>
              <TextInput
                style={styles.input}
                placeholder="28"
                placeholderTextColor="#B0BEC5"
                keyboardType="number-pad"
                value={cycleLength}
                onChangeText={(val) => {
                  setCycleLength(val);
                  if (errors.cycleLength) setErrors(prev => ({ ...prev, cycleLength: '' }));
                }}
              />
              {errors.cycleLength && <Text style={styles.errorText}>{errors.cycleLength}</Text>}
            </View>
          </Animated.View>
        );
      case 5:
        return (
          <Animated.View style={[styles.stepContainer, { transform: [{ translateX: slideAnim }] }]}>
            <Text style={styles.stepTitle}>Safety Circle</Text>
            <Text style={styles.stepSubtitle}>Add your emergency contacts. The partner number is used to share your live location via WhatsApp during SOS. Both numbers can be called directly from the SOS page.</Text>

            <View style={styles.contactDivider}>
              <Text style={styles.dividerText}>PARTNER — WHATSAPP SOS</Text>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>PARTNER NAME</Text>
              <TextInput
                style={styles.input}
                placeholder="Partner's Name"
                placeholderTextColor="#B0BEC5"
                value={partnerName}
                maxLength={32}
                onChangeText={setPartnerName}
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>WHATSAPP NUMBER (with country code)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 9876543210"
                placeholderTextColor="#B0BEC5"
                keyboardType="phone-pad"
                value={partnerPhone}
                maxLength={15}
                onChangeText={(val) => {
                  setPartnerPhone(val);
                  if (errors.partnerPhone) setErrors(prev => ({ ...prev, partnerPhone: '' }));
                }}
              />
              {errors.partnerPhone && <Text style={styles.errorText}>{errors.partnerPhone}</Text>}
            </View>

            <View style={styles.contactDivider}>
              <Text style={styles.dividerText}>PARENT / FAMILY — CALL NUMBER</Text>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>PARENT NAME</Text>
              <TextInput
                style={styles.input}
                placeholder="Parent's Name"
                placeholderTextColor="#B0BEC5"
                value={parentName}
                maxLength={32}
                onChangeText={setParentName}
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>PHONE NUMBER (with country code)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 9876543210"
                placeholderTextColor="#B0BEC5"
                keyboardType="phone-pad"
                value={parentPhone}
                maxLength={15}
                onChangeText={(val) => {
                  setParentPhone(val);
                  if (errors.parentPhone) setErrors(prev => ({ ...prev, parentPhone: '' }));
                }}
              />
              {errors.parentPhone && <Text style={styles.errorText}>{errors.parentPhone}</Text>}
            </View>
          </Animated.View>
        );
      default:
        return null;
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topProgress}>
        {[1, 2, 3, 4, 5].map((s) => (
          <View
            key={s}
            style={[
              styles.progressDot,
              { backgroundColor: s <= step ? '#7B5EA7' : '#E2D8F7', width: s === step ? 30 : 10 }
            ]}
          />
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.headerIcons}>
            <AnimatedSparkle size={24} color="#7B5EA7" />
          </View>
        </View>

        {renderStep()}

        <View style={styles.footer}>
          {step > 1 && (
            <TouchableOpacity style={styles.backButton} onPress={() => navigateStep(step - 1)}>
              <Text style={styles.backButtonText}>Back</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[styles.saveButton, loading && styles.disabledButton, { flex: 1, marginLeft: step > 1 ? 15 : 0 }]}
            onPress={step === totalSteps ? handleSave : () => navigateStep(step + 1)}
            disabled={loading}
            activeOpacity={0.8}
          >
            <Text style={styles.saveButtonText}>
              {loading ? t('common.loading') : step === totalSteps ? 'Complete Setup' : 'Next Step'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3EDF9',
  },
  topProgress: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 20,
    backgroundColor: '#F3EDF9',
  },
  progressDot: {
    height: 8,
    borderRadius: 4,
    marginHorizontal: 4,
  },
  content: {
    padding: 24,
    flexGrow: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 30,
  },
  headerIcons: {
    alignItems: 'center',
  },
  stepContainer: {
    flex: 1,
    minHeight: 350,
  },
  stepTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: '#7B5EA7',
    marginBottom: 10,
    letterSpacing: -1,
  },
  stepSubtitle: {
    fontSize: 16,
    color: '#8B7BAD',
    fontWeight: '600',
    marginBottom: 40,
    lineHeight: 22,
  },
  form: {
    marginBottom: 20,
  },
  inputGroup: {
    marginBottom: 24,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  autoLink: {
    fontSize: 12,
    color: '#7B5EA7',
    fontWeight: '800',
    textDecorationLine: 'underline',
  },
  label: {
    fontSize: 13,
    fontWeight: '900',
    color: '#7B5EA7',
    marginBottom: 10,
    marginLeft: 4,
    letterSpacing: 1,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    fontSize: 17,
    color: '#1a1a1a',
    fontWeight: '600',
    borderWidth: 1.5,
    borderColor: '#E2D8F7',
    elevation: 2,
    shadowColor: '#7B5EA7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
  },
  errorText: {
    color: '#FF3B66',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 8,
    marginLeft: 10,
  },
  dobContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 30,
  },
  dobInputGroup: {
    flex: 1,
    marginHorizontal: 5,
  },
  dobInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    fontSize: 18,
    color: '#1a1a1a',
    fontWeight: '900',
    borderWidth: 1.5,
    borderColor: '#E2D8F7',
    textAlign: 'center',
    elevation: 2,
    shadowColor: '#7B5EA7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
  },
  agePreview: {
    backgroundColor: '#E2D8F7',
    padding: 15,
    borderRadius: 20,
    alignItems: 'center',
    marginTop: 10,
  },
  agePreviewText: {
    color: '#7B5EA7',
    fontSize: 16,
    fontWeight: '800',
  },
  footer: {
    flexDirection: 'row',
    marginTop: 'auto',
    paddingBottom: 20,
  },
  backButton: {
    backgroundColor: '#E2D8F7',
    padding: 20,
    borderRadius: 35,
    paddingHorizontal: 30,
    justifyContent: 'center',
  },
  backButtonText: {
    color: '#7B5EA7',
    fontSize: 16,
    fontWeight: '800',
  },
  saveButton: {
    backgroundColor: '#7B5EA7',
    padding: 20,
    borderRadius: 35,
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#7B5EA7',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
  },
  disabledButton: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  contactDivider: {
    marginVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#E2D8F7',
    paddingBottom: 5,
  },
  dividerText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#8B7BAD',
    letterSpacing: 2,
  },
});

export default ProfileSetupScreen;
