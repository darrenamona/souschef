import React, { useEffect, useState } from 'react';
import { AppContainer, H1, P, Card, AppButton, Spacer, Row, Avatar } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { useNavigation } from '@react-navigation/native';
import { View, Text, StyleSheet, TextInput, ScrollView, Platform, Alert } from "react-native";

type Profile = {
  id: string;
  username: string;
  full_name: string | null;
  avatar_url: string | null;
};

type FriendRow = {
  user_id: string;
  friend_id: string;
  status: string;
  user?: Profile;    
  friend?: Profile; 
};

export default function FriendsScreen() {
  const { user } = useAuth();
  const nav = useNavigation<any>();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Profile[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [friends, setFriends] = useState<FriendRow[]>([]);
  const resolveFriendProfile = (row: FriendRow) =>
    row.user_id === user?.id ? row.friend : row.user;

  const openPublicProfile = async (id: string, maybeUsername?: string | null) => {
    try {
      let uname = maybeUsername || '';
      if (!uname) {
        const { data } = await supabase
          .from('profiles')
          .select('username')
          .eq('id', id)
          .maybeSingle();
        uname = (data as any)?.username || '';
      }
      if (uname) {
        nav.navigate('UserProfilePublic', { userId: id, username: uname });
      } else {
        nav.navigate('UserProfilePublic', { userId: id });
      }
    } catch {
      nav.navigate('UserProfilePublic', { userId: id });
    }
  };

  const isLikelyEmail = (value?: string | null) => {
    if (!value) return false;
    // Basic email-like check to avoid rendering emails in UI
    return /[^\s@]+@[^\s@]+\.[^\s@]+/.test(value);
  };

useEffect(() => {
  if (!user) return;
  loadFriends();
}, [user]);

  // loads friends (used after updates to requests or current friendlist)
  const loadFriends = async () => {
    if (!user) return;
      const { data, error } = await supabase
        .from('friends')
        .select(`
          user_id,
          friend_id,
          status,
          user:fk_friends_user (
            id,
            username,
            full_name,
            avatar_url
          ),
          friend:fk_friends_friend (
            id,
            username,
            full_name,
            avatar_url
          )
        `)
        .or(`user_id.eq.${user.id},friend_id.eq.${user.id}`);
      if (error) {
        console.error('Error loading friends:', error);
        return;
      }
      const normalized = (data ?? []).map((f) => ({
        ...f,
        user: Array.isArray(f.user) ? f.user[0] : f.user,
        friend: Array.isArray(f.friend) ? f.friend[0] : f.friend,
      }));

      setFriends(normalized);

  };

  // search for people to friend
  const search = async () => {
    const trimmed = query.trim();
    if (!trimmed) {
      setSearchError('Type a username before searching.');
      setResults([]);
      return;
    }
    setSearchError(null);
    const { data } = await supabase
      .from('profiles')
      .select('id, username, full_name, avatar_url')
      .ilike('username', `%${trimmed}%`)
      .limit(10);
    setResults((data as any) || []);
  };

  // send a request to someone to be their friend
  const requestFriend = async (profile: Profile) => {
    if (!user) return;
    if (profile.id === user.id) {
    alert("You can't send a friend request to yourself!"); //no requesting self
    return;
    }
    const { data: existing, error: checkError} = await supabase
      .from('friends')
      .select('*')
      .or(
          `and(user_id.eq.${user.id},friend_id.eq.${profile.id}),and(user_id.eq.${profile.id},friend_id.eq.${user.id})`
        );
    if (checkError) {
      console.error('Error checking existing friendship:', checkError);
      return;
    }
    if (existing && existing.length >0) {
      alert("You are already friends or have a pending request with this user."); //no duplicate friends
      return;
    }
    const {error: insertError} = await supabase.from('friends').insert({
      user_id:user.id,
      friend_id: profile.id,
      status: 'pending',
    });
    if(insertError) {
      console.error('Error sending request:', insertError);
      return;
    }
    await loadFriends();
  };

  //accept a friend request from someone else
  const acceptRequest = async (friend: FriendRow) => {
    const { error } = await supabase
      .from('friends')
      .update({ status: 'accepted' })
      .eq('user_id', friend.user_id)
      .eq('friend_id', friend.friend_id);
      if (error) {
        console.error('Error accepting friend request:', error);
        return;
    }
    await loadFriends();
  };

  //reject a friend request from someone else
  const rejectRequest = async (f) => {
    const { error } = await supabase
      .from('friends')
      .delete()
      .match({ user_id: f.user_id, friend_id: f.friend_id });
    if (error) {
      console.error('Error rejecting request:', error);
      return;
    }
    await loadFriends();
  };

  //remove a pending friend request
  const cancelRequest = async (f: FriendRow) => {
    console.log('Cancel pressed:', f);
    const { error } = await supabase
      .from('friends')
      .delete()
      .match({ user_id: f.user_id, friend_id: f.friend_id, status: 'pending' });
    if (error) {
      console.error('Error canceling request:', error);
    } else {
        await loadFriends();
    }
  }

  //delete a friend from your friendlist
  const removeFriend = async (f: FriendRow) => {
    const {error} = await supabase
      .from('friends')
      .delete()
      .or(`and(user_id.eq.${f.user_id},friend_id.eq.${f.friend_id}),and(user_id.eq.${f.friend_id},friend_id.eq.${f.user_id})`);
    if (error) {
      console.error('Error removing friend:', error);
    } else {
      await loadFriends();
    }
  }

  const sentRequests = friends.filter(
    f => f.user_id === user?.id && f.status === 'pending'
  );

  const receivedRequests = friends.filter(
    f => f.friend_id === user?.id && f.status === 'pending'
  );

  const acceptedFriends = friends.filter(f => f.status === 'accepted');

  return (
    <AppContainer>
      <ScrollView
        style={[{ flex: 1 }, Platform.OS === 'web' ? ({ scrollbarWidth: 'none' } as any) : null]}
        showsVerticalScrollIndicator={false}
        scrollEnabled
        contentContainerStyle={{ paddingVertical: 16, paddingBottom: 160 }}
      >
        <H1>Friends</H1>
        <P>Search and add friends. Messaging lives in the Messages tab.</P>
        <Spacer h={16} />
        <Card>
          <Text style={styles.sectionTitle}>Find Friends</Text>
          <Text style={styles.label}>Search by username</Text>
          <TextInput
            style={styles.input}
            value={query}
            onChangeText={setQuery}
            placeholder="e.g. pasta_lover"
          />
          {searchError ? <Text style={styles.errorText}>{searchError}</Text> : null}
          <AppButton title="Search" onPress={search} />
          <Spacer h={10} />
          <Text style={styles.sectionSubtitle}>Results</Text>
          {results.length === 0 ? (
            <P style={styles.emptyText}>No users found.</P>
          ) : (
            results.map((p) => {
              const fullName =
                p.full_name && !isLikelyEmail(p.full_name) ? p.full_name : null;
              return (
                <View key={p.id} style={styles.searchResult}>
                  <Avatar uri={p.avatar_url || undefined} size={44} />
                  <View style={styles.friendDetails}>
                    <Text style={styles.friendName}>@{p.username || 'user'}</Text>
                    {fullName ? <Text style={styles.friendSub}>{fullName}</Text> : null}
                  </View>
                  <View style={styles.buttonGroup}>
                    <AppButton
                      title="Request"
                      onPress={() => requestFriend(p)}
                      style={styles.greenButton}
                    />
                    <AppButton
                      title="View"
                      variant="secondary"
                      onPress={() => openPublicProfile(p.id, p.username)}
                    />
                  </View>
                </View>
              );
            })
          )}
        </Card>
        <Card>
          
          <Text style={styles.sectionTitle}>Friends</Text>
          {acceptedFriends.length === 0 ? (
            <P style={styles.emptyText}>No accepted friends yet.</P>
          ) : (
            acceptedFriends.map((f) => {
              const profile = resolveFriendProfile(f);
              const fullName =
                profile?.full_name && !isLikelyEmail(profile.full_name)
                  ? profile.full_name
                  : null;
              return (
                <View key={`${f.user_id}-${f.friend_id}`} style={styles.friendRow}>
                  <Avatar uri={profile?.avatar_url || undefined} size={48} />
                  <View style={styles.friendDetails}>
                    <Text style={styles.friendName}>@{profile?.username ?? 'unknown'}</Text>
                    {fullName ? <Text style={styles.friendSub}>{fullName}</Text> : null}
                  </View>
                  <View style={styles.friendActions}>
                    <AppButton
                      title="View"
                      variant="secondary"
                      onPress={() => {
                        const id = f.user_id === user?.id ? f.friend_id : f.user_id;
                        openPublicProfile(id, profile?.username);
                      }}
                    />
                    <AppButton
                      title="Remove"
                      onPress={() => {
                        if (Platform.OS === 'web') {
                          if (confirm('Are you sure you want to remove this friend?')) {
                            removeFriend(f);
                          }
                        } else {
                          Alert.alert(
                            'Remove Friend',
                            'Are you sure you want to remove this friend?',
                            [
                              { text: 'No', style: 'cancel' },
                              { text: 'Yes, Remove', style: 'destructive', onPress: () => removeFriend(f) },
                            ]
                          );
                        }
                      }}
                    />
                  </View>
                </View>
              );
            })
          )}
        </Card>

        <Spacer h={16} />

        <Row gap={16} style={styles.requestsRow}>
          <Card style={styles.flexCard}>
            <Text style={styles.sectionTitle}>Incoming Requests</Text>
            {receivedRequests.length === 0 ? (
              <P style={styles.emptyText}>No incoming requests.</P>
            ) : (
              receivedRequests.map((f) => {
                const profile = f.user;
                const fullName =
                  profile?.full_name && !isLikelyEmail(profile.full_name)
                    ? profile.full_name
                    : null;
                return (
                  <View key={`${f.user_id}-${f.friend_id}`} style={styles.requestRow}>
                    <Avatar uri={profile?.avatar_url || undefined} size={44} />
                    <View style={styles.friendDetails}>
                      <Text style={styles.friendName}>@{profile?.username ?? 'unknown'}</Text>
                      {fullName ? <Text style={styles.friendSub}>{fullName}</Text> : null}
                      <Text style={styles.requestStatus}>Waiting for your response</Text>
                    </View>
                    <View style={styles.requestActions}>
                      <AppButton
                        title="Accept"
                        style={styles.greenButton}
                        onPress={() => acceptRequest(f)}
                      />
                      <AppButton
                        title="Reject"
                        onPress={() => {
                          if (Platform.OS === 'web') {
                            if (confirm('Reject this friend request?')) {
                              rejectRequest(f);
                            }
                          } else {
                            Alert.alert(
                              'Reject Friend Request',
                              'Are you sure you want to reject this friend request?',
                              [
                                { text: 'No', style: 'cancel' },
                                { text: 'Yes, Reject', style: 'destructive', onPress: () => rejectRequest(f) },
                              ]
                            );
                          }
                        }}
                      />
                    </View>
                  </View>
                );
              })
            )}
          </Card>

          <Card style={styles.flexCard}>
            <Text style={styles.sectionTitle}>Sent Requests</Text>
            {sentRequests.length === 0 ? (
              <P style={styles.emptyText}>No outgoing requests.</P>
            ) : (
              sentRequests.map((f) => {
                const profile = f.friend;
                const fullName =
                  profile?.full_name && !isLikelyEmail(profile.full_name)
                    ? profile.full_name
                    : null;
                return (
                  <View key={`${f.user_id}-${f.friend_id}`} style={styles.requestRow}>
                    <Avatar uri={profile?.avatar_url || undefined} size={44} />
                    <View style={styles.friendDetails}>
                      <Text style={styles.friendName}>@{profile?.username ?? 'unknown'}</Text>
                      {fullName ? <Text style={styles.friendSub}>{fullName}</Text> : null}
                      <Text style={styles.requestStatus}>Awaiting their response</Text>
                    </View>
                    <View style={styles.requestActions}>
                      <AppButton
                        title="Cancel"
                        onPress={() => {
                          if (Platform.OS === 'web') {
                            if (confirm('Cancel this friend request?')) {
                              cancelRequest(f);
                            }
                          } else {
                            Alert.alert(
                              'Cancel Friend Request',
                              'Are you sure you want to cancel this friend request?',
                              [
                                { text: 'No', style: 'cancel' },
                                { text: 'Yes, Cancel', style: 'destructive', onPress: () => cancelRequest(f) },
                              ]
                            );
                          }
                        }}
                      />
                    </View>
                  </View>
                );
              })
            )}
          </Card>
        </Row>

        <Spacer h={16} />

        

        <Spacer h={16} />
        <AppButton title="Open Messages" onPress={() => nav.navigate('Messages')} />
      </ScrollView>
    </AppContainer>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 12, color: '#666', marginBottom: 6 },
  input: {
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    backgroundColor: '#fff',
  },
  buttonGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
    flexShrink: 0,
    flexWrap: 'wrap',
  },
  greenButton: {
    backgroundColor: '#4CAF50',
  },
  sectionTitle: { fontSize: 16, fontWeight: '800', marginBottom: 8 },
  sectionSubtitle: { fontSize: 14, fontWeight: '600', marginBottom: 4 },
  emptyText: { color: '#888', fontStyle: 'italic', textAlign: 'center' },
  requestsRow: { alignItems: 'stretch' },
  flexCard: { flex: 1, minWidth: 280 },
  friendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomColor: '#eee',
    borderBottomWidth: 1,
  },
  friendDetails: { flex: 1 },
  friendName: { fontSize: 15, fontWeight: '700' },
  friendSub: { fontSize: 13, color: '#666', marginTop: 2 },
  friendActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
    flexWrap: 'wrap',
  },
  requestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomColor: '#eee',
    borderBottomWidth: 1,
  },
  requestActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginLeft: 'auto',
    flexWrap: 'wrap',
  },
  requestStatus: { fontSize: 12, color: '#777', marginTop: 2 },
  searchResult: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomColor: '#eee',
    borderBottomWidth: 1,
  },
  errorText: { color: '#c0392b', fontSize: 12, marginBottom: 8 },
});
