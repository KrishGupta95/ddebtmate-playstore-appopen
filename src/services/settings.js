import { supabase } from './supabase';

export async function getSettings(userId) {
  const { data, error } = await supabase
    .from('settings')
    .select('id,user_id,currency,dark_mode,notifications_enabled,created_at,updated_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function ensureSettings(userId) {
  const existing = await getSettings(userId);
  if (existing) return existing;

  const { data, error } = await supabase
    .from('settings')
    .insert({ user_id: userId })
    .select('id,user_id,currency,dark_mode,notifications_enabled,created_at,updated_at')
    .single();

  if (error) {
    const retry = await getSettings(userId);
    if (retry) return retry;
    throw error;
  }

  return data;
}

export async function updateSettings(userId, updates) {
  const current = await ensureSettings(userId);
  const { data, error } = await supabase
    .from('settings')
    .update(updates)
    .eq('id', current.id)
    .eq('user_id', userId)
    .select('id,user_id,currency,dark_mode,notifications_enabled,created_at,updated_at')
    .single();

  if (error) throw error;
  return data;
}

export function subscribeToSettings(userId, onChange, channelSuffix = 'default') {
  const channelName = `settings:${userId}:${channelSuffix}`;

  // Remove any existing channel with this name to prevent
  // "cannot add postgres_changes callbacks after subscribe()" error
  const existing = supabase.getChannels().find((ch) => ch.topic === `realtime:${channelName}`);
  if (existing) {
    supabase.removeChannel(existing);
  }

  return supabase
    .channel(channelName)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'settings',
        filter: `user_id=eq.${userId}`,
      },
      onChange
    )
    .subscribe();
}
