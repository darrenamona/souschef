import React, { useState, useEffect } from 'react';
import { useRoute, useNavigation } from '@react-navigation/native';
import { View, Text, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import LessonPlayer from '../components/LessonPlayer';
import { useAuth } from '../contexts/AuthContext';
import { isElevatedOrAdmin } from '../utils/auth';
import { AppContainer, H1, P, AppButton, Spacer } from '../components/ui';
import { API_BASE } from '../utils/api';
import SpinningObj from '../components/SpinningObj'; // Default component for AI recipe tools

export default function AIRandomRecipeScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const reset = !!route.params?.reset;
  const { user, session } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [recipe, setRecipe] = useState<any>(null);
  const [hasAccess, setHasAccess] = useState<boolean | null>(null);

  // Check elevated access
  useEffect(() => {
    const checkAccess = async () => {
      if (user && session) {
        const access = await isElevatedOrAdmin(user);
        setHasAccess(access);
        if (!access) {
          setLoading(false);
          setError('Elevated user access required. This feature is restricted to protect API credits.');
        } else {
          // Generate recipe if user has access
          generateRecipe();
        }
      } else {
        setHasAccess(false);
        setLoading(false);
        setError('Please sign in to use this feature.');
      }
    };
    checkAccess();
  }, [user, session]);

  const generateRecipe = async () => {
    if (!session?.access_token) {
      setError('Authentication required. Please sign in.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      console.log('🤖 Requesting AI-generated recipe...');
      const response = await fetch(`${API_BASE}/api/chatgpt/generate-recipe`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
      });

      const data = await response.json();
      console.log('Recipe generation response:', data);

      if (response.status === 403) {
        setError('Elevated user access required. Please contact an administrator to request access.');
      } else if (response.ok && data.success && data.recipe) {
        setRecipe(data.recipe);
      } else {
        setError(data.error || 'Unable to generate recipe at this time. Please try again later.');
      }
    } catch (error: any) {
      console.error('Recipe generation error:', error);
      if (error.message?.includes('fetch') || error.message?.includes('network')) {
        setError('Connection error. Please check your internet connection and try again.');
      } else {
        setError('Unable to generate recipe at this time. Please try again later.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <AppContainer>
        <View style={styles.centered}>
          <ActivityIndicator size="large" />
          <Spacer h={16} />
          <P>Generating your random recipe...</P>
          <P style={{ fontSize: 12, color: '#666' }}>This may take a few seconds</P>
        </View>
      </AppContainer>
    );
  }

  if (error) {
    return (
      <AppContainer>
        <View style={styles.centered}>
          <Text style={styles.errorText}>⚠️ {error}</Text>
          <Spacer h={16} />
          {hasAccess && (
            <AppButton
              title="Try Again"
              onPress={generateRecipe}
            />
          )}
          <Spacer h={8} />
          <AppButton
            title="Go Back"
            onPress={() => navigation.goBack()}
            variant="secondary"
          />
        </View>
      </AppContainer>
    );
  }

  if (!recipe) {
    return (
      <AppContainer>
        <View style={styles.centered}>
          <Text style={styles.errorText}>No recipe generated</Text>
          <Spacer h={16} />
          <AppButton
            title="Generate Recipe"
            onPress={generateRecipe}
          />
        </View>
      </AppContainer>
    );
  }

  // Format recipe for LessonPlayer
  // Add default components to tools that don't have them
  const formattedRecipe = {
    ...recipe,
    steps: recipe.steps?.map((step: any) => {
      if (step.tools && Array.isArray(step.tools)) {
        return {
          ...step,
          tools: step.tools.map((tool: any) => ({
            ...tool,
            component: tool.component || <SpinningObj />, // Default to SpinningObj for AI recipes
          })),
        };
      }
      return step;
    }) || [],
  };

  const lessonPlan = {
    ...formattedRecipe,
    onComplete: () => {
      Alert.alert(
        'Recipe Complete!',
        'Great job! You\'ve completed your AI-generated recipe. +20 XP',
        [
          {
            text: 'Generate Another',
            onPress: () => {
              setRecipe(null);
              generateRecipe();
            },
          },
          {
            text: 'Go to Dashboard',
            onPress: () => navigation.navigate('Dashboard'),
            style: 'default',
          },
        ]
      );
    },
    badgeImage: require('../../assets/BoilingPastaLessonBadge.png'), // Default badge
  };

  return <LessonPlayer lesson={lessonPlan} resetOnMount={reset} />;
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    color: '#d32f2f',
    textAlign: 'center',
    marginBottom: 8,
  },
});

