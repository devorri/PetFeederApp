import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DateTimePicker from '@react-native-community/datetimepicker';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import ParallaxScrollView from '@/components/parallax-scroll-view';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { logs, supabase } from '@/lib/supabase';

export default function HomeScreen() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [foodSched, setFoodSched] = useState<string | null>(null);
  const [waterSched, setWaterSched] = useState<string | null>(null);
  const [status, setStatus] = useState({ food: 'OK', water: 'OK' });
  const [pickerMode, setPickerMode] = useState<'food' | 'water' | null>(null);
  const [date, setDate] = useState(new Date());
  const [pulseAnim] = useState(new Animated.Value(1));

  // Load user and feeder data
  useEffect(() => {
    loadUser();
  }, []);

  useEffect(() => {
    if (user) {
      loadFeederData();
    }
  }, [user]);

  const loadUser = async () => {
    const userData = await AsyncStorage.getItem('user');
    if (userData) {
      setUser(JSON.parse(userData));
    }
  };

  const loadFeederData = async () => {
    try {
      const { data, error } = await supabase
        .from('pet_feeder')
        .select('*')
        .eq('user_id', user?.id)
        .single();

      if (error || !data) {
        // Create default feeder for new user
        const { data: newFeeder, error: createError } = await supabase
          .from('pet_feeder')
          .insert([
            {
              user_id: user?.id,
              food_status: 'OK',
              water_status: 'OK',
              schedule_time: '08:00',
            },
          ])
          .select()
          .single();

        if (!createError && newFeeder) {
          setFoodSched(newFeeder.schedule_time);
        }
      } else {
        setFoodSched(data.schedule_time);
        setStatus({
          food: data.food_status || 'OK',
          water: data.water_status || 'OK',
        });
      }
    } catch (error) {
      console.error('Error loading feeder:', error);
    }
  };

  // Pulse animation for status indicators
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  // --- AUTOMATIC SCHEDULER CHECK ---
  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      const currentTime = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
      
      if (foodSched === currentTime) {
        handleAction('feed_trigger', 'Food');
      }
      if (waterSched === currentTime) {
        handleAction('water_trigger', 'Water');
      }
    }, 30000); 
    return () => clearInterval(interval);
  }, [foodSched, waterSched, user]);

  const handleAction = async (column: string, label: string) => {
    if (!user) {
      Alert.alert('Error', 'Please login first');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase
        .from('pet_feeder')
        .update({ 
          [column]: true,
          ...(column === 'feed_trigger' ? { last_fed: new Date().toISOString() } : { last_watered: new Date().toISOString() })
        })
        .eq('user_id', user.id);

      if (error) throw error;

      // Add to feeding logs
      await logs.add({
        user_id: user.id,
        action_type: column === 'feed_trigger' ? 'feed' : 'water',
        amount: column === 'feed_trigger' ? '1 portion' : '500ml',
        notes: `Manual ${label.toLowerCase()} dispensed`,
        created_at: new Date().toISOString(),
      });

      Alert.alert("Success!", `${label} dispensed successfully! 🐾`);
    } catch (error) {
      Alert.alert("Connection Error", "Unable to connect to feeder. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const onTimeChange = async (event: any, selectedDate?: Date) => {
    const mode = pickerMode;
    setPickerMode(null);
    
    if (selectedDate && user) {
      const timeStr = selectedDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
      
      if (mode === 'food') {
        setFoodSched(timeStr);
        await supabase
          .from('pet_feeder')
          .update({ schedule_time: timeStr })
          .eq('user_id', user.id);
        Alert.alert('Success', `Food schedule set to ${timeStr}`);
      }
      if (mode === 'water') {
        setWaterSched(timeStr);
        Alert.alert('Success', `Water schedule set to ${timeStr}`);
      }
    }
  };

  if (!user) {
    return (
      <View style={styles.noUserContainer}>
        <View style={styles.noUserIconContainer}>
          <Ionicons name="paw" size={100} color="#3B82F6" />
        </View>
        <Text style={styles.noUserTitle}>Welcome to DISUPENSA</Text>
        <Text style={styles.noUserText}>Smart Feeding System</Text>
        <Text style={styles.noUserSubtext}>Please login to access your pet feeder</Text>
        <TouchableOpacity 
          style={styles.loginButton}
          onPress={() => router.push('/login')}
        >
          <Text style={styles.loginButtonText}>Go to Login</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.registerButton}
          onPress={() => router.push('/register')}
        >
          <Text style={styles.registerButtonText}>Create New Account</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ParallaxScrollView
      headerBackgroundColor={{ light: '#F0F7FF', dark: '#0A1929' }}
      headerImage={
        <View style={styles.headerContainer}>
          <Ionicons size={180} name="paw" style={styles.headerIcon} color="#3B82F6" />
          <View style={styles.headerGradient} />
        </View>
      }>
      
      <ThemedView style={styles.container}>
        {/* HERO SECTION */}
        <View style={styles.heroSection}>
          <View style={styles.titleContainer}>
            <Ionicons name="paw" size={32} color="#3B82F6" style={styles.titleIcon} />
            <ThemedText type="title" style={styles.mainTitle}>DISUPENSA</ThemedText>
          </View>
          <ThemedText style={styles.subtitle}>Smart Feeding System</ThemedText>
          {user && (
            <View style={styles.welcomeContainer}>
              <Ionicons name="heart" size={16} color="#3B82F6" />
              <ThemedText style={styles.welcomeText}>
                Welcome back, {user.full_name || user.username}! 👋
              </ThemedText>
            </View>
          )}
        </View>

        {/* STATUS DASHBOARD */}
        <View style={styles.statusSection}>
          <ThemedText style={styles.sectionHeader}>SYSTEM STATUS</ThemedText>
          <View style={styles.statusGrid}>
            <View style={[styles.statusCard, status.food === 'LOW' && styles.statusLow]}>
              <View style={styles.statusIconContainer}>
                <Animated.View style={{ transform: [{ scale: status.food === 'LOW' ? pulseAnim : 1 }] }}>
                  <Ionicons name="restaurant-outline" size={32} color="#3B82F6" />
                </Animated.View>
              </View>
              <View style={styles.statusInfo}>
                <ThemedText style={styles.statusType}>Food Bowl</ThemedText>
                <View style={[styles.statusBadge, status.food === 'LOW' && styles.badgeLow]}>
                  <ThemedText style={[styles.statusValue, status.food === 'LOW' && styles.statusValueLow]}>
                    {status.food}
                  </ThemedText>
                </View>
              </View>
            </View>

            <View style={[styles.statusCard, status.water === 'LOW' && styles.statusLow]}>
              <View style={styles.statusIconContainer}>
                <Animated.View style={{ transform: [{ scale: status.water === 'LOW' ? pulseAnim : 1 }] }}>
                  <Ionicons name="water-outline" size={32} color="#60A5FA" />
                </Animated.View>
              </View>
              <View style={styles.statusInfo}>
                <ThemedText style={styles.statusType}>Water Bowl</ThemedText>
                <View style={[styles.statusBadge, status.water === 'LOW' && styles.badgeLow]}>
                  <ThemedText style={[styles.statusValue, status.water === 'LOW' && styles.statusValueLow]}>
                    {status.water}
                  </ThemedText>
                </View>
              </View>
            </View>
          </View>
        </View>

        {/* QUICK ACTIONS */}
        <View style={styles.actionsSection}>
          <ThemedText style={styles.sectionHeader}>QUICK ACTIONS</ThemedText>
          
          <TouchableOpacity 
            style={[styles.actionButton, styles.foodButton]} 
            onPress={() => handleAction('feed_trigger', 'Food')}
            activeOpacity={0.8}
            disabled={loading}>
            <View style={styles.actionButtonContent}>
              <View style={styles.actionIconCircle}>
                <Ionicons name="fast-food" size={28} color="white" />
              </View>
              <View style={styles.actionTextContainer}>
                <ThemedText style={styles.actionTitle}>Dispense Food</ThemedText>
                <ThemedText style={styles.actionSubtitle}>Feed your pet now</ThemedText>
              </View>
              <Ionicons name="chevron-forward" size={24} color="white" />
            </View>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.actionButton, styles.waterButton]} 
            onPress={() => handleAction('water_trigger', 'Water')}
            activeOpacity={0.8}
            disabled={loading}>
            <View style={styles.actionButtonContent}>
              <View style={styles.actionIconCircle}>
                <Ionicons name="water" size={28} color="white" />
              </View>
              <View style={styles.actionTextContainer}>
                <ThemedText style={styles.actionTitle}>Dispense Water</ThemedText>
                <ThemedText style={styles.actionSubtitle}>Refresh water bowl</ThemedText>
              </View>
              <Ionicons name="chevron-forward" size={24} color="white" />
            </View>
          </TouchableOpacity>
        </View>

        {/* SCHEDULE SECTION */}
        <View style={styles.scheduleSection}>
          <View style={styles.scheduleSectionHeader}>
            <ThemedText style={styles.sectionHeader}>FEEDING SCHEDULE</ThemedText>
            <Ionicons name="time-outline" size={20} color="#94A3B8" />
          </View>
          
          <View style={styles.scheduleGrid}>
            <TouchableOpacity 
              style={styles.scheduleCard} 
              onPress={() => setPickerMode('food')}
              activeOpacity={0.7}>
              <View style={styles.scheduleCardHeader}>
                <Ionicons name="restaurant" size={20} color="#3B82F6" />
                <ThemedText style={styles.scheduleLabel}>Food Time</ThemedText>
              </View>
              <ThemedText style={styles.scheduleTime}>{foodSched || "08:00"}</ThemedText>
              <View style={styles.scheduleAction}>
                <Ionicons name="alarm-outline" size={16} color="#94A3B8" />
                <ThemedText style={styles.scheduleActionText}>Tap to set</ThemedText>
              </View>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.scheduleCard} 
              onPress={() => setPickerMode('water')}
              activeOpacity={0.7}>
              <View style={styles.scheduleCardHeader}>
                <Ionicons name="water" size={20} color="#60A5FA" />
                <ThemedText style={styles.scheduleLabel}>Water Time</ThemedText>
              </View>
              <ThemedText style={styles.scheduleTime}>{waterSched || "Not Set"}</ThemedText>
              <View style={styles.scheduleAction}>
                <Ionicons name="alarm-outline" size={16} color="#94A3B8" />
                <ThemedText style={styles.scheduleActionText}>Tap to set</ThemedText>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {pickerMode && (
          <DateTimePicker 
            value={date} 
            mode="time" 
            is24Hour={true} 
            onChange={onTimeChange} 
          />
        )}

        {/* FOOTER */}
        <View style={styles.footer}>
          <Ionicons name="shield-checkmark" size={16} color="#94A3B8" />
          <ThemedText style={styles.footerText}>Secure Connection • Powered by PetCare Pro</ThemedText>
        </View>
      </ThemedView>
    </ParallaxScrollView>
  );
}

