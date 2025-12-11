import React, { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ActivityIndicator, ScrollView, Platform, Image } from "react-native";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { supabase } from "../lib/supabase";
import { useAuth } from "../contexts/AuthContext";
import { AppContainer, H1, P, Card, Avatar, Row, AppButton, Spacer } from "../components/ui";
import { useIsWide } from "../lib/layout";
import { FeaturedLessons } from "../components/FeaturedLessons";
import { FeaturedLesson } from "../components/FeaturedLessonCard";
import { ALL_LESSONS } from "../data/lessons";
import { BOILING_PASTA_LESSON_PLAN } from "./BoilingPastaLessonScreen";
import { SCRAMBLED_EGGS_LESSON_PLAN } from "./ScrambledEggsLessonScreen";
import { COOKING_RICE_LESSON_PLAN } from "./CookingRiceLessonScreen";
import { TOASTING_BREAD_LESSON_PLAN } from "./ToastingBreadLessonScreen";
import { BOLOGNESE_PASTA_LESSON_PLAN } from "./BolognesePastaLessonScreen";

export default function DashboardScreen() {
  const [lessons, setLessons] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileUsername, setProfileUsername] = useState<string>('');
  const [profileAvatar, setProfileAvatar] = useState<string>('');
  const [completedLessonIds, setCompletedLessonIds] = useState<Set<string>>(new Set());
  const nav = useNavigation<any>();
  const { user } = useAuth();
  const wide = useIsWide(); // ensure hook order is stable (before any early returns)

  // Featured lessons data - using icons from actual lesson screens
  const featuredLessons: FeaturedLesson[] = [
    {
      id: BOILING_PASTA_LESSON_PLAN.id,
      title: BOILING_PASTA_LESSON_PLAN.title,
      description: BOILING_PASTA_LESSON_PLAN.subtitle,
      imageUrl: BOILING_PASTA_LESSON_PLAN.icon,
      completedCount: 12500,
    },
    {
      id: SCRAMBLED_EGGS_LESSON_PLAN.id,
      title: SCRAMBLED_EGGS_LESSON_PLAN.title,
      description: SCRAMBLED_EGGS_LESSON_PLAN.subtitle,
      imageUrl: SCRAMBLED_EGGS_LESSON_PLAN.icon,
      completedCount: 8300,
    },
    {
      id: BOLOGNESE_PASTA_LESSON_PLAN.id,
      title: BOLOGNESE_PASTA_LESSON_PLAN.title,
      description: BOLOGNESE_PASTA_LESSON_PLAN.subtitle,
      imageUrl: BOLOGNESE_PASTA_LESSON_PLAN.icon,
      completedCount: 15700,
    },
    {
      id: COOKING_RICE_LESSON_PLAN.id,
      title: COOKING_RICE_LESSON_PLAN.title,
      description: COOKING_RICE_LESSON_PLAN.subtitle,
      imageUrl: COOKING_RICE_LESSON_PLAN.icon,
      completedCount: 9500,
    },
    {
      id: TOASTING_BREAD_LESSON_PLAN.id,
      title: TOASTING_BREAD_LESSON_PLAN.title,
      description: TOASTING_BREAD_LESSON_PLAN.subtitle,
      imageUrl: TOASTING_BREAD_LESSON_PLAN.icon,
      completedCount: 6200,
    },
  ];

  const handleStartLesson = (lesson: FeaturedLesson) => {
    // Map lesson IDs to navigation routes
    const routeMap: Record<string, string> = {
      'boiling-pasta': 'BoilingPasta',
      'scrambled-eggs': 'ScrambledEggs',
      'bolognese-pasta': 'BolognesePasta',
      'cooking-rice': 'CookingRice',
      'toasting-bread': 'ToastingBread',
    };

    const route = routeMap[lesson.id];
    if (route) {
      nav.navigate(route as any);
    } else {
      // Fallback to generic lesson screen
      const lessonConfig = ALL_LESSONS.find(l => l.id === lesson.id);
      if (lessonConfig) {
        nav.navigate('Lesson', { lesson: lessonConfig });
      }
    }
  };

  useEffect(() => {
    const fetchLessons = async () => {
      const fallbackLessons = [
        { id: 'boil', title: 'Boiling Basics', description: 'Learn how to boil water!' },
        { id: 'eggs', title: 'Scrambled Eggs', description: 'Creamy, fluffy eggs every time.' },
        { id: 'rice', title: 'Cooking Rice', description: 'Perfect, fluffy rice on the stove.' },
        { id: 'toast', title: 'Toasting Bread', description: 'Golden, crispy toast consistently.' },
      ];
      try {
        const { data, error } = await supabase.from("lessons").select("*");
        if (error) {
          console.error("Error loading lessons:", JSON.stringify(error, null, 2));
          setLessons(fallbackLessons);
        } else {
          const rows = data || [];
          setLessons(rows.length > 0 ? rows : fallbackLessons);
        }
      } catch (err) {
        console.warn('Lessons fetch failed, using fallback list.');
        setLessons(fallbackLessons);
      } finally {
        setLoading(false);
      }
    };
    fetchLessons();
  }, []);

  useEffect(() => {
    const loadProfile = async () => {
      if (!user?.id) { setProfileLoading(false); return; }
      setProfileLoading(true);
      const { data, error } = await supabase
        .from('profiles')
        .select('username, avatar_url')
        .eq('id', user.id)
        .maybeSingle();
      if (!error && data) {
        setProfileUsername(((data as any).username as string) || '');
        setProfileAvatar(((data as any).avatar_url as string) || '');
      }
      setProfileLoading(false);
    };
    loadProfile();
  }, [user?.id]);

  // Fetch completed lessons to determine replay state - refetch on screen focus
  useFocusEffect(
    useCallback(() => {
      const loadCompletions = async () => {
        if (!user?.id) return;
        try {
          const { data, error } = await supabase.rpc('get_user_completed_lessons');
          console.log('📊 [DASHBOARD] Completed lessons data:', data);
          if (!error && data) {
            // Map lesson titles to a Set for quick lookup
            const completedTitles = new Set<string>(
              data.map((lesson: any) => (lesson.lesson_title as string)?.toLowerCase()).filter(Boolean)
            );
            console.log('✅ [DASHBOARD] Completed titles (lowercase):', Array.from(completedTitles));
            console.log('🎯 [DASHBOARD] Featured lesson titles:', featuredLessons.map(l => l.title.toLowerCase()));
            setCompletedLessonIds(completedTitles);
          }
        } catch (err) {
          console.error('Error loading completions:', err);
        }
      };
      loadCompletions();
    }, [user?.id])
  );

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator />
      </View>
    );
  }

  // Match ProfileScreen logic: prefer username, then email prefix, then fallback
  const dbUsername = profileUsername?.trim();
  const displayName = dbUsername || (user?.email ? user.email.split('@')[0] : undefined) || 'Chef';
  const avatarUrl = (profileAvatar?.trim()) || ((user?.user_metadata?.avatar_url as string) || '');

  return (
    <AppContainer>
      <ScrollView
        style={[{ flex: 1 }, Platform.OS === 'web' ? ({ scrollbarWidth: 'none' } as any) : null]}
        showsVerticalScrollIndicator={false}
        scrollEnabled
        contentContainerStyle={{ paddingVertical: 16, paddingBottom: 160 }}
      >
        <Row gap={16} center>
          <Avatar uri={avatarUrl} />
          <View style={{ flex: 1 }}>
            <H1>Welcome, {displayName}</H1>
            <P>Let's build your skills.</P>
          </View>
        </Row>
        <Spacer h={16} />

        <H1 style={{ fontSize: 18 }}>Featured Lessons</H1>
        <Spacer h={8} />
        <FeaturedLessons
          lessons={featuredLessons.map(lesson => {
            // Strip emojis from title before checking completion
            const cleanTitle = lesson.title.replace(/[\p{Emoji}\p{Emoji_Presentation}\p{Emoji_Modifier}\p{Emoji_Modifier_Base}\p{Emoji_Component}]/gu, '').trim().toLowerCase();
            return {
              ...lesson,
              isCompleted: completedLessonIds.has(cleanTitle),
            };
          })}
          onStartLesson={handleStartLesson}
        />

        <Spacer h={20} />
        <H1 style={{ fontSize: 18 }}>AI Recipes</H1>
        <Spacer h={8} />
        <Card style={{ width: '100%', backgroundColor: '#f8f9fa', borderWidth: 2, borderColor: '#e0e0e0' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12, justifyContent: 'space-between', gap: 12, paddingVertical: 8 }}>
            <Text style={{ fontSize: 32, marginRight: 12 }}>🤖</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 18, fontWeight: '800', marginBottom: 4 }}>Random AI Recipe</Text>
              <Text style={{ fontSize: 14, color: '#666' }}>Get a unique recipe generated just for you</Text>
            </View>
            <AppButton
              title="Generate Recipe"
              onPress={() => nav.navigate('AIRandomRecipe')}
              variant="primary"
              style={{ paddingHorizontal: 16, minWidth: undefined, alignSelf: 'center' }}
            />
          </View>
          <P style={{ fontSize: 13, color: '#555', marginBottom: 12 }}>
            Click below to generate a random recipe with step-by-step instructions. Each recipe is unique!
          </P>
        </Card>

        {/* <Spacer h={20} />
        <H1 style={{ fontSize: 18 }}>Sample Lessons</H1>
        <Spacer h={8} />
        {lessons.length === 0 ? (
          <P>No lessons found.</P>
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 16 }}>
            {lessons.map((lesson) => (
              <Card key={lesson.id} style={{ width: wide ? '48%' : '100%' }}>
                <Text style={styles.lessonTitle}>{lesson.title}</Text>
                {!!lesson.description && <Text style={styles.lessonDesc}>{lesson.description}</Text>}
                <Spacer h={10} />
                <AppButton
                  title="Open"
                  onPress={() => {
                    if ((lesson.title || '').toLowerCase().includes('boil')) {
                      // Route to the new bespoke boiling pasta experience (preserve progress)
                      nav.navigate('BoilingPasta');
                    } else if ((lesson.title || '').toLowerCase().includes('egg')) {
                      nav.navigate('ScrambledEggs');
                    } else {
                      nav.navigate('Lesson', { lesson });
                    }
                  }}
                  variant="secondary"
                />
              </Card>
            ))}
          </View>
        )} */}

        {/* <Spacer h={20} />
        <H1 style={{ fontSize: 18 }}>Basic Dishes</H1>
        <Spacer h={8} />
        <Row gap={16}>
          {['Garlic Butter Pasta', 'Simple Omelet', 'Roasted Veggies'].map((dish) => (
            <Card key={dish} style={{ width: wide ? 320 : '100%' }}>
              <Image
                source={{
                  uri:
                    dish === 'Garlic Butter Pasta'
                      ? 'https://images.unsplash.com/photo-1512058564366-18510be2db19?q=85&w=2000&auto=format&fit=crop&dpr=2'
                      : dish === 'Simple Omelet'
                      ? 'https://images.unsplash.com/photo-1506354666786-959d6d497f1a?q=85&w=2000&auto=format&fit=crop&dpr=2'
                      : 'https://images.unsplash.com/photo-1510627498534-cf7e9002facc?q=85&w=2000&auto=format&fit=crop&dpr=2',
                }}
                style={{
                  height: 120,
                  borderRadius: 10,
                  marginBottom: 10,
                  width: '100%',
                  backgroundColor: '#eee',
                  ...(Platform.OS === 'web' ? ({ objectFit: 'cover' } as any) : {}),
                }}
              />
              <Text>{dish}</Text>
              <Spacer h={8} />
              <AppButton
                title="Open"
                onPress={() => {
                  if (dish === 'Garlic Butter Pasta') nav.navigate('BoilingPasta');
                  else if (dish === 'Simple Omelet') nav.navigate('ScrambledEggs');
                }}
              />
            </Card>
          ))}
        </Row> */}

        {/* <Spacer h={20} />
        <H1 style={{ fontSize: 18 }}>Starters</H1>
        <Spacer h={8} />
        <Row gap={16}>
          {[{ title: '🍚 Cooking Rice', route: 'CookingRice' }, { title: '🍞 Toasting Bread', route: 'ToastingBread' }].map((item) => (
            <Card key={item.route} style={{ width: wide ? 320 : '100%' }}>
              <Text style={styles.lessonTitle}>{item.title}</Text>
              <Spacer h={10} />
              <AppButton title="Start" onPress={() => nav.navigate(item.route as any)} />
            </Card>
          ))}
        </Row> */}
      </ScrollView>
    </AppContainer>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  featureTitle: { fontSize: 16, fontWeight: '800' },
  featureDesc: { color: '#444', marginTop: 4 },
  lessonTitle: { fontSize: 16, fontWeight: '800' },
  lessonDesc: { fontSize: 14, color: '#555', marginTop: 4 },
});









