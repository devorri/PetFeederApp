import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Modal,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

import { auth, logs } from '@/lib/supabase';

export default function LogScreen() {
  const [feedingLogs, setFeedingLogs] = useState<any[]>([]);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  
  const [newLog, setNewLog] = useState({
    action_type: 'feed',
    amount: '',
    notes: '',
    customDate: new Date(),
  });

  useEffect(() => {
    loadUser();
  }, []);

  useEffect(() => {
    if (user) {
      loadLogs();
    }
  }, [user]);

  const loadUser = async () => {
    const userData = await auth.getCurrentUser();
    setUser(userData);
  };

  const loadLogs = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const { data } = await logs.getByUser(user.id);
      setFeedingLogs(data || []);
    } catch (error) {
      Alert.alert('Error', 'Failed to load feeding logs');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleAddLog = async () => {
    if (!user) return;

    try {
      const logData = {
        user_id: user.id,
        action_type: newLog.action_type,
        amount: newLog.amount || null,
        notes: newLog.notes || null,
        created_at: newLog.customDate.toISOString(),
      };

      const { error } = await logs.add(logData);

      if (error) throw error;

      Alert.alert('Success', 'Feeding log added successfully');
      setShowAddModal(false);
      setNewLog({
        action_type: 'feed',
        amount: '',
        notes: '',
        customDate: new Date(),
      });
      loadLogs();
    } catch (error) {
      Alert.alert('Error', 'Failed to add feeding log');
    }
  };

  const handleDeleteLog = async (id: number) => {
    Alert.alert(
      'Delete Log',
      'Are you sure you want to delete this log?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await logs.delete(id);
              loadLogs();
            } catch (error) {
              Alert.alert('Error', 'Failed to delete log');
            }
          },
        },
      ]
    );
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getActionIcon = (action: string) => {
    return action === 'feed' ? 'fast-food' : 'water';
  };

  const getActionColor = (action: string) => {
    return action === 'feed' ? '#3B82F6' : '#60A5FA';
  };

  const getTodayStats = () => {
    const today = new Date().toDateString();
    const todayLogs = feedingLogs.filter(
      log => new Date(log.created_at).toDateString() === today
    );
    
    return {
      feed: todayLogs.filter(log => log.action_type === 'feed').length,
      water: todayLogs.filter(log => log.action_type === 'water').length,
      total: todayLogs.length,
    };
  };

  const stats = getTodayStats();

  const renderLogItem = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.logCard}
      onLongPress={() => handleDeleteLog(item.id)}
      activeOpacity={0.7}
    >
      <View style={[styles.logIcon, { backgroundColor: getActionColor(item.action_type) + '20' }]}>
        <Ionicons name={getActionIcon(item.action_type)} size={24} color={getActionColor(item.action_type)} />
      </View>
      
      <View style={styles.logDetails}>
        <View style={styles.logHeader}>
          <Text style={styles.logAction}>
            {item.action_type === 'feed' ? 'Food Dispensed' : 'Water Dispensed'}
          </Text>
          <Text style={styles.logTime}>{formatDate(item.created_at)}</Text>
        </View>
        
        {item.amount && (
          <Text style={styles.logAmount}>Amount: {item.amount}</Text>
        )}
        
        {item.notes && (
          <Text style={styles.logNotes} numberOfLines={2}>
            📝 {item.notes}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );

  const renderEmptyComponent = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="document-text-outline" size={60} color="#CBD5E1" />
      <Text style={styles.emptyText}>No feeding logs yet</Text>
      <Text style={styles.emptySubtext}>Tap the + button to add your first log</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Feeding Logs</Text>
        <TouchableOpacity style={styles.addButton} onPress={() => setShowAddModal(true)}>
          <Ionicons name="add-circle" size={32} color="#3B82F6" />
        </TouchableOpacity>
      </View>

      {/* Today's Stats */}
      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Ionicons name="today-outline" size={24} color="#3B82F6" />
          <Text style={styles.statNumber}>{stats.total}</Text>
          <Text style={styles.statLabel}>Today</Text>
        </View>
        <View style={styles.statCard}>
          <Ionicons name="fast-food-outline" size={24} color="#3B82F6" />
          <Text style={styles.statNumber}>{stats.feed}</Text>
          <Text style={styles.statLabel}>Feedings</Text>
        </View>
        <View style={styles.statCard}>
          <Ionicons name="water-outline" size={24} color="#3B82F6" />
          <Text style={styles.statNumber}>{stats.water}</Text>
          <Text style={styles.statLabel}>Water</Text>
        </View>
      </View>

      {/* Logs List */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3B82F6" />
        </View>
      ) : (
        <FlatList
          data={feedingLogs}
          renderItem={renderLogItem}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadLogs();
          }}
          ListEmptyComponent={renderEmptyComponent}
        />
      )}

      {/* Add Log Modal */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Feeding Log</Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)}>
                <Ionicons name="close" size={24} color="#64748B" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              {/* Action Type Selector */}
              <View style={styles.actionSelector}>
                <TouchableOpacity
                  style={[
                    styles.actionButton,
                    newLog.action_type === 'feed' && styles.actionButtonActive,
                  ]}
                  onPress={() => setNewLog({ ...newLog, action_type: 'feed' })}
                >
                  <Ionicons
                    name="fast-food"
                    size={24}
                    color={newLog.action_type === 'feed' ? 'white' : '#64748B'}
                  />
                  <Text
                    style={[
                      styles.actionButtonText,
                      newLog.action_type === 'feed' && styles.actionButtonTextActive,
                    ]}
                  >
                    Food
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.actionButton,
                    newLog.action_type === 'water' && styles.actionButtonActive,
                  ]}
                  onPress={() => setNewLog({ ...newLog, action_type: 'water' })}
                >
                  <Ionicons
                    name="water"
                    size={24}
                    color={newLog.action_type === 'water' ? 'white' : '#64748B'}
                  />
                  <Text
                    style={[
                      styles.actionButtonText,
                      newLog.action_type === 'water' && styles.actionButtonTextActive,
                    ]}
                  >
                    Water
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Amount Input */}
              <View style={styles.inputContainer}>
                <Ionicons name="scale-outline" size={20} color="#64748B" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Amount (e.g., 100g, 1 cup)"
                  placeholderTextColor="#94A3B8"
                  value={newLog.amount}
                  onChangeText={(text) => setNewLog({ ...newLog, amount: text })}
                />
              </View>

              {/* Notes Input */}
              <View style={styles.inputContainer}>
                <Ionicons name="create-outline" size={20} color="#64748B" style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="Notes (optional)"
                  placeholderTextColor="#94A3B8"
                  value={newLog.notes}
                  onChangeText={(text) => setNewLog({ ...newLog, notes: text })}
                  multiline
                  numberOfLines={3}
                />
              </View>

              {/* Date Picker */}
              <TouchableOpacity
                style={styles.dateButton}
                onPress={() => setShowDatePicker(true)}
              >
                <Ionicons name="calendar-outline" size={20} color="#3B82F6" />
                <Text style={styles.dateButtonText}>
                  {newLog.customDate.toLocaleDateString('en-US', {
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </Text>
              </TouchableOpacity>

              {showDatePicker && (
                <DateTimePicker
                  value={newLog.customDate}
                  mode="datetime"
                  onChange={(event, selectedDate) => {
                    setShowDatePicker(false);
                    if (selectedDate) {
                      setNewLog({ ...newLog, customDate: selectedDate });
                    }
                  }}
                />
              )}

              {/* Submit Button */}
              <TouchableOpacity style={styles.submitButton} onPress={handleAddLog}>
                <Text style={styles.submitButtonText}>Add Log Entry</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: 24,
    paddingBottom: 20,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F7FF',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0F172A',
  },
  addButton: {
    padding: 4,
  },
  statsContainer: {
    flexDirection: 'row',
    padding: 24,
    gap: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  statNumber: {
    fontSize: 20,
    fontWeight: '800',
    color: '#3B82F6',
    marginTop: 8,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#64748B',
  },
  listContainer: {
    padding: 24,
    paddingTop: 0,
    flexGrow: 1,
  },
  logCard: {
    flexDirection: 'row',
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  logIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  logDetails: {
    flex: 1,
  },
  logHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  logAction: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  logTime: {
    fontSize: 12,
    color: '#94A3B8',
  },
  logAmount: {
    fontSize: 14,
    color: '#3B82F6',
    fontWeight: '600',
    marginBottom: 4,
  },
  logNotes: {
    fontSize: 13,
    color: '#64748B',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#94A3B8',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#CBD5E1',
    marginTop: 8,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: 'white',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F7FF',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F172A',
  },
  modalBody: {
    padding: 24,
  },
  actionSelector: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    gap: 8,
  },
  actionButtonActive: {
    backgroundColor: '#3B82F6',
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#64748B',
  },
  actionButtonTextActive: {
    color: 'white',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 16,
    marginBottom: 16,
    backgroundColor: '#F8FAFC',
  },
  inputIcon: {
    marginTop: 12,
    marginRight: 12,
  },
  input: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 15,
    color: '#0F172A',
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    marginBottom: 20,
    gap: 8,
  },
  dateButtonText: {
    fontSize: 15,
    color: '#3B82F6',
    fontWeight: '500',
  },
  submitButton: {
    backgroundColor: '#3B82F6',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  submitButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
  },
});