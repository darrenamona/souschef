import React, { useEffect, useState, useRef } from "react";
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Platform, Pressable, Image, NativeScrollEvent, NativeSyntheticEvent } from "react-native";
import { RouteProp, useRoute } from "@react-navigation/native";
import { AppContainer, Card, H1, P, AppButton, Row, Spacer, Avatar } from "../components/ui";
import { supabase } from "../lib/supabase";
import { useNavigation } from '@react-navigation/native';


type PublicParams = { userId?: string; username?: string };
type UserProfilePublicRoute = RouteProp<{ params: PublicParams }, "params">;

export default function UserProfilePublic() {
  const route = useRoute<UserProfilePublicRoute>();
  const { userId: userIdParam, username } = route.params;
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [friends, setFriends] = useState<any[]>([]);
  const [friendProfiles, setFriendProfiles] = useState<any[]>([]);
  const [completedLessons, setCompletedLessons] = useState<any[]>([]);
  const [loadingCompletions, setLoadingCompletions] = useState(true);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [currentDishIndex, setCurrentDishIndex] = useState(0);
  const dishesScrollViewRef = useRef<ScrollView>(null);
  const nav = useNavigation<any>();
  
  const isLikelyEmail = (value?: string | null) => {
    if (!value) return false;
    return /[^\s@]+@[^\s@]+\.[^\s@]+/.test(value);
  };

  // Carousel handlers for dishes
  const cardWidth = 152;
  const gap = 12;
  const totalCardWidth = cardWidth + gap;

  const handleDishesScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const scrollX = event.nativeEvent.contentOffset.x;
    const index = Math.round(scrollX / totalCardWidth);
    setCurrentDishIndex(index);
    setCanScrollLeft(scrollX > 10);

    const maxScrollX = (completedLessons.length - 1) * totalCardWidth;
    setCanScrollRight(scrollX < maxScrollX - 10);
  };

  const scrollDishesToIndex = (index: number) => {
    if (dishesScrollViewRef.current) {
      const offset = index * totalCardWidth;
      dishesScrollViewRef.current.scrollTo({ x: offset, animated: true });
    }
  };

  const handleScrollDishesLeft = () => {
    if (canScrollLeft) {
      scrollDishesToIndex(Math.max(0, currentDishIndex - 1));
    }
  };

  const handleScrollDishesRight = () => {
    if (canScrollRight) {
      scrollDishesToIndex(Math.min(completedLessons.length - 1, currentDishIndex + 1));
    }
  };


  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true);
      let resolvedId = userIdParam || '';
      let profileData: any = null;

      // If username provided, resolve to user id and reuse the profile row
      if (!resolvedId && username) {
        const { data, error } = await supabase
          .from('profiles')
          .select('id, username, full_name, avatar_url, created_at')
          .eq('username', username)
          .maybeSingle();
        if (error) console.error('Error fetching by username:', error);
        if (!data) {
          setProfile(null);
          setFriends([]);
          setLoading(false);
          return;
        }
        resolvedId = data.id;
        profileData = data;
      }

      if (!profileData && resolvedId) {
        const { data, error } = await supabase
          .from('profiles')
          .select('id, username, full_name, avatar_url, created_at')
          .eq('id', resolvedId)
          .single();
        if (error) console.error('Error fetching profile:', error);
        profileData = data;
      }

      if (!profileData) {
        setProfile(null);
        setFriends([]);
        setLoading(false);
        return;
      }

      const { data: friendData, error: friendError } = await supabase
        .from('friends')
        .select(`
          user_id,
          friend_id,
          status,
          user_profile:user_id (id, username, full_name, avatar_url),
          friend_profile:friend_id (id, username, full_name, avatar_url)
        `)
        .or(`user_id.eq.${profileData.id},friend_id.eq.${profileData.id}`)
        .eq('status', 'accepted');
      if (friendError) console.error('Error fetching friends:', friendError);

      setProfile(profileData);
      setFriends(friendData || []);
      // Resolve friend profiles to ensure we can show them even if joins are partial
      if (friendData && friendData.length) {
        const otherIds = friendData
          .map((f: any) => (f.user_id === profileData.id ? f.friend_id : f.user_id))
          .filter(Boolean);
        const uniqueIds = Array.from(new Set(otherIds));
        if (uniqueIds.length) {
          const { data: profilesData, error: profilesError } = await supabase
            .from('profiles')
            .select('id, username, full_name, avatar_url')
            .in('id', uniqueIds);
          if (profilesError) {
            console.error('Error fetching friend profiles:', profilesError);
            setFriendProfiles([]);
          } else {
            setFriendProfiles(profilesData || []);
          }
        } else {
          setFriendProfiles([]);
        }
      } else {
        setFriendProfiles([]);
      }
      setLoading(false);
    };

    fetchAll();
  }, [userIdParam, username]);

  // Fetch completed lessons for the viewed user
  useEffect(() => {
    const fetchCompletions = async () => {
      if (!profile?.id) {
        setLoadingCompletions(false);
        return;
      }
      setLoadingCompletions(true);
      try {
        const { data, error } = await supabase.rpc('get_user_completed_lessons', {
          p_user_id: profile.id
        });
        if (error) {
          console.error('Error fetching completed lessons:', error);
        } else {
          setCompletedLessons(data || []);
        }
      } catch (err) {
        console.error('Unexpected error fetching completions:', err);
      } finally {
        setLoadingCompletions(false);
      }
    };
    fetchCompletions();
  }, [profile?.id]);

  if (loading) {
    return (
      <AppContainer>
        <ActivityIndicator style={{ marginTop: 60 }} />
      </AppContainer>
    );
  }

  if (!profile) {
    return (
      <AppContainer>
        <Text style={{ textAlign: "center", marginTop: 40 }}>User not found.</Text>
      </AppContainer>
    );
  }

  const memberSince = profile.created_at ? new Date(profile.created_at) : null;
  const activeDays = memberSince
    ? Math.max(1, Math.ceil((Date.now() - memberSince.getTime()) / (1000 * 60 * 60 * 24)))
    : 0;

  return (
    <AppContainer padded={false}>
      <ScrollView
        style={[
          styles.main,
          Platform.OS === "web" ? ({ scrollbarWidth: "none" } as any) : null,
        ]}
        contentContainerStyle={{ padding: 32, paddingBottom: 160, maxWidth: 800, alignSelf: 'center', width: '100%' }}
      >
        <Card>
          <View style={{ padding: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
              <Avatar uri={profile.avatar_url || undefined} size={180} shape="circle" />
              <View style={{ marginLeft: 48, flex: 1 }}>
                <View style={styles.nameRow}>
                  <Text style={styles.username}>@{profile.username}</Text>
                </View>
                {profile.full_name && !isLikelyEmail(profile.full_name) && (
                  <Text style={styles.handle}>{profile.full_name}</Text>
                )}

                <View style={styles.statRow}>
                  <Text style={styles.statNumber}>{completedLessons.length}</Text>
                  <Text style={styles.statLabel}>Meals Made</Text>
                </View>
                <View style={styles.statRow}>
                  <Text style={styles.statNumber}>{activeDays}</Text>
                  <Text style={styles.statLabel}>day(s) on SousChef</Text>
                </View>
              </View>
            </View>
          </View>
        </Card>

        <Spacer h={24} />

        {/* Dishes Prepared */}
        <Text style={styles.sectionTitle}>Dishes prepared</Text>
        <Spacer h={8} />
        {loadingCompletions ? (
          <Card>
            <Text style={{ color: '#777', padding: 16 }}>Loading completed lessons...</Text>
          </Card>
        ) : completedLessons.length === 0 ? (
          <Card>
            <Text style={{ color: '#777', padding: 16 }}>No lessons completed yet 🍳</Text>
          </Card>
        ) : (
          <Card>
            <View style={styles.dishesCarouselWrapper}>
              {canScrollLeft && <View style={[styles.edgeFade, styles.edgeFadeLeft]} pointerEvents="none" />}

              <ScrollView
                ref={dishesScrollViewRef}
                horizontal
                showsHorizontalScrollIndicator={false}
                scrollEnabled={true}
                onScroll={handleDishesScroll}
                scrollEventThrottle={16}
                contentContainerStyle={styles.dishesScrollContent}
                style={styles.dishesScrollView}
                decelerationRate="fast"
                snapToInterval={totalCardWidth}
                snapToAlignment="start"
              >
                {completedLessons.map((lesson: any, index: number) => {
                  const getBadgeImage = (title: string) => {
                    const lowerTitle = title?.toLowerCase() || '';
                    if (lowerTitle.includes('scrambled') || lowerTitle.includes('egg')) {
                      return require('../../assets/ScrambledEggsLessonPlan.png');
                    }
                    if (lowerTitle.includes('bolognese')) {
                      return require('../../assets/BolognesePastaLessonPlan.png');
                    }
                    if (lowerTitle.includes('boiling')) {
                      return require('../../assets/BoilingPastaLessonBadge.png');
                    }
                    if (lowerTitle.includes('rice')) {
                      return require('../../assets/PreparingRiceLessonPlan.png');
                    }
                    if (lowerTitle.includes('toast') || lowerTitle.includes('bread')) {
                      return require('../../assets/ToastingBreadLessonPlan.png');
                    }
                    return null;
                  };

                  const badgeImage = getBadgeImage(lesson.lesson_title);

                  const formatDate = (dateString: string) => {
                    if (!dateString) return '';
                    const date = new Date(dateString);
                    const now = new Date();
                    const diffMs = now.getTime() - date.getTime();
                    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

                    if (diffDays === 0) {
                      return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
                    }
                    if (diffDays === 1) return 'Yesterday';
                    if (diffDays < 7) return `${diffDays} days ago`;
                    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
                  };

                  return (
                    <View key={lesson.lesson_id} style={styles.dishCard}>
                      <View style={styles.dishImage}>
                        {badgeImage ? (
                          <Image
                            source={badgeImage}
                            style={{ width: 90, height: 90 }}
                            resizeMode="contain"
                          />
                        ) : (
                          <Text style={{ fontSize: 48 }}>🍽️</Text>
                        )}
                      </View>
                      <Text style={styles.dishName}>{lesson.lesson_title}</Text>
                      {lesson.completed_at && (
                        <Text style={{ fontSize: 12, color: '#666', marginTop: 4 }}>
                          {formatDate(lesson.completed_at)}
                        </Text>
                      )}
                    </View>
                  );
                })}
              </ScrollView>

              {canScrollRight && <View style={[styles.edgeFade, styles.edgeFadeRight]} pointerEvents="none" />}

              {canScrollLeft && (
                <Pressable
                  onPress={handleScrollDishesLeft}
                  style={[styles.arrowButtonWrapper, styles.arrowButtonLeft]}
                >
                  <View style={styles.arrowButton}>
                    <Text style={styles.arrowIcon}>←</Text>
                  </View>
                </Pressable>
              )}
              {canScrollRight && (
                <Pressable
                  onPress={handleScrollDishesRight}
                  style={[styles.arrowButtonWrapper, styles.arrowButtonRight]}
                >
                  <View style={styles.arrowButton}>
                    <Text style={styles.arrowIcon}>→</Text>
                  </View>
                </Pressable>
              )}
            </View>
          </Card>
        )}

        <Spacer h={24} />

        <Spacer h={24} />
        <Card>
          <Text style={styles.sectionTitle}>Friends</Text>
          {friendProfiles.length > 0 ? (
            friendProfiles.map((friendProfile) => {
              return (
                <View key={friendProfile.id} style={styles.friendRow}>
                  <Avatar uri={friendProfile.avatar_url || undefined} size={48} />

                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.friendName}>@{friendProfile.username}</Text>
                    {friendProfile.full_name && !isLikelyEmail(friendProfile.full_name) && (
                      <Text style={styles.friendFull}>{friendProfile.full_name}</Text>
                    )}
                  </View>
                  <AppButton
                    title="View"
                    variant="secondary"
                    onPress={() =>
                      nav.navigate('UserProfilePublic', {
                        userId: friendProfile.id,
                        username: friendProfile.username,
                      })
                    }
                  />
                </View>
              );
            })
          ) : (
            <P style={{ color: "#777" }}>No public friends yet 👥</P>
          )}
</Card>

      </ScrollView>
    </AppContainer>
  );
}

