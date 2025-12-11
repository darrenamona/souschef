import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, TextInput, FlatList, Pressable, Alert, Platform, ScrollView } from 'react-native';
import { AppContainer, H1, P, Card, AppButton, Spacer, Row } from '../components/ui';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useIsWide } from '../lib/layout';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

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
  user: Profile;
  friend: Profile;
};

type Message = {
  id: string;
  sender_id: string;
  recipient_id: string;
  content: string;
  created_at: string;
};

export default function MessagesScreen() {
  const { user } = useAuth();
  const nav = useNavigation<any>();
  const [friends, setFriends] = useState<Profile[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const wide = useIsWide(900);

  const isLikelyEmail = (value?: string | null) => {
    if (!value) return false;
    return /[^\s@]+@[^\s@]+\.[^\s@]+/.test(value);
  };

useEffect(() => {
  if (user) loadFriends();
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
        user:fk_friends_user ( id, username, full_name, avatar_url ),
        friend:fk_friends_friend ( id, username, full_name, avatar_url )
      `)
      .or(`user_id.eq.${user.id},friend_id.eq.${user.id}`)
      .eq('status', 'accepted');

    if (error) {
      console.error('Error loading friends:', error);
      return;
    }
    const normalized: Profile[] = (data ?? []).map((f: any) => {
    const userProfile = Array.isArray(f.user) ? f.user[0] : f.user;
    const friendProfile = Array.isArray(f.friend) ? f.friend[0] : f.friend;
    const other = f.user_id === user.id ? friendProfile : userProfile;
    return other;
  });
    setFriends(normalized);
  };

  // Start/stop realtime + light polling only while this screen is focused
  useFocusEffect(
    React.useCallback(() => {
      if (!user || !selectedId) return undefined;
      let stopped = false;
      // Initial fetch
      loadMessages(selectedId);
      // Realtime subscription
      const unsubscribe = subscribeToMessages(selectedId);
      // Lightweight polling fallback every 12s to catch any missed events
      const pollId = setInterval(() => {
        if (!stopped) loadMessages(selectedId);
      }, 12000);

      return () => {
        stopped = true;
        clearInterval(pollId);
        try { unsubscribe?.(); } catch {}
      };
    }, [user?.id, selectedId])
  );
    const loadMessages = async (friendId: string) => {
    setLoading(true);
    const { data, error } = await supabase
      .from('messages')
      .select('id, sender_id, recipient_id, content, created_at')
      .or(
        `and(sender_id.eq.${user!.id},recipient_id.eq.${friendId}),and(sender_id.eq.${friendId},recipient_id.eq.${user!.id})`
      )
      .order('created_at', { ascending: true });
    if (error) {
      console.error('Error loading messages:', error);
    } else {
      setMessages(data ?? []);
    }
    setLoading(false);
  };

  //opens a chat with a friend
  const subscribeToMessages = (friendId: string) => {
    const channel = supabase
      .channel(`messages-${friendId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `or(and(sender_id.eq.${user!.id},recipient_id.eq.${friendId}),and(sender_id.eq.${friendId},recipient_id.eq.${user!.id}))`,
        },
        (payload) => {
          setMessages((prev) => [...prev, payload.new as Message]);
        }
      )
      .subscribe();
    return () => {
      try { supabase.removeChannel(channel); } catch {}
    };
  };

  //sends a message
  const send = async () => {
    if (!selectedId || !text.trim() || !user) return;
    const { data: friendship } = await supabase
      .from('friends')
      .select('*')
      .or(
        `and(user_id.eq.${user.id},friend_id.eq.${selectedId}),and(user_id.eq.${selectedId},friend_id.eq.${user.id})`
      )
      .eq('status', 'accepted')
      .maybeSingle();
    if (!friendship) {
      Alert.alert('Not Friends', 'You can only message accepted friends.');
      return;
    }
    const { error } = await supabase.from('messages').insert({
      sender_id: user.id,
      recipient_id: selectedId,
      content: text.trim(),
    });
    if (error) {
      console.error('Error sending message:', error);
      Alert.alert('Error', 'Could not send message.');
    } else {
      setText('');
      await loadMessages(selectedId); 
    }
  };

  const selectedUser = friends.find((f) => f.id === selectedId);

  return (
    <AppContainer>
      <H1>Messages</H1>
      {/* Friends List */}
      <Row gap={12} style={{ alignItems: 'flex-start' }}>
        <Card style={{ width: wide ? 300 : '100%', minHeight: 360 }}>
          <Text style={styles.sectionTitle}>Friends</Text>
          {friends.length === 0 ? (
            <P>No accepted friends yet.</P>) : 
            (<ScrollView>
              {friends.map((f) => (
                <Pressable
                  key={f.id}
                  onPress={() => setSelectedId(f.id)}
                  style={({ pressed }) => [
                    styles.friendItem,
                    selectedId === f.id && styles.friendSelected,
                    pressed && { opacity: 0.7 },
                  ]}
                >
                  <Text style={styles.username}>@{f.username}</Text>
                  <Text style={styles.sub}>
                    {f.full_name && !isLikelyEmail(f.full_name) ? f.full_name : 'Friends since:'}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          )}
        </Card>
        {/* Messaging Box */}
        <Card style={{ flex: 1, minHeight: 360 }}>
          {!selectedUser ? (
            <P>Select a friend to start chatting.</P>) : 
            (<>
              <Text style={styles.chatHeader}>Chat with @{selectedUser.username}</Text>
              <FlatList
                data={messages}
                keyExtractor={(m) => m.id}
                refreshing={loading}
                renderItem={({ item }) => (
                  <Text
                    style={[
                      styles.msg,
                      item.sender_id === user?.id ? styles.me : styles.them,
                    ]}
                  >
                    {item.content}
                  </Text>
                )}
              />
              <Spacer h={8} />
              <Row gap={8}>
                {/* Messsage Input Bar */}
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="Message…"
                  value={text}
                  onChangeText={setText}
                />
                {/* Send Message Button */}
                <AppButton title="Send" onPress={send} />
              </Row>
            </>
          )}
        </Card>
      </Row>
    </AppContainer>
  );
}

const styles = StyleSheet.create({
  sectionTitle: { fontSize: 16, fontWeight: '800', marginBottom: 8 },
  friendItem: {
    paddingVertical: 10,
    borderBottomColor: '#eee',
    borderBottomWidth: 1,
  },
  friendSelected: {
    backgroundColor: '#f0f0f0',
  },
  username: { fontWeight: '700' },
  sub: { color: '#666' },
  chatHeader: { fontWeight: '800', marginBottom: 8, fontSize: 16 },
  input: {
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    backgroundColor: '#fff',
  },
  msg: { paddingVertical: 4 },
  me: { textAlign: 'right', color: '#111' },
  them: { textAlign: 'left', color: '#555' },
});
