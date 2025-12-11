import React, { useEffect, useState } from 'react';
import { View, TextInput, StyleSheet, FlatList, Text, Pressable } from 'react-native';
import { AppContainer, H1, P, Card, Spacer } from '../components/ui';
import { searchUsers } from '../mock/social';
import { useNavigation } from '@react-navigation/native';

export default function SearchUsersScreen() {
  const [q, setQ] = useState('');
  const [items, setItems] = useState(searchUsers(''));
  const nav = useNavigation<any>();

  useEffect(() => {
    const id = setTimeout(() => setItems(searchUsers(q)), 150);
    return () => clearTimeout(id);
  }, [q]);

  return (
    <AppContainer>
      <H1>Search</H1>
      <P>Find people by username</P>
      <Spacer h={8} />
      <TextInput style={styles.input} value={q} onChangeText={setQ} placeholder='Search username…' />
      <Spacer h={8} />
      <Card>
        {items.length === 0 ? <P>No users found.</P> : (
          <FlatList
            data={items}
            keyExtractor={(u) => u.id}
            renderItem={({ item }) => (
              <Pressable onPress={() => nav.navigate('UserProfile', { userId: item.id })} style={({ pressed, hovered }) => [styles.row, hovered && { backgroundColor: '#fafafa' }, pressed && { opacity: 0.9 }]}>
                <Text style={styles.username}>@{item.username}</Text>
                <Text style={styles.sub}>{item.fullName}</Text>
              </Pressable>
            )}
          />
        )}
      </Card>
    </AppContainer>
  );
}

const styles = StyleSheet.create({
  input: { borderColor: '#ccc', borderWidth: 1, borderRadius: 10, padding: 12 },
  row: { paddingVertical: 12, paddingHorizontal: 8, borderBottomColor: '#eee', borderBottomWidth: 1 },
  username: { fontWeight: '800' },
  sub: { color: '#555' },
});