const styles = StyleSheet.create({
  main: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center' },
  username: { fontSize: 24, fontWeight: '700', color: '#000' },
  handle: { fontSize: 16, color: '#666', marginTop: 4 },
  fullName: { fontSize: 18, color: "#666", marginTop: 6 },
  aboutContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    flexWrap: "wrap",
    paddingVertical: 16,
  },
  profileImageWrapper: { alignItems: "center", justifyContent: "center", marginBottom: 16 },
  profileStats: { flex: 1, paddingHorizontal: 16, rowGap: 16, alignItems: "flex-start" },
  statRow: {
    paddingBottom: 12,
    borderBottomWidth: 2,
    borderBottomColor: '#d0d0d0',
    width: 220,
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  statNumber: { fontSize: 28, fontWeight: '700', color: '#000', marginBottom: 4 },
  statLabel: { fontSize: 16, fontWeight: "600", color: "#444" },
  statValue: { fontSize: 16, color: "#000" },
  sectionTitle: { fontSize: 18, fontWeight: "700", marginBottom: 8 },
  friendRow: { flexDirection: "row", alignItems: "center", marginVertical: 8 },
  friendName: { fontSize: 16, fontWeight: "600" },
  friendFull: { fontSize: 14, color: "#777" },
  dishesCarouselWrapper: { position: 'relative', paddingVertical: 12 },
  dishesScrollView: { flex: 1 },
  dishesScrollContent: { gap: 12, paddingRight: 16, paddingLeft: 16 },
  dishCard: {
    backgroundColor: '#f5f5f5',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#d0d0d0',
    minWidth: 120,
  },
  dishImage: {
    width: 96,
    height: 96,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  dishName: { fontSize: 14, fontWeight: '600', textAlign: 'center' },
  edgeFade: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 80,
    zIndex: 10,
    pointerEvents: 'none',
  },
  edgeFadeLeft: {
    left: 0,
    ...(Platform.OS === 'web'
      ? {
          background: 'linear-gradient(to right, rgba(255,255,255,0.95), transparent)',
        } as any
      : {}),
  },
  edgeFadeRight: {
    right: 0,
    ...(Platform.OS === 'web'
      ? {
          background: 'linear-gradient(to left, rgba(255,255,255,0.95), transparent)',
        } as any
      : {}),
  },
  arrowButtonWrapper: {
    position: 'absolute',
    top: '50%',
    marginTop: -22,
    width: 60,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
    ...(Platform.OS === 'web'
      ? {
          cursor: 'pointer',
        } as any
      : {}),
  },
  arrowButtonLeft: {
    left: 0,
  },
  arrowButtonRight: {
    right: 0,
  },
  arrowButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(128, 128, 128, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    ...(Platform.OS === 'web'
      ? {
          transition: 'all 0.2s ease',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.3)',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
        } as any
      : {
          shadowColor: '#000',
          shadowOpacity: 0.3,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 4 },
          elevation: 8,
        }),
  },
  arrowIcon: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
    marginTop: -3,
    ...(Platform.OS === 'web'
      ? {
          userSelect: 'none',
        } as any
      : {}),
  },
});
