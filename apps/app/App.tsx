import { StatusBar } from "expo-status-bar";
import { StyleSheet, Button, View, Text, ActivityIndicator, Pressable, Platform } from "react-native";
import { SafeAreaView } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import React from 'react';
import * as ExpoLinking from 'expo-linking';
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import DashboardScreen from "./src/screens/DashboardScreen";
import LoginScreen from "./src/screens/LoginScreen";
import SignUpScreen from "./src/screens/SignUpScreen";
import LessonScreen from "./src/screens/LessonScreen";
import BoilingPastaLessonScreen from "./src/screens/BoilingPastaLessonScreen";
import ScrambledEggsLessonScreen from "./src/screens/ScrambledEggsLessonScreen";
import CookingRiceLessonScreen from "./src/screens/CookingRiceLessonScreen";
import ToastingBreadLessonScreen from "./src/screens/ToastingBreadLessonScreen";
import BolognesePastaLessonScreen from "./src/screens/BolognesePastaLessonScreen";
import AIRandomRecipeScreen from "./src/screens/AIRandomRecipeScreen";
import ProfileScreen from "./src/screens/ProfileScreen";
import GalleryScreen from "./src/screens/GalleryScreen";
import UploadPhotoScreen from "./src/screens/UploadPhotoScreen";
import MarketingScreen from "./src/screens/MarketingScreen";
import { AuthProvider, useAuth } from "./src/contexts/AuthContext";
import RecaptchaProvider from "./src/providers/RecaptchaProvider";
import { BRAND } from "./src/lib/layout";
import PillBar from "./src/components/PillBar";
import FriendsScreen from "./src/screens/FriendsScreen";
import SearchUsersScreen from "./src/screens/SearchUsersScreen";
import UserProfileScreen from "./src/screens/UserProfileScreen";
import MessagesScreen from "./src/screens/MessagesScreen";
import AdminComponentsScreen from "./src/screens/AdminComponentsScreen";
import UserProfilePublic from "./src/screens/UserProfilePublic";
import FeedbackScreen from "./src/screens/FeedbackScreen";
import "../app/src/web/morph.css"

const Stack = createNativeStackNavigator();

