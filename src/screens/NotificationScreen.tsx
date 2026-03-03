import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl, Switch, Alert } from 'react-native';
import { useTranslation } from 'react-i18next';
import { BellIcon } from '../components/MenstruationIcons';
import { api } from '../utils/api';
import AsyncStorage from '@react-native-async-storage/async-storage';

const NotificationScreen = ({ navigation }: any) => {
  const { t } = useTranslation();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Notification Preferences State
  const [notifyPeriod3Days, setNotifyPeriod3Days] = useState(true);
  const [notifyPeriod1Day, setNotifyPeriod1Day] = useState(true);
  const [notifyHealthTips, setNotifyHealthTips] = useState(true);
  const [notifyLogging, setNotifyLogging] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);

  useEffect(() => {
    loadNotificationsAndPrefs();
  }, []);

  const loadNotificationsAndPrefs = async () => {
    try {
      const data = await api.getNotifications();
      setNotifications(data || []);

      const userDataStr = await AsyncStorage.getItem('user_data');
      if (userDataStr) {
        const user = JSON.parse(userDataStr);
        if (user?.id) {
          const profile = await api.getProfile(user.id);
          if (profile) {
            setNotifyPeriod3Days(profile.notifyPeriod3Days ?? true);
            setNotifyPeriod1Day(profile.notifyPeriod1Day ?? true);
            setNotifyHealthTips(profile.notifyHealthTips ?? true);
            setNotifyLogging(profile.notifyLogging ?? false);
          }
        }
      }
    } catch (err) {
      console.error('Error loading notifications or prefs:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleTogglePref = async (key: string, value: boolean) => {
    try {
      setSavingPrefs(true);

      // Update local state immediately for snappy UI
      if (key === 'notifyPeriod3Days') setNotifyPeriod3Days(value);
      if (key === 'notifyPeriod1Day') setNotifyPeriod1Day(value);
      if (key === 'notifyHealthTips') setNotifyHealthTips(value);
      if (key === 'notifyLogging') setNotifyLogging(value);

      const userDataStr = await AsyncStorage.getItem('user_data');
      if (userDataStr) {
        const user = JSON.parse(userDataStr);
        if (user?.id) {
          await api.updateProfile(user.id, { [key]: value });
        }
      }
    } catch (err) {
      console.error('Error saving preference:', err);
      Alert.alert(t('common.error', 'Error'), t('notifications.save_error', 'Failed to save preference'));

      // Revert state on failure
      if (key === 'notifyPeriod3Days') setNotifyPeriod3Days(!value);
      if (key === 'notifyPeriod1Day') setNotifyPeriod1Day(!value);
      if (key === 'notifyHealthTips') setNotifyHealthTips(!value);
      if (key === 'notifyLogging') setNotifyLogging(!value);
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleMarkRead = async (id: number) => {
    try {
      await api.markNotificationRead(id);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    } catch (err) {
      console.error('Error marking notification as read:', err);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadNotificationsAndPrefs();
  };

  const getTypeIcon = (type: string) => {
    switch (type?.toLowerCase()) {
      case 'period': return '🔴';
      case 'ovulation': return '🟢';
      case 'medication': return '💊';
      case 'reminder': return '📝';
      case 'insight': return '🎉';
      case 'alert': return '⚠️';
      default: return '🔔';
    }
  };

  const formatTime = (dateStr: string) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (diffHrs < 1) return 'Just now';
    if (diffHrs < 24) return `${diffHrs}h ago`;
    if (diffDays === 1) return 'Yesterday';
    return `${diffDays}d ago`;
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Text style={styles.backButtonText}>✕</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{t('notifications.title')}</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#7B5EA7" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Text style={styles.backButtonText}>✕</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('notifications.title')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#7B5EA7" />}
      >
        <View style={styles.preferencesCard}>
          <Text style={styles.preferencesTitle}>{t('notifications.preferences', 'Notification Settings')}</Text>

          <View style={styles.prefRow}>
            <View style={styles.prefTextContainer}>
              <Text style={styles.prefLabel}>{t('notifications.pref_3days', '3 Days Before Period')}</Text>
              <Text style={styles.prefDesc}>{t('notifications.pref_3days_desc', 'Get reminded before your cycle begins')}</Text>
            </View>
            <Switch
              value={notifyPeriod3Days}
              onValueChange={(val) => handleTogglePref('notifyPeriod3Days', val)}
              trackColor={{ false: '#E2D8F7', true: '#7B5EA7' }}
              disabled={savingPrefs}
            />
          </View>

          <View style={styles.prefRow}>
            <View style={styles.prefTextContainer}>
              <Text style={styles.prefLabel}>{t('notifications.pref_1day', '1 Day Before Period')}</Text>
              <Text style={styles.prefDesc}>{t('notifications.pref_1day_desc', 'Final reminder for tomorrow')}</Text>
            </View>
            <Switch
              value={notifyPeriod1Day}
              onValueChange={(val) => handleTogglePref('notifyPeriod1Day', val)}
              trackColor={{ false: '#E2D8F7', true: '#7B5EA7' }}
              disabled={savingPrefs}
            />
          </View>

          <View style={styles.prefRow}>
            <View style={styles.prefTextContainer}>
              <Text style={styles.prefLabel}>{t('notifications.pref_health', 'Health Tips')}</Text>
              <Text style={styles.prefDesc}>{t('notifications.pref_health_desc', 'Receive phase-based wellness advice')}</Text>
            </View>
            <Switch
              value={notifyHealthTips}
              onValueChange={(val) => handleTogglePref('notifyHealthTips', val)}
              trackColor={{ false: '#E2D8F7', true: '#7B5EA7' }}
              disabled={savingPrefs}
            />
          </View>

          <View style={[styles.prefRow, { borderBottomWidth: 0, paddingBottom: 0 }]}>
            <View style={styles.prefTextContainer}>
              <Text style={styles.prefLabel}>{t('notifications.pref_logging', 'Daily Logging Reminder')}</Text>
              <Text style={styles.prefDesc}>{t('notifications.pref_logging_desc', 'Evening reminder to log your mood & flow')}</Text>
            </View>
            <Switch
              value={notifyLogging}
              onValueChange={(val) => handleTogglePref('notifyLogging', val)}
              trackColor={{ false: '#E2D8F7', true: '#7B5EA7' }}
              disabled={savingPrefs}
            />
          </View>
        </View>

        <Text style={styles.recentTitle}>{t('notifications.recent', 'Recent Notifications')}</Text>

        {notifications.length > 0 ? (
          notifications.map((item: any) => (
            <TouchableOpacity
              key={item.id}
              style={[styles.notificationCard, item.read && styles.notificationRead]}
              activeOpacity={0.7}
              onPress={() => handleMarkRead(item.id)}
            >
              <View style={styles.iconCircle}>
                <Text style={styles.typeIcon}>{getTypeIcon(item.type)}</Text>
              </View>
              <View style={styles.textContainer}>
                <Text style={[styles.notifTitle, item.read && styles.notifTitleRead]}>{item.title || item.message}</Text>
                <Text style={styles.notifMessage}>{item.message}</Text>
                <Text style={styles.notifTime}>{formatTime(item.createdAt)}</Text>
              </View>
              {!item.read && <View style={styles.unreadDot} />}
            </TouchableOpacity>
          ))
        ) : (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconCircle}>
              <BellIcon size={40} color="#CCC" />
            </View>
            <Text style={styles.emptyTitle}>{t('notifications.empty_title')}</Text>
            <Text style={styles.emptyText}>{t('notifications.empty_text')}</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3EDF9',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2D8F7',
  },
  backButton: {
    padding: 10,
    width: 40,
  },
  backButtonText: {
    fontSize: 22,
    color: '#7B5EA7',
    fontWeight: '300',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#7B5EA7',
    textAlign: 'center',
  },
  content: {
    padding: 20,
    paddingTop: 10,
    paddingBottom: 40,
  },
  preferencesCard: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#E2D8F7',
  },
  preferencesTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    marginBottom: 16,
  },
  prefRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 16,
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3EDF9',
  },
  prefTextContainer: {
    flex: 1,
    paddingRight: 16,
  },
  prefLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  prefDesc: {
    fontSize: 13,
    color: '#777',
  },
  recentTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    marginBottom: 12,
    marginLeft: 4,
  },
  notificationCard: {
    flexDirection: 'row',
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 18,
    marginBottom: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2D8F7',
  },
  notificationRead: {
    opacity: 0.6,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F3EDF9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  typeIcon: {
    fontSize: 20,
  },
  textContainer: {
    flex: 1,
  },
  notifTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    marginBottom: 2,
  },
  notifTitleRead: {
    fontWeight: '500',
    color: '#666',
  },
  notifMessage: {
    fontSize: 14,
    color: '#555',
    lineHeight: 20,
    marginBottom: 6,
  },
  notifTime: {
    fontSize: 12,
    color: '#999',
    fontWeight: '500',
  },
  unreadDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#7B5EA7',
    marginLeft: 10,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 140,
    paddingHorizontal: 40,
  },
  emptyIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#EEE',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#7B5EA7',
    marginBottom: 10,
  },
  emptyText: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
    lineHeight: 20,
  }
});

export default NotificationScreen;