const styles = StyleSheet.create({
  container: { 
    padding: 20,
    paddingBottom: 40,
  },
  headerContainer: {
    flex: 1,
    position: 'relative',
    overflow: 'hidden',
  },
  headerIcon: { 
    position: 'absolute', 
    bottom: -60,
    right: -30,
    opacity: 0.15,
  },
  headerGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 100,
    backgroundColor: 'transparent',
  },
  heroSection: {
    alignItems: 'center',
    marginBottom: 30,
    paddingTop: 50,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  titleIcon: {
    marginTop: -5,
  },
  mainTitle: { 
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: '#3B82F6',
  },
  subtitle: {
    fontSize: 15,
    color: '#60A5FA',
    marginTop: 4,
    letterSpacing: 2,
    textTransform: 'uppercase',
    fontWeight: '600',
  },
  welcomeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: '#EFF6FF',
    borderRadius: 20,
  },
  welcomeText: {
    fontSize: 14,
    color: '#3B82F6',
    fontWeight: '600',
  },
  statusSection: {
    marginBottom: 30,
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.5,
    color: '#60A5FA',
    marginBottom: 15,
  },
  statusGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  statusCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 5,
    borderWidth: 2,
    borderColor: '#F0F7FF',
  },
  statusLow: {
    borderColor: '#FEE2E2',
    backgroundColor: '#FEF2F2',
  },
  statusIconContainer: {
    marginBottom: 12,
  },
  statusInfo: {
    gap: 8,
  },
  statusType: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '600',
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
  },
  badgeLow: {
    backgroundColor: '#FEE2E2',
  },
  statusValue: {
    fontSize: 13,
    fontWeight: '800',
    color: '#22C55E',
  },
  statusValueLow: {
    color: '#EF4444',
  },
  actionsSection: {
    marginBottom: 30,
  },
  actionButton: {
    borderRadius: 20,
    padding: 20,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  foodButton: {
    backgroundColor: '#3B82F6',
  },
  waterButton: {
    backgroundColor: '#60A5FA',
  },
  actionButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  actionIconCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionTextContainer: {
    flex: 1,
  },
  actionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: 'white',
  },
  actionSubtitle: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 2,
  },
  scheduleSection: {
    marginBottom: 30,
  },
  scheduleSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  scheduleGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  scheduleCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 2,
    borderColor: '#F0F7FF',
    borderStyle: 'dashed',
  },
  scheduleCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  scheduleLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  scheduleTime: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 8,
  },
  scheduleAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  scheduleActionText: {
    fontSize: 11,
    color: '#94A3B8',
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#F0F7FF',
  },
  footerText: {
    fontSize: 11,
    color: '#94A3B8',
    fontWeight: '500',
  },
  // No user styles
  noUserContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#F8FAFC',
  },
  noUserIconContainer: {
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
  },
  noUserTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#3B82F6',
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  noUserText: {
    fontSize: 16,
    color: '#60A5FA',
    fontWeight: '600',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 16,
  },
  noUserSubtext: {
    fontSize: 16,
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 32,
  },
  loginButton: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 40,
    paddingVertical: 16,
    borderRadius: 16,
    width: '100%',
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  loginButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 1,
  },
  registerButton: {
    paddingHorizontal: 40,
    paddingVertical: 16,
    borderRadius: 16,
    width: '100%',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#3B82F6',
  },
  registerButtonText: {
    color: '#3B82F6',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 1,
  },
});