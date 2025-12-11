import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, TextInput, StyleSheet, Alert, ScrollView, ActivityIndicator } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { AppContainer, H1, P, Card, AppButton, Spacer, Row, Avatar } from '../components/ui';
import { useIsWide } from '../lib/layout';

export default function ProfileScreen() {
  const { user, signOut, updateEmail, updatePassword } = useAuth();
  const [email, setEmail] = useState(user?.email ?? '');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [username, setUsername] = useState((user?.user_metadata?.username as string) || '');
  const [avatarUrl, setAvatarUrl] = useState((user?.user_metadata?.avatar_url as string) || '');
  const [interest, setInterest] = useState((user?.user_metadata?.interest_level as string) || '');
  const memberSince = useMemo(() => user?.created_at ? new Date(user.created_at) : null, [user]);
  const activeDays = useMemo(() => memberSince ? Math.max(1, Math.ceil((Date.now() - memberSince.getTime()) / (1000*60*60*24))) : 0, [memberSince]);
  const [friends, setFriends] = useState<any[]>([]);
  const [loadingFriends, setLoadingFriends] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetchFriends = async () => {
      setLoadingFriends(true);
      const { data, error } = await supabase
        .from('friends')
        .select(`
          user_id,
          friend_id,
          status,
          user_profile:user_id (id, username, full_name, avatar_url),
          friend_profile:friend_id (id, username, full_name, avatar_url)
        `)
        .or(`user_id.eq.${user.id},friend_id.eq.${user.id}`)
        .eq('status', 'accepted');
      console.log('Fetched friends:', data, 'Error:', error);

      if (error) console.error('Error fetching friends:', error);
      setFriends(data || []);
      setLoadingFriends(false);
    };

    fetchFriends();
  }, [user]);

  const handleUpdateEmail = async () => {
    setSaving(true);
    const { error } = await updateEmail(email.trim());
    setSaving(false);
    if (error) Alert.alert('Failed to update email', error.message ?? String(error));
    else Alert.alert('Email updated', 'Check your inbox to confirm changes.');
  };

  const handleUpdatePassword = async () => {
    setSaving(true);
    const { error } = await updatePassword(password);
    setSaving(false);
    if (error) Alert.alert('Failed to update password', error.message ?? String(error));
    else Alert.alert('Password updated', 'Your password has been changed.');
    setPassword('');
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    const { error } = await supabase.auth.updateUser({ data: { username, avatar_url: avatarUrl, interest_level: interest } });
    setSaving(false);
    if (error) Alert.alert('Failed to update profile', error.message ?? String(error));
    else Alert.alert('Profile updated', 'Your profile has been saved.');
  };

  const wide = useIsWide();

  return (
    <AppContainer>
      <ScrollView contentContainerStyle={{ paddingVertical: 16 }}>
        <H1>Profile</H1>
        <P>Signed in as {user?.email}</P>
        {memberSince && (
          <P style={styles.meta}>Member since {memberSince.toLocaleDateString()} • {activeDays} days active</P>
        )}

        <Spacer h={10} />
        <Row gap={16}>
          <Card style={{ flex: 1, minWidth: wide ? 380 : '100%' }}>
            <Text style={styles.sectionTitle}>Profile settings</Text>
            <Text style={styles.label}>Username</Text>
            <TextInput style={styles.input} value={username} onChangeText={setUsername} autoCapitalize='none' />
            <Text style={styles.label}>Avatar URL</Text>
            <TextInput style={styles.input} value={avatarUrl} onChangeText={setAvatarUrl} autoCapitalize='none' />
            <Text style={styles.label}>Interest level</Text>
            <TextInput style={styles.input} value={interest} onChangeText={setInterest} placeholder='Beginner / Intermediate / Advanced' />
            <AppButton title={saving ? 'Saving…' : 'Save Profile'} onPress={handleSaveProfile} disabled={saving} />
          </Card>

          <Card style={{ flex: 1, minWidth: wide ? 380 : '100%' }}>
            <Text style={styles.sectionTitle}>Account</Text>
            <Text style={styles.label}>Update email</Text>
            <TextInput style={styles.input} value={email} onChangeText={setEmail} autoCapitalize='none' />
            <AppButton title={saving ? 'Saving…' : 'Save Email'} onPress={handleUpdateEmail} disabled={saving} />
            <Spacer h={12} />
            <Text style={styles.sectionTitle}>Security</Text>
            <Text style={styles.label}>Change password</Text>
            <TextInput style={styles.input} value={password} onChangeText={setPassword} secureTextEntry />
            <AppButton title={saving ? 'Saving…' : 'Save Password'} onPress={handleUpdatePassword} disabled={saving || !password} />
          </Card>
        </Row>

        <Spacer h={16} />
        <Row gap={16}>
          <Card style={{ flex: 1, minWidth: wide ? 380 : '100%' }}>
            <Text style={styles.sectionTitle}>Friends</Text>
            {loadingFriends ? (
              <ActivityIndicator style={{ marginTop: 10 }} />
            ) : friends.length === 0 ? (
              <P>No friends yet 👥</P>
            ) : (
              friends.map((f) => {
                const friendProfile =
                  f.user_id === user?.id ? f.friend_profile : f.user_profile;
                if (!friendProfile) return null;

                return (
                  <Row key={friendProfile.id} style={styles.friendRow} gap={8}>
                    {friendProfile.avatar_url ? (
                      <Avatar uri={friendProfile.avatar_url} size={36} />
                    ) : (
                      <View style={styles.friendAvatarPlaceholder}>
                        <Text style={{ color: '#999' }}>👤</Text>
                      </View>
                    )}

                    <View style={{ flex: 1 }}>
                      <Text style={styles.friendName}>@{friendProfile.username}</Text>
                      <Text style={styles.friendFull}>{friendProfile.full_name}</Text>
                    </View>
                  </Row>
                );
              })
            )}
          </Card>
        </Row>

        <Spacer h={16} />
        <AppButton title='Sign Out' onPress={signOut} variant='secondary' />
      </ScrollView>
    </AppContainer>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  label: { fontSize: 14, color: '#666', marginBottom: 6 },
  value: { fontSize: 16, marginBottom: 12 },
  meta: { fontSize: 12, color: '#666', marginBottom: 12 },
  section: { marginTop: 16 },
  sectionTitle: { fontSize: 16, fontWeight: '800', marginBottom: 8 },
  input: { borderColor: '#ccc', borderWidth: 1, borderRadius: 8, padding: 12, marginBottom: 8 },
  placeholder: { color: '#666' },
  friendRow: {alignItems: 'center',marginVertical: 6,borderBottomColor: '#eee',borderBottomWidth: 1, paddingBottom: 6,},
  friendAvatarPlaceholder: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#eee',
    alignItems: 'center',
    justifyContent: 'center',
  },
  friendName: { fontWeight: '700' },
  friendFull: { color: '#555', fontSize: 13 },
});