function AppStacks() {
  const { session, signOut, user } = useAuth();
  const isAdmin = !!user?.email && [
    'rylorx4@gmail.com',
    'amonadarren@gmail.com',
    'saaskum12@gmail.com',
    'ahaas2026@gmail.com',
  ].includes(user.email.toLowerCase());
  if (!session) {
    return (
      <Stack.Navigator>
        <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
        <Stack.Screen name="SignUp" component={SignUpScreen} options={{ title: 'Create Account' }} />
        <Stack.Screen name="Marketing" component={MarketingScreen} options={{ title: 'SousChef' }} />
      </Stack.Navigator>
    );
  }

  const DashboardWithBar = () => (<>
    <DashboardScreen />
    <PillBar />
  </>);
  const LessonWithBar = () => (<>
    <LessonScreen />
    <PillBar />
  </>);
  const BoilingWithBar = () => (<>
    <BoilingPastaLessonScreen />
    <PillBar />
  </>);
  const EggsWithBar = () => (<>
    <ScrambledEggsLessonScreen />
    <PillBar />
  </>);
  const RiceWithBar = () => (<>
    <CookingRiceLessonScreen />
    <PillBar />
  </>);
  const BreadWithBar = () => (<>
    <ToastingBreadLessonScreen />
    <PillBar />
  </>);
  const BologneseWithBar = () => (<>
    <BolognesePastaLessonScreen />
    <PillBar />
  </>);
  const ProfileWithBar = () => (<>
    <ProfileScreen />
    <PillBar />
  </>);
  const GalleryWithBar = () => (<>
    <GalleryScreen />
    <PillBar />
  </>);
  const UploadPhotoWithBar = () => (<>
    <UploadPhotoScreen />
    <PillBar />
  </>);
  const FriendsWithBar = () => (<>
    <FriendsScreen />
    <PillBar />
  </>);
  const MessagesWithBar = () => (<>
    <MessagesScreen />
    <PillBar />
  </>);
  const AIRandomRecipeWithBar = () => (<>
    <AIRandomRecipeScreen />
    <PillBar />
  </>);
  const UserProfilePublicWithBar = () => (<>
    <UserProfilePublic />
    <PillBar />
  </>);


  return (
    <Stack.Navigator
      screenOptions={({ navigation, route }) => ({
        // Ensure back arrow is visible across platforms (esp. web hosting)
        headerTintColor: '#111',
        headerTitleStyle: { color: '#111' },
        headerStyle: { backgroundColor: '#fff' },
        headerBackTitleVisible: false,
        // Render our own visible back control to avoid platform-specific tint filters
        headerLeft: () => {
          // If there is history, render a visible back chevron and goBack
          if (navigation.canGoBack()) {
            return (
              <Pressable
                onPress={() => navigation.goBack()}
                style={({ pressed }) => ([{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 }, pressed && { opacity: 0.7 }])}
              >
                <Text style={{ fontSize: 18, color: '#111' }}>←</Text>
              </Pressable>
            );
          }
          // For deep links with no history, optionally show a fallback except on root
          const noFallback = new Set(['Dashboard', 'Login', 'SignUp', 'Marketing']);
          if (noFallback.has(route.name)) return undefined as any;
          return (
            <Pressable
              onPress={() => navigation.navigate('Dashboard')}
              style={({ pressed }) => ([{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 }, pressed && { opacity: 0.7 }])}
            >
              <Text style={{ fontSize: 16, color: '#111' }}>← Back</Text>
            </Pressable>
          );
        },
      })}
    >
      <Stack.Screen
        name="Dashboard"
        component={DashboardWithBar}
        options={({ navigation }) => ({
          title: 'Dashboard',
          headerRight: () => (
            <View style={{ marginRight: 8 }}>
              <View style={{ flexDirection: 'row', columnGap: 8 }}>
                {isAdmin && (
                  <Pressable onPress={() => navigation.navigate('Admin')} style={({ pressed, hovered }) => ([
                    { backgroundColor: '#111', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999 },
                    hovered && { opacity: 0.95 },
                    pressed && { opacity: 0.9 },
                  ])}>
                    <Text style={{ color: '#fff', fontWeight: '800' }}>Admin</Text>
                  </Pressable>
                )}
                <Pressable onPress={() => navigation.navigate('Profile')} style={({ pressed, hovered }) => ([
                  { backgroundColor: BRAND, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999 },
                  hovered && { opacity: 0.95 },
                  pressed && { opacity: 0.9 },
                ])}>
                  <Text style={{ color: '#fff', fontWeight: '800' }}>Profile</Text>
                </Pressable>
              </View>
            </View>
          ),
        })}
      />
      <Stack.Screen name="Lesson" component={LessonWithBar} />
      <Stack.Screen name="BoilingPasta" component={BoilingWithBar} options={{ title: 'Boiling Pasta' }} />
      <Stack.Screen name="ScrambledEggs" component={EggsWithBar} options={{ title: 'Scrambled Eggs' }} />
      <Stack.Screen name="BolognesePasta" component={BologneseWithBar} options={{ title: 'Bolognese Pasta' }} />
      <Stack.Screen name="AIRandomRecipe" component={AIRandomRecipeWithBar} options={{ title: 'AI Recipe' }} />
      <Stack.Screen name="CookingRice" component={RiceWithBar} options={{ title: 'Cooking Rice' }} />
      <Stack.Screen name="ToastingBread" component={BreadWithBar} options={{ title: 'Toasting Bread' }} />
      <Stack.Screen name="Messages" component={MessagesWithBar} options={{ title: 'Messages' }} />
      <Stack.Screen name="Search" component={SearchUsersScreen} options={{ title: 'Search' }} />
      <Stack.Screen name="UserProfile" component={UserProfileScreen} options={{ title: 'Profile' }} />
      <Stack.Screen name="Gallery" component={GalleryWithBar} options={{ title: 'Gallery' }} />
      <Stack.Screen name="UploadPhoto" component={UploadPhotoWithBar} options={{ title: 'Upload Photo' }} />
      <Stack.Screen name="Friends" component={FriendsWithBar} options={{ title: 'Friends' }} />
      <Stack.Screen name="UserProfilePublic" component={UserProfilePublicWithBar} options={{ title: 'Public Profile' }}/>
      <Stack.Screen name="Feedback" component={FeedbackScreen} options={{ title: 'Leave Feedback' }} />
      <Stack.Screen name="Admin" component={AdminComponentsScreen} options={{ title: 'Components (Admin)' }} />
      <Stack.Screen
        name="Profile"
        component={ProfileWithBar}
        options={{
          headerRight: () => (
            <View style={{ marginRight: 8 }}>
              <Pressable onPress={signOut} style={({ pressed, hovered }) => ([
                { backgroundColor: BRAND, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999 },
                hovered && { opacity: 0.95 },
                pressed && { opacity: 0.9 },
              ])}>
                <Text style={{ color: '#fff', fontWeight: '800' }}>Sign Out</Text>
              </Pressable>
            </View>
          ),
        }}
      />
    </Stack.Navigator>
  );
}

export default function App() {
  const navRef = React.useRef<any>(null);
  const linking = {
    prefixes: [ExpoLinking.createURL('/')],
    config: {
      screens: {
        Login: 'login',
        SignUp: 'signup',
        Marketing: '',
        Dashboard: 'dashboard',
        Lesson: 'lesson',
        BoilingPasta: 'boiling-pasta',
        ScrambledEggs: 'scrambled-eggs',
        BolognesePasta: 'bolognese-pasta',
        AIRandomRecipe: 'ai-recipe',
        CookingRice: 'cooking-rice',
        ToastingBread: 'toasting-bread',
        Messages: 'messages',
        Search: 'search',
        UserProfile: 'user',
        Gallery: 'gallery',
        UserProfilePublic: 'u/:username',
        Feedback: 'feedback',
        Friends: 'friends',
        Profile: 'profile',
        Admin: 'admin',
      },
    },
  };
  return (
    <RecaptchaProvider>
      <AuthProvider>
        <NavigationContainer
        ref={navRef}
        linking={linking}
        onStateChange={() => {
          try {
            const routeName = navRef.current?.getCurrentRoute?.()?.name;
            if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
              // Reset BoilingPasta lesson when navigating to any route other than BoilingPasta
              if (routeName && routeName !== 'BoilingPasta') {
                window.localStorage.setItem('lessonProgress:boiling-pasta', '0');
              }
            }
          } catch {}
        }}
      >
          <SafeAreaView style={styles.container}>
            <AppStacks />
            <StatusBar style="auto" />
          </SafeAreaView>
        </NavigationContainer>
      </AuthProvider>
    </RecaptchaProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
});
