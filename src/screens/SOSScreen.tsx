import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, TouchableOpacity, ScrollView,
  Alert, Animated, Easing, Platform, Linking, ActivityIndicator,
  TextInput, Dimensions, PixelRatio,
} from 'react-native';
import Geolocation from '@react-native-community/geolocation';
import { useTranslation } from 'react-i18next';
import * as validation from '../utils/validation';
import { api, storage } from '../utils/api';
import Svg, { Path } from 'react-native-svg';

const { width } = Dimensions.get('window');
const guidelineBaseWidth = 375;
const _scale = width / guidelineBaseWidth;
const ms = (size: number, factor = 0.5) =>
  Math.round(PixelRatio.roundToNearestPixel(size + (_scale * size - size) * factor));

const RadarPulse = ({ scale, opacity }: { scale: Animated.Value, opacity: Animated.Value }) => (
  <Animated.View style={[styles.radarCircle, { transform: [{ scale }], opacity }]} />
);

const SOSScreen = () => {
  const { t } = useTranslation();

  // Animations
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const radar1Scale = useRef(new Animated.Value(1)).current;
  const radar1Opacity = useRef(new Animated.Value(0.5)).current;
  const radar2Scale = useRef(new Animated.Value(1)).current;
  const radar2Opacity = useRef(new Animated.Value(0.5)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  // State
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [emergencyContacts, setEmergencyContacts] = useState<any[]>([]);

  // Add/Edit contact form
  const [showForm, setShowForm] = useState(false);
  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formRelation, setFormRelation] = useState('Partner');
  const [nameError, setNameError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [savingContact, setSavingContact] = useState(false);
  const [editingContactId, setEditingContactId] = useState<number | null>(null);

  // Guide
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    loadData();

    // Pulse animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.05, duration: 800, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 800, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    ).start();

    // Radar
    const radarAnim = (scale: Animated.Value, opacity: Animated.Value, delay: number) =>
      Animated.loop(Animated.sequence([
        Animated.delay(delay),
        Animated.parallel([
          Animated.timing(scale, { toValue: 2, duration: 2500, easing: Easing.out(Easing.quad), useNativeDriver: true }),
          Animated.timing(opacity, { toValue: 0, duration: 2500, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        ]),
      ]));
    radarAnim(radar1Scale, radar1Opacity, 0).start();
    radarAnim(radar2Scale, radar2Opacity, 1250).start();

    // Entrance
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 20, friction: 7, useNativeDriver: true }),
    ]).start();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const profile = await api.getProfile();
      setUserProfile(profile);
      const contacts = await api.getSOSContacts();
      setEmergencyContacts(contacts || []);
    } catch (err) {
      console.error('Error loading SOS data:', err);
    } finally {
      setLoading(false);
    }
  };

  // ── Form Validation ──
  const validateName = (name: string) => {
    const error = validation.validateName(name);
    if (error) { setNameError(error); return false; }
    setNameError('');
    return true;
  };

  const validatePhone = (phone: string) => {
    const error = validation.validatePhone(phone);
    if (error) { setPhoneError(error); return false; }
    setPhoneError('');
    return true;
  };

  const handleSaveContact = async () => {
    const isNameValid = validateName(formName);
    const isPhoneValid = validatePhone(formPhone);
    if (!isNameValid || !isPhoneValid) {
      Alert.alert('Validation Error', !isNameValid ? nameError : phoneError);
      return;
    }

    try {
      setSavingContact(true);

      if (editingContactId) {
        // Update existing contact
        await api.updateSOSContact(editingContactId, {
          name: formName.trim(),
          phoneNumber: formPhone.trim(),
          relation: formRelation,
        });
        Alert.alert('Updated', `${formName.trim()} has been updated.`);
      } else {
        // Add new contact
        const userId = await storage.getUserId();
        await api.addSOSContact({
          userId: userId!,
          name: formName.trim(),
          phoneNumber: formPhone.trim(),
          relation: formRelation,
        });
        Alert.alert('Saved', `${formName.trim()} has been added as your SOS contact.`);
      }

      // Reload contacts
      const contacts = await api.getSOSContacts();
      setEmergencyContacts(contacts || []);
      setShowForm(false);
      setFormName('');
      setFormPhone('');
      setFormRelation('Partner');
      setEditingContactId(null);
    } catch (err) {
      Alert.alert('Error', 'Failed to save contact. Please try again.');
    } finally {
      setSavingContact(false);
    }
  };

  // ... (Rest of the file remains same, I will use replace_file_content for the rest if needed or just write complete file)
  // I will write the complete file to be safe.
  // ... (continuing from previous snippet)

  // ── SOS Handler ──
  const handleSOS = async () => {
    if (sending) return;
    if (emergencyContacts.length === 0) {
      Alert.alert('No Contacts', 'Please add at least one SOS contact first.');
      return;
    }

    try {
      setSending(true);

      if (Platform.OS === 'ios') Geolocation.requestAuthorization();

      let latitude: number | null = null;
      let longitude: number | null = null;
      try {
        const position: any = await new Promise((resolve, reject) => {
          Geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 10000 });
        });
        latitude = position.coords.latitude;
        longitude = position.coords.longitude;
      } catch (e) {
        console.warn('Geolocation failed:', e);
      }

      // Pick the primary contact (Partner first, then any)
      const primaryContact = emergencyContacts.find((c: any) => c.relation === 'Partner') || emergencyContacts[0];
      const cleanNumber = primaryContact.phoneNumber.replace(/[^\d]/g, '');

      let message = `🚨 *EMERGENCY SOS* 🚨\n\nI need help right now!\n\n👤 From: ${userProfile?.name || 'Sakthi User'}`;
      if (latitude && longitude) {
        message += `\n\n📍 *My Location:*\nhttps://www.google.com/maps?q=${latitude},${longitude}\n\n⚠️ Please open WhatsApp and I'll share my live location with you.`;
      } else {
        message += `\n\n⚠️ Could not get GPS location. Please contact me immediately!`;
      }
      message += `\n\n🕐 Sent at: ${new Date().toLocaleTimeString()}`;

      const whatsappUrl = `whatsapp://send?phone=${cleanNumber}&text=${encodeURIComponent(message)}`;
      try {
        const canOpen = await Linking.canOpenURL(whatsappUrl);
        if (canOpen) {
          await Linking.openURL(whatsappUrl);
        } else {
          await Linking.openURL(`https://wa.me/${cleanNumber}?text=${encodeURIComponent(message)}`);
        }
      } catch {
        try { await Linking.openURL(`sms:${cleanNumber}&body=${encodeURIComponent(message)}`); }
        catch { Alert.alert('Error', 'Could not open WhatsApp or SMS.'); }
      }
    } catch (err) {
      Alert.alert('Error', 'SOS failed. Please call emergency services manually.');
      Linking.openURL('tel:112');
    } finally {
      setSending(false);
    }
  };

  const callContact = (phone: string) => {
    const cleaned = phone.replace(/[^\d]/g, '');
    Linking.openURL(`tel:${cleaned}`).catch(() => Alert.alert('Error', 'Unable to open dialer'));
  };

  const getAuthorities = () => {
    const loc = userProfile?.location?.toLowerCase() || '';
    if (loc.includes('india')) {
      return [
        { name: 'Police', number: '100' },
        { name: 'Women Helpline', number: '1091' },
        { name: 'Ambulance', number: '108' },
      ];
    }
    return [{ name: 'Emergency', number: '112' }];
  };

  const authorities = getAuthorities();
  const hasContacts = emergencyContacts.length > 0;

  const ShieldIcon = ({ size = 24, color = '#FF4444' }) => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </Svg>
  );

  return (
    <SafeAreaView style={styles.container}>
      {loading ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color="#7B5EA7" />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>

            {/* Header */}
            <View style={styles.header}>
              <View style={styles.headerTop}>
                <View>
                  <Text style={styles.headerTitle}>Emergency SOS</Text>
                  <Text style={styles.headerSubtitle}>Safety assistance is active</Text>
                </View>
                <View style={styles.headerIcon}>
                  <ShieldIcon size={40} color="#7B5EA7" />
                </View>
              </View>
            </View>

            {/* ── SOS Button (TOP) ── */}
            <View style={styles.sosContainer}>
              <View style={styles.radarContainer}>
                <RadarPulse scale={radar1Scale} opacity={radar1Opacity} />
                <RadarPulse scale={radar2Scale} opacity={radar2Opacity} />
              </View>
              <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
                <TouchableOpacity
                  style={[styles.sosButton, sending && { opacity: 0.7 }, !hasContacts && { opacity: 0.5 }]}
                  onPress={handleSOS}
                  activeOpacity={0.8}
                  disabled={sending || !hasContacts}
                >
                  <View style={styles.sosButtonGradient}>
                    {sending ? <ActivityIndicator color="#FFF" size="large" /> : <Text style={styles.sosButtonText}>SOS</Text>}
                  </View>
                </TouchableOpacity>
              </Animated.View>
              <Text style={styles.sosHint}>
                {!hasContacts ? 'Add contacts first' : sending ? 'Getting location...' : 'Tap to send WhatsApp SOS'}
              </Text>
            </View>

            {/* ── How It Works Guide ── */}
            <TouchableOpacity style={styles.guideToggle} onPress={() => setShowGuide(!showGuide)}>
              <Text style={styles.guideToggleText}>How does SOS work?</Text>
              <Text style={styles.guideArrow}>{showGuide ? '▲' : '▼'}</Text>
            </TouchableOpacity>
            {showGuide && (
              <View style={styles.guideBox}>
                <View style={styles.guideStep}>
                  <View style={styles.guideStepNum}><Text style={styles.guideStepNumText}>1</Text></View>
                  <Text style={styles.guideStepText}>Add your partner and parent/guardian numbers below with exactly 10 digits</Text>
                </View>
                <View style={styles.guideStep}>
                  <View style={styles.guideStepNum}><Text style={styles.guideStepNumText}>2</Text></View>
                  <Text style={styles.guideStepText}>Press the big red SOS button above when you need help</Text>
                </View>
                <View style={styles.guideStep}>
                  <View style={styles.guideStepNum}><Text style={styles.guideStepNumText}>3</Text></View>
                  <Text style={styles.guideStepText}>WhatsApp opens with your GPS location and emergency message pre-filled</Text>
                </View>
                <View style={styles.guideStep}>
                  <View style={styles.guideStepNum}><Text style={styles.guideStepNumText}>4</Text></View>
                  <Text style={styles.guideStepText}>Send the message, then tap + in WhatsApp to share your Live Location</Text>
                </View>
                <View style={styles.guideTip}>
                  <Text style={styles.guideTipText}>Tip: Tap any contact card below to call them directly through your dialer!</Text>
                </View>
              </View>
            )}

            {/* ── WhatsApp Number ── */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>WhatsApp SOS Number</Text>
              <Text style={styles.sectionSubtitle}>Location is shared via WhatsApp to this number</Text>
              {(() => {
                const partnerContact = emergencyContacts.find((c: any) => c.relation === 'Partner');
                if (partnerContact) {
                  return (
                    <View style={styles.whatsappCard}>
                      <View style={styles.sosContactLeft}>
                        <View style={[styles.sosContactAvatar, { backgroundColor: '#E8F5E9' }]}>
                          <Text style={[styles.sosContactAvatarText, { color: '#25D366' }]}>W</Text>
                        </View>
                        <View style={styles.sosContactInfo}>
                          <Text style={styles.sosContactName}>{partnerContact.name}</Text>
                          <Text style={styles.sosContactRelation}>WhatsApp SOS Contact</Text>
                          <Text style={styles.sosContactPhone}>{partnerContact.phoneNumber}</Text>
                        </View>
                      </View>
                      <TouchableOpacity style={styles.editContactBtn} onPress={() => {
                        setEditingContactId(partnerContact.id);
                        setFormName(partnerContact.name);
                        setFormPhone(partnerContact.phoneNumber);
                        setFormRelation('Partner');
                        setShowForm(true);
                      }}>
                        <Text style={styles.editContactBtnText}>Edit</Text>
                      </TouchableOpacity>
                    </View>
                  );
                }
                return (
                  <View style={styles.emptyCard}>
                    <Text style={styles.emptyText}>No WhatsApp contact set.</Text>
                    <Text style={styles.emptySubtext}>Add a partner during onboarding or tap below</Text>
                    <TouchableOpacity style={styles.addContactBtn} onPress={() => { setFormRelation('Partner'); setShowForm(true); }}>
                      <Text style={styles.addContactBtnText}>+ Add WhatsApp Contact</Text>
                    </TouchableOpacity>
                  </View>
                );
              })()}
            </View>

            {/* ── Tap to Call Numbers ── */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <View>
                  <Text style={styles.sectionTitle}>Tap to Call</Text>
                  <Text style={styles.sectionSubtitle}>Tap a contact to call via phone dialer</Text>
                </View>
                {emergencyContacts.length < 2 && (
                  <TouchableOpacity style={styles.addBtn} onPress={() => setShowForm(true)}>
                    <Text style={styles.addBtnText}>+ Add</Text>
                  </TouchableOpacity>
                )}
              </View>

              {hasContacts ? (
                emergencyContacts.map((contact: any, idx: number) => (
                  <TouchableOpacity
                    key={idx}
                    style={styles.sosContactCard}
                    onPress={() => callContact(contact.phoneNumber)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.sosContactLeft}>
                      <View style={[styles.sosContactAvatar, { backgroundColor: idx === 0 ? '#E8F5E9' : '#E3F2FD' }]}>
                        <Text style={[styles.sosContactAvatarText, { color: idx === 0 ? '#4CAF50' : '#2196F3' }]}>
                          {contact.name?.charAt(0)?.toUpperCase() || '?'}
                        </Text>
                      </View>
                      <View style={styles.sosContactInfo}>
                        <Text style={styles.sosContactName}>{contact.name}</Text>
                        <Text style={styles.sosContactRelation}>{contact.relation}</Text>
                        <Text style={styles.sosContactPhone}>{contact.phoneNumber}</Text>
                      </View>
                    </View>
                    <View style={styles.contactActions}>
                      <TouchableOpacity style={styles.editContactBtn} onPress={() => {
                        setEditingContactId(contact.id);
                        setFormName(contact.name);
                        setFormPhone(contact.phoneNumber);
                        setFormRelation(contact.relation || 'Partner');
                        setShowForm(true);
                      }}>
                        <Text style={styles.editContactBtnText}>Edit</Text>
                      </TouchableOpacity>
                      <View style={styles.callBtn}>
                        <Text style={styles.callBtnText}>Call</Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))
              ) : (
                <View style={styles.emptyCard}>
                  <Text style={styles.emptyText}>No contacts added yet.</Text>
                  <Text style={styles.emptySubtext}>These are set during onboarding. You can add them here too.</Text>
                  <TouchableOpacity style={styles.addContactBtn} onPress={() => setShowForm(true)}>
                    <Text style={styles.addContactBtnText}>+ Add Contact</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            {/* ── Add/Edit Contact Form ── */}
            {showForm && (
              <View style={styles.formCard}>
                <Text style={styles.formTitle}>{editingContactId ? 'Edit Contact' : 'Add SOS Contact'}</Text>

                <Text style={styles.formLabel}>Name</Text>
                <TextInput
                  style={[styles.formInput, nameError ? styles.inputError : null]}
                  placeholder="e.g., Ravi Kumar"
                  placeholderTextColor="#aaa"
                  value={formName}
                  maxLength={32}
                  onChangeText={(t) => { setFormName(t); if (nameError) validateName(t); }}
                  onBlur={() => validateName(formName)}
                />
                {nameError ? <Text style={styles.errorText}>{nameError}</Text> : null}

                <Text style={[styles.formLabel, { marginTop: ms(14) }]}>Phone Number (10-15 digits)</Text>
                <TextInput
                  style={[styles.formInput, phoneError ? styles.inputError : null]}
                  placeholder="e.g. 9876543210"
                  placeholderTextColor="#aaa"
                  value={formPhone}
                  onChangeText={(t) => { setFormPhone(t); if (phoneError) validatePhone(t); }}
                  onBlur={() => validatePhone(formPhone)}
                  keyboardType="phone-pad"
                  maxLength={15}
                />
                {phoneError ? <Text style={styles.errorText}>{phoneError}</Text> : null}
                <Text style={styles.formHint}>Please enter 10 to 15 digits</Text>

                <Text style={[styles.formLabel, { marginTop: ms(14) }]}>Relation</Text>
                <View style={styles.relationRow}>
                  {['Partner', 'Parent', 'Guardian', 'Friend'].map(rel => (
                    <TouchableOpacity
                      key={rel}
                      style={[styles.relationChip, formRelation === rel && styles.relationChipActive]}
                      onPress={() => setFormRelation(rel)}
                    >
                      <Text style={[styles.relationChipText, formRelation === rel && styles.relationChipTextActive]}>{rel}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={styles.formBtnRow}>
                  <TouchableOpacity style={styles.cancelFormBtn} onPress={() => { setShowForm(false); setNameError(''); setPhoneError(''); setEditingContactId(null); }}>
                    <Text style={styles.cancelFormBtnText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.saveFormBtn} onPress={handleSaveContact} disabled={savingContact}>
                    <Text style={styles.saveFormBtnText}>{savingContact ? 'Saving...' : editingContactId ? 'Update Contact' : 'Save Contact'}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* ── Local Authorities ── */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Local Authorities</Text>
              {authorities.map((auth, i) => (
                <TouchableOpacity key={i} style={[styles.authCard]} onPress={() => callContact(auth.number)}>
                  <View style={styles.contactInfo}>
                    <Text style={styles.contactName}>{auth.name}</Text>
                    <Text style={styles.contactRelation}>Official</Text>
                  </View>
                  <Text style={styles.authNumber}>{auth.number}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* ── Period Pain Relief ── */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Period Pain Relief</Text>
              <View style={styles.remedyCard}>
                <Text style={styles.remedyTitle}>Hot Compress</Text>
                <Text style={styles.remedyText}>Apply a heating pad to lower abdomen for 15-20 min. Heat relaxes uterine muscles.</Text>
              </View>
              <View style={styles.remedyCard}>
                <Text style={styles.remedyTitle}>4-7-8 Breathing</Text>
                <Text style={styles.remedyText}>Breathe IN 4s, HOLD 7s, OUT 8s. Repeat 4 times. Reduces pain perception.</Text>
              </View>
              <View style={styles.remedyCard}>
                <Text style={styles.remedyTitle}>Hydration & Diet</Text>
                <Text style={styles.remedyText}>Warm water, ginger tea. Avoid caffeine & salty foods. Anti-inflammatory: turmeric, omega-3.</Text>
              </View>
            </View>

            {/* ── When to See Doctor ── */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>When to See a Doctor</Text>
              <View style={styles.redFlagCard}>
                <Text style={styles.redFlagItem}>Bleeding for more than 7 days</Text>
                <Text style={styles.redFlagItem}>Soaking a pad/tampon every hour</Text>
                <Text style={styles.redFlagItem}>Severe pain not relieved by OTC meds</Text>
                <Text style={styles.redFlagItem}>Fainting or dizziness during period</Text>
                <Text style={styles.redFlagItem}>Missing 3+ periods in a row</Text>
              </View>
              <View style={styles.doctorNote}>
                <Text style={styles.doctorNoteText}>These could indicate endometriosis, PCOS, fibroids, or thyroid issues. Don't hesitate to consult a gynecologist.</Text>
              </View>
            </View>
          </Animated.View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3EDF9' },
  content: { padding: ms(20), paddingBottom: ms(40) },
  loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F3EDF9' },

  // Header
  header: { marginBottom: ms(20), marginTop: ms(10) },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerIcon: { padding: ms(10) },
  headerTitle: { fontSize: ms(30), fontWeight: '900', color: '#7B5EA7' },
  headerSubtitle: { fontSize: ms(14), color: '#8B7BAD', fontWeight: '600', marginTop: ms(4) },

  // Guide
  guideToggle: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: '#E8F5E9', padding: ms(14), borderRadius: ms(16), marginBottom: ms(12),
    borderWidth: 1, borderColor: '#C8E6C9',
  },
  guideToggleText: { fontSize: ms(14), fontWeight: '800', color: '#2E7D32' },
  guideArrow: { fontSize: ms(12), color: '#2E7D32', fontWeight: '800' },
  guideBox: {
    backgroundColor: '#FFF', borderRadius: ms(18), padding: ms(18), marginBottom: ms(20),
    borderWidth: 1, borderColor: '#E2D8F7',
  },
  guideStep: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: ms(14) },
  guideStepNum: {
    width: ms(26), height: ms(26), borderRadius: ms(13), backgroundColor: '#7B5EA7',
    justifyContent: 'center', alignItems: 'center', marginRight: ms(12), marginTop: ms(1),
  },
  guideStepNumText: { color: '#FFF', fontSize: ms(13), fontWeight: '900' },
  guideStepText: { flex: 1, fontSize: ms(13), color: '#444', fontWeight: '600', lineHeight: ms(20) },
  guideTip: { backgroundColor: '#FFF8E1', padding: ms(12), borderRadius: ms(12), marginTop: ms(4) },
  guideTipText: { fontSize: ms(12), color: '#F57F17', fontWeight: '700' },

  // Section
  section: { marginBottom: ms(30) },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: ms(12) },
  sectionTitle: { fontSize: ms(18), fontWeight: '800', color: '#7B5EA7', marginBottom: ms(4) },
  sectionSubtitle: { fontSize: ms(12), color: '#8B7BAD', fontWeight: '600', marginBottom: ms(14), lineHeight: ms(18) },

  // WhatsApp card
  whatsappCard: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: '#FFF', borderRadius: ms(20), padding: ms(16),
    borderWidth: 1.5, borderColor: '#25D366',
    shadowColor: '#25D366', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 10, elevation: 3,
  },
  whatsappBadge: {
    backgroundColor: '#25D366', paddingHorizontal: ms(14), paddingVertical: ms(8), borderRadius: ms(14),
  },
  whatsappBadgeText: { color: '#FFF', fontSize: ms(11), fontWeight: '900' },
  addBtn: {
    backgroundColor: '#7B5EA7', paddingHorizontal: ms(16), paddingVertical: ms(8),
    borderRadius: ms(14), marginBottom: ms(12),
  },
  addBtnText: { color: '#FFF', fontSize: ms(12), fontWeight: '800' },

  // SOS Contact Cards (tappable to call)
  sosContactCard: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: '#FFF', borderRadius: ms(20), padding: ms(16), marginBottom: ms(12),
    borderWidth: 1.5, borderColor: '#E2D8F7',
    shadowColor: '#7B5EA7', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 10, elevation: 3,
  },
  sosContactLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  sosContactAvatar: {
    width: ms(48), height: ms(48), borderRadius: ms(24),
    justifyContent: 'center', alignItems: 'center', marginRight: ms(14),
  },
  sosContactAvatarText: { fontSize: ms(20), fontWeight: '900' },
  sosContactInfo: { flex: 1 },
  sosContactName: { fontSize: ms(16), fontWeight: '800', color: '#333' },
  sosContactRelation: {
    fontSize: ms(10), fontWeight: '800', color: '#8B7BAD',
    textTransform: 'uppercase', letterSpacing: 1, marginTop: ms(2),
  },
  sosContactPhone: { fontSize: ms(14), fontWeight: '700', color: '#7B5EA7', marginTop: ms(4) },
  callBtnContainer: { marginLeft: ms(10) },
  callBtn: {
    backgroundColor: '#4CAF50', paddingHorizontal: ms(18), paddingVertical: ms(10),
    borderRadius: ms(14),
  },
  callBtnText: { color: '#FFF', fontSize: ms(13), fontWeight: '900' },
  contactActions: { flexDirection: 'row', alignItems: 'center', gap: ms(8), marginLeft: ms(10) },
  editContactBtn: {
    backgroundColor: '#FFF3E0', paddingHorizontal: ms(14), paddingVertical: ms(10),
    borderRadius: ms(14), borderWidth: 1, borderColor: '#FFB74D',
  },
  editContactBtnText: { color: '#E65100', fontSize: ms(12), fontWeight: '800' },

  // Empty state
  emptyCard: {
    backgroundColor: '#FFF', borderRadius: ms(20), padding: ms(24),
    alignItems: 'center', borderWidth: 1, borderColor: '#E2D8F7',
  },
  emptyText: { fontSize: ms(15), fontWeight: '700', color: '#555', textAlign: 'center' },
  emptySubtext: { fontSize: ms(12), color: '#8B7BAD', textAlign: 'center', marginTop: ms(8), lineHeight: ms(18) },
  addContactBtn: {
    marginTop: ms(16), backgroundColor: '#7B5EA7', paddingHorizontal: ms(24), paddingVertical: ms(12),
    borderRadius: ms(16),
  },
  addContactBtnText: { color: '#FFF', fontSize: ms(14), fontWeight: '800' },

  // Form
  formCard: {
    backgroundColor: '#FFF', borderRadius: ms(20), padding: ms(20), marginBottom: ms(20),
    borderWidth: 1, borderColor: '#E2D8F7',
    shadowColor: '#7B5EA7', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 12, elevation: 3,
  },
  formTitle: { fontSize: ms(16), fontWeight: '900', color: '#7B5EA7', marginBottom: ms(16) },
  formLabel: {
    fontSize: ms(11), fontWeight: '800', color: '#7B5EA7',
    letterSpacing: 1, textTransform: 'uppercase', marginBottom: ms(6),
  },
  formInput: {
    backgroundColor: '#F9F5FC', borderRadius: ms(14), padding: ms(14),
    fontSize: ms(15), fontWeight: '600', color: '#333',
    borderWidth: 1.5, borderColor: '#E2D8F7',
  },
  inputError: { borderColor: '#FF4444', backgroundColor: '#FFF5F5' },
  errorText: { fontSize: ms(11), color: '#FF4444', fontWeight: '700', marginTop: ms(4), marginLeft: ms(4) },
  formHint: { fontSize: ms(11), color: '#8B7BAD', fontWeight: '600', marginTop: ms(6), marginLeft: ms(4) },
  relationRow: { flexDirection: 'row', flexWrap: 'wrap', gap: ms(8), marginTop: ms(6) },
  relationChip: {
    paddingHorizontal: ms(16), paddingVertical: ms(8), borderRadius: ms(20),
    borderWidth: 1.5, borderColor: '#E2D8F7', backgroundColor: '#F9F5FC',
  },
  relationChipActive: { backgroundColor: '#7B5EA7', borderColor: '#7B5EA7' },
  relationChipText: { fontSize: ms(12), fontWeight: '700', color: '#7B5EA7' },
  relationChipTextActive: { color: '#FFF' },
  formBtnRow: { flexDirection: 'row', marginTop: ms(18), gap: ms(10) },
  cancelFormBtn: {
    flex: 1, backgroundColor: '#F3EDF9', paddingVertical: ms(14), borderRadius: ms(14),
    alignItems: 'center', borderWidth: 1, borderColor: '#E2D8F7',
  },
  cancelFormBtnText: { fontSize: ms(14), fontWeight: '800', color: '#7B5EA7' },
  saveFormBtn: {
    flex: 2, backgroundColor: '#7B5EA7', paddingVertical: ms(14), borderRadius: ms(14),
    alignItems: 'center', shadowColor: '#7B5EA7', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
  },
  saveFormBtnText: { fontSize: ms(14), fontWeight: '900', color: '#FFF', letterSpacing: 1 },

  // SOS Button
  sosContainer: { width: '100%', alignItems: 'center', marginBottom: ms(40), height: ms(280), justifyContent: 'center' },
  radarContainer: {
    position: 'absolute', width: '100%', height: ms(250),
    justifyContent: 'center', alignItems: 'center',
  },
  radarCircle: {
    position: 'absolute', width: ms(150), height: ms(150),
    borderRadius: ms(75), borderWidth: 2, borderColor: '#FF4444',
  },
  sosButton: {
    width: ms(160), height: ms(160), borderRadius: ms(80), elevation: 25,
    shadowColor: '#FF4444', shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.4, shadowRadius: 20,
  },
  sosButtonGradient: {
    width: ms(160), height: ms(160), borderRadius: ms(80), backgroundColor: '#FF4444',
    justifyContent: 'center', alignItems: 'center', borderWidth: 8, borderColor: '#E2D8F7',
  },
  sosButtonText: { fontSize: ms(40), fontWeight: '900', color: '#FFF', letterSpacing: 1 },
  sosHint: {
    marginTop: ms(30), fontSize: ms(14), color: '#FF4444',
    fontWeight: 'bold', textTransform: 'uppercase', textAlign: 'center',
  },

  // Authority cards
  authCard: {
    backgroundColor: '#FFF', borderRadius: ms(18), padding: ms(16),
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginBottom: ms(10), borderWidth: 1, borderColor: '#FFEBEE',
    elevation: 2, shadowColor: '#FF4444', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6,
  },
  contactInfo: { flex: 1 },
  contactName: { fontSize: ms(15), fontWeight: '700', color: '#1a1a1a' },
  contactRelation: { fontSize: ms(10), color: '#888', fontWeight: '700', textTransform: 'uppercase', marginTop: ms(2) },
  authNumber: { fontSize: ms(18), fontWeight: '900', color: '#FF4444' },

  // Remedies
  remedyCard: {
    backgroundColor: '#FFF', borderRadius: ms(18), padding: ms(16), marginBottom: ms(10),
    borderWidth: 1, borderColor: '#E2D8F7',
  },
  remedyTitle: { fontSize: ms(14), fontWeight: '800', color: '#7B5EA7', marginBottom: ms(6) },
  remedyText: { fontSize: ms(13), color: '#555', lineHeight: ms(20), fontWeight: '500' },

  // Red flags
  redFlagCard: {
    backgroundColor: '#FFF5F5', borderRadius: ms(18), padding: ms(16),
    borderWidth: 1, borderColor: '#FFCDD2', marginBottom: ms(10),
  },
  redFlagItem: { fontSize: ms(13), color: '#C62828', lineHeight: ms(24), fontWeight: '600' },
  doctorNote: {
    backgroundColor: '#E8F5E9', borderRadius: ms(14), padding: ms(14),
    borderLeftWidth: 4, borderLeftColor: '#4CAF50',
  },
  doctorNoteText: { fontSize: ms(12), color: '#2E7D32', lineHeight: ms(18), fontWeight: '600' },
});

export default SOSScreen;
