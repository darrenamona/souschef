import React from 'react';
import { View, Text, StyleSheet, Image, ScrollView } from 'react-native';
import { AppContainer, H1, P, Card, AppButton, Spacer, Row } from '../components/ui';
import { getUserById, getUserLessons, getUserPosts } from '../mock/social';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';

type Params = { UserProfile: { userId: string } };

export default function UserProfileScreen() {
  const route = useRoute<RouteProp<Params, 'UserProfile'>>();
  const nav = useNavigation<any>();
  const userId = route.params?.userId;
  const user = userId ? getUserById(userId) : undefined;

  if (!user) return (
    <AppContainer>
      <P>User not found.</P>
    </AppContainer>
  );

  const lessons = getUserLessons(user.id);
  const posts = getUserPosts(user.id);


  return (
    <AppContainer>
      <ScrollView contentContainerStyle={{ paddingVertical: 12 }}>
        <Row gap={16}>
          <Card style={{ minWidth: 280 }}>
            <H1>@{user.username}</H1>
            <P>{user.fullName}</P>
            <Spacer h={6} />
            <P>{user.bio || 'No bio yet.'}</P>
            <Spacer h={12} />
            <Row gap={12}>
              <P><Text style={styles.bold}>{user.followers}</Text> followers</P>
              <P><Text style={styles.bold}>{user.following}</Text> following</P>
              <P><Text style={styles.bold}>{user.dishes}</Text> dishes</P>
            </Row>
            <Spacer h={10} />
            <Row gap={8}>
              <AppButton title='Add Friend' onPress={() => {}} />
              <AppButton title='Message' onPress={() => nav.navigate('Messages', { userId: user.id })} variant='secondary' />
            </Row>
          </Card>

          <Card style={{ flex: 1 }}>
            <Text style={styles.section}>Lessons</Text>
            {lessons.length === 0 ? <P>No lessons yet.</P> : lessons.map((l) => (<P key={l}>• {l}</P>))}
            <Spacer h={10} />
            <Text style={styles.section}>Feed</Text>
            <Row gap={10}>
              {posts.length === 0 ? <P>No posts yet.</P> : posts.map(p => (
                <Image key={p.id} source={{ uri: p.image }} style={styles.thumb} />
              ))}
            </Row>
          </Card>
        </Row>
      </ScrollView>
    </AppContainer>
  );
}

const styles = StyleSheet.create({
  bold: { fontWeight: '800' },
  section: { fontWeight: '800', marginBottom: 6 },
  thumb: { width: 120, height: 120, borderRadius: 10, backgroundColor: '#eee' },
});

