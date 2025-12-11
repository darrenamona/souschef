import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  Linking,
  Alert,
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { isElevatedOrAdmin } from '../utils/auth';
import VideoList from './VideoList';

interface SousChefChatbotProps {
  visible: boolean;
  onClose: () => void;
  currentStep: {
    title: string;
    description: string;
    ingredients?: string[];
    action?: string;
  };
  recipeContext?: {
    name: string;
    steps: Array<{ title: string; description: string }>;
  };
}

interface Message {
  id: string;
  type: 'user' | 'assistant';
  content: string;
}

export default function SousChefChatbot({ visible, onClose, currentStep, recipeContext }: SousChefChatbotProps) {
  const { user, session } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [questionType, setQuestionType] = useState<'substitute' | 'video' | null>(null);
  const [ingredientInput, setIngredientInput] = useState('');
  const [hasElevatedAccess, setHasElevatedAccess] = useState<boolean | null>(null);
  const [videoResults, setVideoResults] = useState<Array<{ title: string; videoId: string }>>([]);

  // Check elevated access when component mounts, user changes, or modal becomes visible
  useEffect(() => {
    const checkAccess = async () => {
      if (user && session) {
        const access = await isElevatedOrAdmin(user);
        setHasElevatedAccess(access);
      } else {
        setHasElevatedAccess(false);
      }
    };
    checkAccess();
  }, [user, session]);

  // Refresh access check when modal becomes visible (in case status changed)
  useEffect(() => {
    if (visible) {
      const checkAccess = async () => {
        if (user && session) {
          const access = await isElevatedOrAdmin(user);
          setHasElevatedAccess(access);
        } else {
          setHasElevatedAccess(false);
        }
      };
      checkAccess();
    }
  }, [visible, user, session]);

  const addMessage = (content: string, type: 'user' | 'assistant') => {
    setMessages(prev => [...prev, { id: Date.now().toString(), type, content }]);
  };

  const handleSubstituteQuery = async () => {
    if (!ingredientInput.trim()) return;

    // Check authentication first
    if (!session?.access_token) {
      Alert.alert(
        'Authentication Required',
        'Please sign in to use this feature.',
        [{ text: 'OK' }]
      );
      return;
    }

    // Check if user has elevated access before making any API calls
    const hasAccess = await isElevatedOrAdmin(user);
    if (!hasAccess) {
      Alert.alert(
        'Access Restricted',
        'This AI feature requires elevated user access to protect API credits.\n\nPlease contact an administrator to request access.',
        [{ text: 'OK' }]
      );
      return;
    }

    // User has access, proceed with the request
    addMessage(ingredientInput, 'user');
    setLoading(true);
    const ingredient = ingredientInput.trim();
    setIngredientInput(''); // Clear input immediately

    try {
      console.log('🤖 Calling ChatGPT API...');
      const response = await fetch(`${API_BASE}/api/chatgpt/substitute`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          ingredient: ingredient,
          currentStep: {
            title: currentStep.title,
            description: currentStep.description,
            ingredients: currentStep.ingredients,
          },
          recipeContext: recipeContext,
        }),
      });

      console.log('Response status:', response.status);
      const data = await response.json();
      console.log('Response data:', data);
      
      if (response.status === 403) {
        // Access denied - handle gracefully
        addMessage(
          '⚠️ Access Denied: This feature requires elevated user privileges. Please contact an administrator to request access.',
          'assistant'
        );
      } else if (response.ok && data.success) {
        addMessage(data.substitute, 'assistant');
      } else {
        // Handle other errors gracefully
        const errorMsg = data.error || 'Could not find a substitute at this time. Please try again later.';
        addMessage(`Sorry, ${errorMsg.toLowerCase()}`, 'assistant');
      }
    } catch (error: any) {
      console.error('ChatGPT error:', error);
      // Network or connection errors
      if (error.message?.includes('fetch') || error.message?.includes('network')) {
        addMessage(
          '⚠️ Connection Error: Could not connect to the AI service. Please check your internet connection and try again.',
          'assistant'
        );
      } else {
        addMessage(
          '⚠️ Error: Unable to process your request at this time. Please try again later.',
          'assistant'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVideoRequest = async () => {
    // Check authentication first
    if (!session?.access_token) {
      Alert.alert(
        'Authentication Required',
        'Please sign in to use this feature.',
        [{ text: 'OK' }]
      );
      return;
    }

    // Check if user has elevated access before making any API calls
    const hasAccess = await isElevatedOrAdmin(user);
    if (!hasAccess) {
      Alert.alert(
        'Access Restricted',
        'This YouTube search feature requires elevated user access to protect API credits.\n\nPlease contact an administrator to request access.',
        [{ text: 'OK' }]
      );
      return;
    }

    // User has access, proceed with the request
    addMessage('Find videos', 'user');
    setLoading(true);

    try {
      const parts = [recipeContext?.name, currentStep.action || currentStep.title]
        .filter(Boolean)
        .map((s) => String(s));
      const base = parts.join(' ');
      const searchQuery = `${base} cooking tutorial`;
      console.log('🔍 Searching YouTube for:', searchQuery);
      
      const response = await fetch(`${API_BASE}/api/youtube/search`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ query: searchQuery, maxResults: 3 }),
      });

      console.log('YouTube response status:', response.status);
      const data = await response.json();
      console.log('YouTube response data:', data);
      
      if (response.status === 403) {
      // Access denied - handle gracefully
      addMessage(
        '⚠️ Access Denied: This feature requires elevated user privileges. Please contact an administrator to request access.',
        'assistant'
      );
    } else if (response.ok && data.success && data.videos?.length > 0) {
      // Map and extract video IDs if available
      const mapped = (data.videos as any[])
        .map((v) => {
          const directId = (v.videoId || v.id || v.videoID) as string | undefined;
          if (directId) return { title: v.title, videoId: String(directId) };
          const url: string | undefined = v.url;
          if (url) {
            const m = url.match(/[?&]v=([^&#]+)/);
            if (m && m[1]) return { title: v.title, videoId: m[1] };
          }
          return null;
        })
        .filter(Boolean) as Array<{ title: string; videoId: string }>;

      setVideoResults(mapped);

      // Send a nicely formatted message for clarity
      let responseText = 'Here are some helpful videos:\n\n';
      data.videos.forEach((video: any, i: number) => {
        responseText += `${i + 1}. ${video.title}\n   ${video.url}\n\n`;
      });

      addMessage(responseText, 'assistant');
    } else {
      // Handle other errors gracefully
      const errorMsg = data.error || 'No videos found for this search. Please try a different query.';
      addMessage(`⚠️ ${errorMsg}`, 'assistant');
    }

    } catch (error: any) {
      console.error('YouTube error:', error);
      // Network or connection errors
      if (error.message?.includes('fetch') || error.message?.includes('network')) {
        addMessage(
          '⚠️ Connection Error: Could not connect to the YouTube service. Please check your internet connection and try again.',
          'assistant'
        );
      } else {
        addMessage(
          '⚠️ Error: Unable to search for videos at this time. Please try again later.',
          'assistant'
        );
      }
    } finally {
      setLoading(false);
    }
  };


  const reset = () => {
    setMessages([]);
    setQuestionType(null);
    setIngredientInput('');
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>🍳 Talk to SousChef</Text>
          <TouchableOpacity onPress={() => { reset(); onClose(); }}>
            <Text style={styles.closeBtn}>✕</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content}>
          {messages.length === 0 && !questionType && (
            <View style={styles.welcome}>
              <Text style={styles.welcomeText}>How can I help with "{currentStep.title}"?</Text>
              
              {hasElevatedAccess === false && (
                <View style={styles.accessNotice}>
                  <Text style={styles.accessNoticeText}>
                    ⚠️ Some features require elevated access to protect API credits.
                  </Text>
                </View>
              )}
              
              <TouchableOpacity 
                style={[
                  styles.button, 
                  hasElevatedAccess === false && styles.buttonRestricted
                ]} 
                onPress={() => {
                  if (hasElevatedAccess === false) {
                    Alert.alert(
                      'Access Restricted',
                      'This feature requires elevated user access to protect API credits.\n\nPlease contact an administrator to request access.',
                      [{ text: 'OK' }]
                    );
                    return;
                  }
                  setQuestionType('substitute');
                }}
                disabled={hasElevatedAccess === false}
              >
                <Text style={[
                  styles.buttonText,
                  hasElevatedAccess === false && styles.buttonTextDisabled
                ]}>
                  🥄 Ingredient substitute?
                  {hasElevatedAccess === false && ' (Elevated access required)'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[
                  styles.button, 
                  hasElevatedAccess === false && styles.buttonRestricted
                ]} 
                onPress={() => {
                  if (hasElevatedAccess === false) {
                    Alert.alert(
                      'Access Restricted',
                      'This feature requires elevated user access to protect API credits.\n\nPlease contact an administrator to request access.',
                      [{ text: 'OK' }]
                    );
                    return;
                  }
                  setQuestionType('video');
                }}
                disabled={hasElevatedAccess === false}
              >
                <Text style={[
                  styles.buttonText,
                  hasElevatedAccess === false && styles.buttonTextDisabled
                ]}>
                  🎥 Find a video
                  {hasElevatedAccess === false && ' (Elevated access required)'}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {questionType === 'substitute' && (
            <View style={styles.inputSection}>
              <Text style={styles.sectionTitle}>What ingredient?</Text>
              {hasElevatedAccess === false && (
                <View style={styles.accessNotice}>
                  <Text style={styles.accessNoticeText}>
                    ⚠️ This feature requires elevated access. Please contact an administrator.
                  </Text>
                </View>
              )}
              <TextInput
                style={[
                  styles.input,
                  hasElevatedAccess === false && styles.inputDisabled
                ]}
                placeholder="e.g., ground beef, eggs..."
                value={ingredientInput}
                onChangeText={setIngredientInput}
                onSubmitEditing={handleSubstituteQuery}
                editable={hasElevatedAccess !== false}
              />
              <View style={styles.buttonRow}>
                <TouchableOpacity 
                  style={[
                    styles.actionButton, 
                    styles.primary,
                    (loading || hasElevatedAccess === false) && styles.buttonDisabled
                  ]} 
                  onPress={handleSubstituteQuery} 
                  disabled={loading || hasElevatedAccess === false}
                >
                  <Text style={styles.actionButtonText}>
                    {loading ? 'Searching...' : hasElevatedAccess === false ? 'Access Required' : 'Find'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.actionButton, styles.secondary]} onPress={() => setQuestionType(null)}>
                  <Text style={styles.actionButtonText}>Back</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {questionType === 'video' && (
            <View style={styles.inputSection}>
              <Text style={styles.sectionTitle}>Find videos for: {currentStep.action || currentStep.title}</Text>
              {hasElevatedAccess === false && (
                <View style={styles.accessNotice}>
                  <Text style={styles.accessNoticeText}>
                    ⚠️ This feature requires elevated access. Please contact an administrator.
                  </Text>
                </View>
              )}
              <View style={styles.buttonRow}>
                <TouchableOpacity 
                  style={[
                    styles.actionButton, 
                    styles.primary,
                    (loading || hasElevatedAccess === false) && styles.buttonDisabled
                  ]} 
                  onPress={handleVideoRequest} 
                  disabled={loading || hasElevatedAccess === false}
                >
                  <Text style={styles.actionButtonText}>
                    {loading ? 'Searching...' : hasElevatedAccess === false ? 'Access Required' : 'Find Videos'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.actionButton, styles.secondary]} onPress={() => setQuestionType(null)}>
                  <Text style={styles.actionButtonText}>Back</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {messages.map((msg) => (
            <View 
              key={msg.id} 
              style={[
                styles.message, 
                msg.type === 'user' ? styles.userMsg : styles.assistantMsg
              ]}
            >
              <Text style={styles.messageText}>{msg.content}</Text>
            </View>
          ))}

          {videoResults.length > 0 && (
            <VideoList videos={videoResults} />
          )}

          {loading && (
            <View style={styles.loading}>
              <ActivityIndicator size="small" color="#ef4444" />
              <Text style={styles.loadingText}>Thinking...</Text>
            </View>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fafafa' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#eee' },
  title: { fontSize: 20, fontWeight: 'bold', color: '#ef4444' },
  closeBtn: { fontSize: 24, color: '#666' },
  content: { flex: 1, padding: 20 },
  welcome: { alignItems: 'center', paddingTop: 40 },
  welcomeText: { fontSize: 18, marginBottom: 30, textAlign: 'center', color: '#333' },
  button: { backgroundColor: '#fff', padding: 20, borderRadius: 12, marginBottom: 15, width: '100%', borderWidth: 1, borderColor: '#eee' },
  buttonText: { fontSize: 16, fontWeight: '600', textAlign: 'center', color: '#333' },
  inputSection: { backgroundColor: '#fff', padding: 20, borderRadius: 12, marginBottom: 20 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 10, color: '#333' },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 12, marginBottom: 15, backgroundColor: '#fafafa' },
  buttonRow: { flexDirection: 'row', gap: 12 },
  actionButton: { flex: 1, paddingVertical: 12, borderRadius: 8, alignItems: 'center' },
  primary: { backgroundColor: '#ef4444' },
  secondary: { backgroundColor: '#f0f0f0' },
  actionButtonText: { fontWeight: '600', fontSize: 16, color: '#333' },
  message: { marginBottom: 15, padding: 15, borderRadius: 12, maxWidth: '80%' },
  userMsg: { backgroundColor: '#ef4444', alignSelf: 'flex-end' },
  assistantMsg: { backgroundColor: '#fff', alignSelf: 'flex-start', borderWidth: 1, borderColor: '#eee' },
  messageText: { color: '#333' },
  loading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 20 },
  loadingText: { marginLeft: 10, color: '#666' },
  accessNotice: {
    backgroundColor: '#fff3cd',
    borderColor: '#ffc107',
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
    marginTop: 10,
  },
  accessNoticeText: {
    fontSize: 13,
    color: '#856404',
    textAlign: 'center',
    lineHeight: 18,
  },
  buttonRestricted: {
    opacity: 0.7,
    borderColor: '#ffc107',
    borderWidth: 1,
  },
  buttonTextDisabled: {
    color: '#999',
  },
  inputDisabled: {
    backgroundColor: '#f0f0f0',
    borderColor: '#ddd',
    opacity: 0.6,
  },
  buttonDisabled: {
    opacity: 0.5,
    backgroundColor: '#ccc',
  },
});
import { API_BASE } from '../utils/api';
