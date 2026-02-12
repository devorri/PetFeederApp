import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://ifdmhtznxzbafirybguc.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlmZG1odHpueHpiYWZpcnliZ3VjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njc4MDY1ODQsImV4cCI6MjA4MzM4MjU4NH0.JTsfA6UXpvLpmrqyQFy8Uzln8Us3RXSOI5xcLG8bZH0';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: false, // We're using custom auth with users table
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
});

// Simple auth functions using your users table
export const auth = {
  // Login with username and password
  login: async (username: string, password: string) => {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('username', username)
      .eq('password', password)
      .single();
    
    if (data) {
      await AsyncStorage.setItem('user', JSON.stringify(data));
      await AsyncStorage.setItem('isAuthenticated', 'true');
    }
    
    return { data, error };
  },

  // Register new user
  register: async (userData: any) => {
    const { data, error } = await supabase
      .from('users')
      .insert([userData])
      .select()
      .single();
    
    return { data, error };
  },

  // Check if username exists
  checkUsername: async (username: string) => {
    const { data } = await supabase
      .from('users')
      .select('username')
      .eq('username', username)
      .single();
    
    return !!data;
  },

  // Get current user from AsyncStorage
  getCurrentUser: async () => {
    const userStr = await AsyncStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  },

  // Logout
  logout: async () => {
    await AsyncStorage.removeItem('user');
    await AsyncStorage.removeItem('isAuthenticated');
  },

  // Update last login
  updateLastLogin: async (userId: number) => {
    const { error } = await supabase
      .from('users')
      .update({ last_login: new Date().toISOString() })
      .eq('id', userId);
    
    return { error };
  }
};

// Pet feeder functions
export const feeder = {
  // Get feeder status
  getStatus: async (userId: number) => {
    const { data, error } = await supabase
      .from('pet_feeder')
      .select('*')
      .eq('user_id', userId)
      .single();
    
    return { data, error };
  },

  // Trigger feed
  feed: async (userId: number) => {
    const { data, error } = await supabase
      .from('pet_feeder')
      .update({ 
        feed_trigger: true,
        last_fed: new Date().toISOString() 
      })
      .eq('user_id', userId);
    
    return { data, error };
  },

  // Trigger water
  water: async (userId: number) => {
    const { data, error } = await supabase
      .from('pet_feeder')
      .update({ 
        water_trigger: true,
        last_watered: new Date().toISOString() 
      })
      .eq('user_id', userId);
    
    return { data, error };
  },

  // Update schedule
  updateSchedule: async (userId: number, scheduleTime: string) => {
    const { data, error } = await supabase
      .from('pet_feeder')
      .update({ schedule_time: scheduleTime })
      .eq('user_id', userId);
    
    return { data, error };
  }
};

// Feeding logs functions
export const logs = {
  // Add new log
  add: async (logData: any) => {
    const { data, error } = await supabase
      .from('feeding_logs')
      .insert([logData])
      .select()
      .single();
    
    return { data, error };
  },

  // Get user's logs
  getByUser: async (userId: number, limit = 50) => {
    const { data, error } = await supabase
      .from('feeding_logs')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);
    
    return { data, error };
  },

  // Delete log
  delete: async (logId: number) => {
    const { error } = await supabase
      .from('feeding_logs')
      .delete()
      .eq('id', logId);
    
    return { error };
  },

  // Get today's logs
  getToday: async (userId: number) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const { data, error } = await supabase
      .from('feeding_logs')
      .select('*')
      .eq('user_id', userId)
      .gte('created_at', today.toISOString())
      .order('created_at', { ascending: false });
    
    return { data, error };
  }
};

export default supabase;