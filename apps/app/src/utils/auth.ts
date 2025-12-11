import { supabase } from '../lib/supabase';
import { User } from '@supabase/supabase-js';

// Admin emails (same as in AdminComponentsScreen)
const ADMIN_EMAILS = new Set([
  'rylorx4@gmail.com',
  'amonadarren@gmail.com',
  'saaskum12@gmail.com',
  'ahaas2026@gmail.com'
]);

/**
 * Check if a user is an admin based on their email
 */
export function isAdmin(user: User | null): boolean {
  if (!user?.email) return false;
  return ADMIN_EMAILS.has(user.email.toLowerCase());
}

/**
 * Check if a user is an elevated user (NOT including admins)
 * This only checks the database is_elevated flag
 */
export async function isElevatedUser(user: User | null): Promise<boolean> {
  if (!user) return false;
  
  // Check if user has elevated status in profiles table
  const { data: profile, error } = await supabase
    .from('profiles')
    .select('is_elevated')
    .eq('id', user.id)
    .single();
  
  if (error || !profile) return false;
  return profile.is_elevated === true;
}

/**
 * Check if a user has elevated privileges (either admin or elevated user)
 */
export async function isElevatedOrAdmin(user: User | null): Promise<boolean> {
  if (!user) return false;
  
  // Admins always have access
  if (isAdmin(user)) return true;
  
  // Check if user has elevated status in profiles table
  return await isElevatedUser(user);
}

/**
 * Get user profile including elevated status
 */
export async function getUserProfile(userId: string) {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();
  
  return { data, error };
}

/**
 * Find user by username or email and return their profile
 */
export async function findUserByUsernameOrEmail(searchTerm: string) {
  // First try to find by username
  let { data: profileByUsername, error: usernameError } = await supabase
    .from('profiles')
    .select('*')
    .ilike('username', searchTerm)
    .single();
  
  if (profileByUsername && !usernameError) {
    return { data: profileByUsername, error: null };
  }
  
  // If not found by username, try to find by email in auth.users
  // Note: We need to use the service role or a function for this
  // For now, we'll search profiles and match with auth users
  // This is a limitation - we'll need to handle this in the backend API
  
  return { data: null, error: new Error('User not found') };
}

