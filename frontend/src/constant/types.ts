/**
 * Shape representing User record data on the client side.
 */
export interface UserData {
  id: string;
  username: string;
  email: string;
  password?: string;
  avatar_url?: string;
}

/**
 * Interface representing the reactively loaded user states.
 */
export interface UserDataState {
  user: UserData | null;
  users: UserData[];
  isLoading: boolean;
  error: Error | null;
}

export interface UserSetState {}

/**
 * Shape representing 3D Art post entries in the system.
 */
export interface PostData {
  id: string;
  user_id: string;
  title: string;
  description: string;
  thumbnail_url: string;
  scene_url: string;
  tags: string[];
  created_at?: string;
  author_name?: string;
  author_avatar?: string;
  likes_count?: number;
  saves_count?: number;
}

/**
 * Shape representing user reactions and skipping activities on posts.
 * Powers recommendation training models.
 */
export interface InteractionData {
  id: string;
  user_id: string;
  post_id: string;
  type: string;
  value: number;
}
