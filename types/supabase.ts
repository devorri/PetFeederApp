export type User = {
  id: number;
  username: string;
  password: string;
  full_name: string | null;
  pet_name: string | null;
  created_at: string;
  last_login: string | null;
};

export type PetFeeder = {
  id: number;
  user_id: number;
  feed_trigger: boolean;
  water_trigger: boolean;
  food_status: 'OK' | 'LOW';
  water_status: 'OK' | 'LOW';
  schedule_time: string;
  last_fed: string | null;
  last_watered: string | null;
  created_at: string;
};

export type FeedingLog = {
  id: number;
  user_id: number;
  action_type: 'feed' | 'water';
  amount: string | null;
  notes: string | null;
  created_at: string;
};

export type ActionType = 'feed' | 'water';
export type StatusType = 'OK' | 'LOW';