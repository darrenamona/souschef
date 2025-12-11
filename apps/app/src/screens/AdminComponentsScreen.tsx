import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, View, Text, StyleSheet, Platform, TextInput, Alert } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { AppContainer, H1, H2, P, Card, AppButton, Avatar, Row, Spacer } from '../components/ui';
import MakeItRain from '../components/MakeItRain';

type PropDef = { name: string; type: string; required?: boolean; description?: string };
type ComponentDoc = {
  name: string;
  description: string;
  usage: string;
  props?: PropDef[];
  example?: React.ReactNode;
};

const ADMIN_EMAILS = new Set([
  'rylorx4@gmail.com',
  'darrenamona610@gmail.com',
  'amonadarren@gmail.com',
  'saaskum12@gmail.com',
  'ahaas2026@gmail.com'
]);

import { API_BASE } from '../utils/api';

export default function AdminComponentsScreen() {
  const { user, session } = useAuth();
  const isAdmin = !!user?.email && ADMIN_EMAILS.has(user.email.toLowerCase());
  
  // Elevated user management state
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const [updating, setUpdating] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0); // Force re-render key

  const BubblyButtonWeb: React.FC<{ label?: string }> = ({ label = 'Click me!' }) => {
    if (Platform.OS !== 'web') {
      return <Text>Web-only component</Text>;
    }
    useEffect(() => {
      const id = 'bubbly-button-styles';
      if (!document.getElementById(id)) {
        const style = document.createElement('style');
        style.id = id;
        const C = '#e74c49';
        style.innerHTML = `
        .bubbly-button{font-family:Helvetica,Arial,sans-serif;display:inline-block;font-size:16px;padding:10px 16px;margin:8px 0;appearance:none;background-color:${C};color:#fff;border-radius:10px;border:none;cursor:pointer;position:relative;transition:transform .1s ease-in, box-shadow .25s ease-in;box-shadow:0 2px 18px ${C}80;width:auto;max-width:max-content;z-index:1}
        .bubbly-button:focus{outline:0}
        .bubbly-button::before,.bubbly-button::after{position:absolute;content:'';display:none;width:140%;height:100%;left:-20%;z-index:0;transition:all .5s ease-in-out;background-repeat:no-repeat;pointer-events:none}
        .bubbly-button::before{top:-75%;background-image:
          radial-gradient(circle, ${C} 20%, transparent 20%),
          radial-gradient(circle, transparent 20%, ${C} 20%, transparent 30%),
          radial-gradient(circle, ${C} 20%, transparent 20%),
          radial-gradient(circle, ${C} 20%, transparent 20%),
          radial-gradient(circle, transparent 10%, ${C} 15%, transparent 20%),
          radial-gradient(circle, ${C} 20%, transparent 20%),
          radial-gradient(circle, ${C} 20%, transparent 20%),
          radial-gradient(circle, ${C} 20%, transparent 20%),
          radial-gradient(circle, ${C} 20%, transparent 20%);
          background-size:10% 10%,20% 20%,15% 15%,20% 20%,18% 18%,10% 10%,15% 15%,10% 10%,18% 18%;
          background-position:5% 90%,10% 90%,10% 90%,15% 90%,25% 90%,25% 90%,40% 90%,55% 90%,70% 90%;
        }
        .bubbly-button::after{bottom:-75%;background-image:
          radial-gradient(circle, ${C} 20%, transparent 20%),
          radial-gradient(circle, ${C} 20%, transparent 20%),
          radial-gradient(circle, transparent 10%, ${C} 15%, transparent 20%),
          radial-gradient(circle, ${C} 20%, transparent 20%),
          radial-gradient(circle, ${C} 20%, transparent 20%),
          radial-gradient(circle, ${C} 20%, transparent 20%),
          radial-gradient(circle, ${C} 20%, transparent 20%);
          background-size:15% 15%,20% 20%,18% 18%,20% 20%,15% 15%,10% 10%,20% 20%;
          background-position:10% -10%,30% 10%,55% -10%,70% -10%,85% -10%,70% -10%,70% 0%;
        }
        .bubbly-button:active{transform:scale(.96);box-shadow:0 2px 18px ${C}55}
        .bubbly-button.animate::before{animation:topBubbles .75s ease-in-out forwards;display:block}
        .bubbly-button.animate::after{animation:bottomBubbles .75s ease-in-out forwards;display:block}
        @keyframes topBubbles{0%{background-position:5% 90%,10% 90%,10% 90%,15% 90%,25% 90%,25% 90%,40% 90%,55% 90%,70% 90%}
          50%{background-position:0% 80%,0% 20%,10% 40%,20% 0%,30% 30%,22% 50%,50% 50%,65% 20%,90% 30%}
          100%{background-position:0% 70%,0% 10%,10% 30%,20% -10%,30% 20%,22% 40%,50% 40%,65% 10%,90% 20%;background-size:0% 0%,0% 0%,0% 0%,0% 0%,0% 0%,0% 0%}}
        @keyframes bottomBubbles{0%{background-position:10% -10%,30% 10%,55% -10%,70% -10%,85% -10%,70% -10%,70% 0%}
          50%{background-position:0% 80%,20% 80%,45% 60%,60% 100%,75% 70%,95% 60%,105% 0%}
          100%{background-position:0% 90%,20% 90%,45% 70%,60% 110%,75% 80%,95% 70%,110% 10%;background-size:0% 0%,0% 0%,0% 0%,0% 0%,0% 0%,0% 0%}}
        `;
        document.head.appendChild(style);
      }
    }, []);

    const onClick = (e: any) => {
      const el = e.currentTarget as HTMLButtonElement;
      el.classList.remove('animate');
      // force reflow
      void el.offsetWidth;
      el.classList.add('animate');
      setTimeout(() => el.classList.remove('animate'), 700);
    };
    return (
      <button className="bubbly-button" onClick={onClick} type="button">{label}</button>
    );
  };

  const searchUsers = async () => {
    if (!searchTerm.trim()) {
      Alert.alert('Search Required', 'Please enter a username or email to search.');
      return;
    }

    if (!session?.access_token) {
      Alert.alert('Authentication Required', 'Please sign in to search for users.');
      return;
    }
    
    setSearching(true);
    setHasSearched(true); // Mark that a search has been performed
    try {
      console.log('Searching for users with term:', searchTerm.trim(), 'via', API_BASE);
      const response = await fetch(`${API_BASE}/api/admin/search-user`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ searchTerm: searchTerm.trim() }),
      });
      
      console.log('Search response status:', response.status);
      const data = await response.json();
      console.log('Search response data:', data);
      
      if (response.ok && data.success) {
        const users = data.users || [];
        console.log(`Found ${users.length} users`);
        setSearchResults(users);
      } else {
        const errorMsg = data.error || data.details || 'Failed to search users';
        console.error('Search error:', errorMsg);
        Alert.alert('Search Error', errorMsg);
        setSearchResults([]);
      }
    } catch (error: any) {
      console.error('Search error:', error);
      Alert.alert(
        'Connection Error', 
        `Failed to connect to the API server. Make sure it's running on ${API_BASE}.\n\nError: ${error.message || 'Unknown error'}`
      );
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const toggleElevatedStatus = async (userId: string, currentStatus: boolean) => {
    if (!session?.access_token) return;
    
    const newStatus = !currentStatus;
    console.log('🔄 Toggling elevated status:', { userId, currentStatus, newStatus });
    
    setUpdating(userId);
    try {
      const response = await fetch(`${API_BASE}/api/admin/update-elevated`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ userId, isElevated: newStatus }),
      });
      
      const data = await response.json();
      console.log('📡 Backend response:', { status: response.status, data });
      
      if (response.ok && data.success) {
        // Use the value from the backend response to ensure accuracy, explicitly convert to boolean
        const updatedStatus = Boolean(data.is_elevated !== undefined ? data.is_elevated : newStatus);
        console.log('✅ Backend confirmed update:', updatedStatus, 'type:', typeof updatedStatus);
        
        // Update local state immediately with the new status
        setSearchResults(prev => {
          // Create a completely new array and new objects to force React re-render
          const updated = prev.map(u => {
            if (u.id === userId) {
              // Create a completely new object with all properties
              const newUser = {
                id: u.id,
                username: u.username,
                email: u.email,
                full_name: u.full_name,
                is_elevated: updatedStatus, // Use the confirmed value from backend
              };
              console.log('📝 Creating new user object:', newUser);
              console.log('📝 is_elevated value:', newUser.is_elevated, 'type:', typeof newUser.is_elevated, 'truthy?', !!newUser.is_elevated);
              return newUser;
            }
            // Return a new object for other users too to ensure reference changes
            return { ...u };
          });
          const updatedUser = updated.find(u => u.id === userId);
          console.log('📝 Updated search results array, found user:', updatedUser);
          console.log('📝 Full updated array:', updated);
          // Force a re-render by updating the refresh key
          setRefreshKey(prev => prev + 1);
          return updated;
        });
        
        // Re-run the search to get fresh data from database (if we have a search term)
        if (searchTerm.trim()) {
          console.log('🔄 Re-running search to get fresh data...');
          setTimeout(async () => {
            try {
              const refreshResponse = await fetch(`${API_BASE}/api/admin/search-user`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${session.access_token}`,
                },
                body: JSON.stringify({ searchTerm: searchTerm.trim() }),
              });
              
              const refreshData = await refreshResponse.json();
              if (refreshResponse.ok && refreshData.success && refreshData.users) {
                console.log('✅ Refreshed search results from database');
                setSearchResults(refreshData.users);
              }
            } catch (refreshError) {
              console.error('⚠️ Error refreshing search:', refreshError);
            }
          }, 500); // Small delay to ensure database update is committed
        }
        
        const action = updatedStatus ? 'promoted to elevated status' : 'demoted from elevated status';
        const accessChange = updatedStatus 
          ? 'They now have access to API features (YouTube, OpenAI).' 
          : 'They no longer have access to API features.';
        Alert.alert(
          '✅ Success', 
          `User has been ${action}.\n\n${accessChange}`
        );
      } else {
        console.error('❌ Backend error:', data);
        Alert.alert('❌ Error', data.error || 'Failed to update user status');
      }
    } catch (error: any) {
      console.error('❌ Update error:', error);
      Alert.alert('Error', 'Failed to update user status. Make sure the API server is running.');
    } finally {
      setUpdating(null);
    }
  };

  const components: ComponentDoc[] = useMemo(() => ([
    {
      name: 'BubblyButton (Web)',
      description: 'Playful bubbling CTA button rendered only on web.',
      usage: '<BubblyButtonWeb label="Click me!" />',
      props: [
        { name: 'label', type: 'string', description: 'Button text' },
      ],
      example: (
        <View>
          {Platform.OS === 'web' ? <BubblyButtonWeb label="Click me!" /> : <Text>Web only</Text>}
        </View>
      ),
    },
    {
      name: 'MakeItRain',
      description: 'Confetti trigger for web and native. Uses canvas-confetti on web and react-native-confetti-cannon on native.',
      usage: '<MakeItRain />',
      props: [],
      example: (
        <View>
          <P>Press the button to fire confetti.</P>
          <Spacer h={8} />
          <MakeItRain />
        </View>
      ),
    },
    {
      name: 'AppContainer',
      description: 'Layout wrapper that applies page padding and centers wide content.',
      usage: "<AppContainer padded>...children...</AppContainer>",
      props: [
        { name: 'children', type: 'ReactNode', required: true, description: 'Inner content.' },
        { name: 'padded', type: 'boolean', description: 'Adds default page padding (default: true).' },
      ],
      example: (
        <AppContainer>
          <Card><Text>Inside AppContainer</Text></Card>
        </AppContainer>
      ),
    },
    {
      name: 'H1 / H2 / P',
      description: 'Typography primitives for headings and paragraph text.',
      usage: '<H1>Title</H1>\n<H2>Subtitle</H2>\n<P>Body text</P>',
      props: [
        { name: 'children', type: 'ReactNode', required: true },
        { name: 'style', type: 'TextStyle', description: 'Optional style override.' },
      ],
      example: (
        <View>
          <H1>Heading One</H1>
          <H2>Heading Two</H2>
          <P>Paragraph text goes here.</P>
        </View>
      ),
    },
    {
      name: 'Card',
      description: 'Surface with border radius, elevation/shadow and padding.',
      usage: '<Card style={{ marginTop: 12 }}>...</Card>',
      props: [
        { name: 'children', type: 'ReactNode', required: true },
        { name: 'style', type: 'ViewStyle', description: 'Optional style override.' },
      ],
      example: (
        <Card>
          <Text>Card content</Text>
        </Card>
      ),
    },
    {
      name: 'AppButton',
      description: 'Button with primary/secondary variants and disabled state.',
      usage: '<AppButton title="Save" onPress={fn} variant="primary" />',
      props: [
        { name: 'title', type: 'string', required: true },
        { name: 'onPress', type: '() => void', required: true },
        { name: 'variant', type: "'primary' | 'secondary'", description: 'Visual style (default: primary).' },
        { name: 'disabled', type: 'boolean', description: 'Disable press interactions.' },
        { name: 'style', type: 'ViewStyle', description: 'Container style override.' },
      ],
      example: (
        <Row>
          <AppButton title="Primary" onPress={() => {}} />
          <AppButton title="Secondary" variant="secondary" onPress={() => {}} />
          <AppButton title="Disabled" onPress={() => {}} disabled />
        </Row>
      ),
    },
    {
      name: 'Avatar',
      description: 'Square avatar that shows an image or a placeholder tile.',
      usage: '<Avatar uri={url} size={64} />',
      props: [
        { name: 'uri', type: 'string', description: 'Remote image URL (optional).' },
        { name: 'size', type: 'number', description: 'Width/height in px (default: 64).' },
      ],
      example: (
        <Row>
          <Avatar size={48} />
          <Avatar size={64} />
          <Avatar size={80} />
        </Row>
      ),
    },
    {
      name: 'Row',
      description: 'Horizontal flex layout with gap and optional centering.',
      usage: '<Row gap={12} center>...</Row>',
      props: [
        { name: 'children', type: 'ReactNode', required: true },
        { name: 'gap', type: 'number', description: 'Gap between children (default: 12).' },
        { name: 'center', type: 'boolean', description: 'Vertically center items.' },
        { name: 'style', type: 'ViewStyle', description: 'Container style override.' },
      ],
      example: (
        <Row gap={8} center>
          <Card><Text>A</Text></Card>
          <Card><Text>B</Text></Card>
          <Card><Text>C</Text></Card>
        </Row>
      ),
    },
    {
      name: 'Spacer',
      description: 'Vertical space utility.',
      usage: '<Spacer h={12} />',
      props: [
        { name: 'h', type: 'number', description: 'Height in px (default: 12).' },
      ],
      example: (
        <View>
          <Text>Top</Text>
          <Spacer h={6} />
          <Text>Bottom</Text>
        </View>
      ),
    },
    {
      name: 'PillBar',
      description: 'Floating bottom navigation bar used across authenticated screens.',
      usage: '<PillBar />',
      props: [],
    },
  ]), []);

  if (!isAdmin) {
    return (
      <AppContainer>
        <Spacer h={16} />
        <Card>
          <H2>Not Authorized</H2>
          <P>You must be an administrator to access this page.</P>
          {Platform.OS === 'web' && (
            <P style={{ marginTop: 8 }}>If you just signed in, try refreshing the page.</P>
          )}
        </Card>
      </AppContainer>
    );
  }

  return (
    <AppContainer>
      <ScrollView contentContainerStyle={styles.content}>
        <H1>Admin Panel</H1>
        <Spacer h={24} />
        
        {/* Elevated User Management */}
        <Card style={styles.block}>
          <H2 style={{ marginBottom: 8 }}>👑 Promote Users to Elevated Status</H2>
          <P style={{ marginBottom: 12 }}>
            Search for users by name, username, or email to promote them to elevated status. Elevated users gain access to API features (YouTube, OpenAI). You can also revoke elevated status from users.
          </P>
          
          <View style={styles.searchSection}>
            <TextInput
              style={styles.searchInput}
              placeholder="Enter name, username, or email"
              value={searchTerm}
              onChangeText={setSearchTerm}
              onSubmitEditing={searchUsers}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <AppButton
              title={searching ? "Searching..." : "Search"}
              onPress={searchUsers}
              disabled={searching || !searchTerm.trim()}
              style={{ marginTop: 8 }}
            />
          </View>

          {searchResults.length > 0 && (
            <View style={styles.resultsSection}>
              <Text style={styles.resultsTitle}>Search Results:</Text>
              {searchResults.map((result) => {
                // Debug log to verify the value
                const isElevated = Boolean(result.is_elevated === true);
                console.log('render user card:', result.id, 'elevated:', isElevated);
                const primaryLabel = (result?.username as string) || (result?.email as string) || 'No username';
                return (
                <Card key={`${result.id}-${refreshKey}`} style={[
                  styles.userCard,
                  isElevated && styles.elevatedUserCard
                ]}>
                  <View style={styles.userInfo}>
                    <View style={styles.userDetails}>
                      <View style={styles.userNameRow}>
                        <Text style={styles.userName}>
                          {primaryLabel}
                        </Text>
                        {isElevated && (
                          <Text style={[styles.crownIcon, { marginLeft: 8 }]}>👑</Text>
                        )}
                      </View>
                      {result.email && result.email !== primaryLabel && (
                        <Text style={styles.userEmail}>{result.email}</Text>
                      )}
                      {result.full_name && (
                        <Text style={styles.userFullName}>{result.full_name}</Text>
                      )}
                    </View>
                    <View style={[
                      styles.statusBadge,
                      isElevated && styles.elevatedStatusBadge
                    ]}>
                      <Text style={[
                        styles.statusText,
                        isElevated ? styles.elevatedBadge : styles.normalBadge
                      ]}>
                        {isElevated ? '⭐ Elevated User' : 'Regular User'}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.actionButtons}>
                    {isElevated ? (
                      <AppButton
                        title={updating === result.id ? "Demoting..." : "🔻 Demote from Elevated Status"}
                        onPress={() => toggleElevatedStatus(result.id, isElevated)}
                        disabled={updating === result.id}
                        variant="secondary"
                        style={{ marginTop: 12 }}
                      />
                    ) : (
                      <AppButton
                        title={updating === result.id ? "Promoting..." : "⭐ Promote to Elevated Status"}
                        onPress={() => toggleElevatedStatus(result.id, isElevated)}
                        disabled={updating === result.id}
                        variant="primary"
                        style={{ marginTop: 12 }}
                      />
                    )}
                  </View>
                </Card>
                );
              })}
            </View>
          )}

          {hasSearched && searchResults.length === 0 && !searching && (
            <View style={styles.noResults}>
              <P>No users found matching "{searchTerm}". Try searching by email, name, or username.</P>
            </View>
          )}
        </Card>

        <Spacer h={24} />
        
        <H1>Component Catalog</H1>
        <P>Reusable components available in the app with usage and props.</P>
        <Spacer h={16} />

        {components.map((c) => (
          <Card key={c.name} style={styles.block}>
            <H2 style={{ marginBottom: 4 }}>{c.name}</H2>
            <P>{c.description}</P>

            {c.example && (
              <View style={{ marginTop: 12 }}>{c.example}</View>
            )}

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Usage</Text>
              <View style={styles.codeWrap}>
                <Text style={styles.code}>{c.usage}</Text>
              </View>
            </View>

            {c.props && c.props.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Props</Text>
                {c.props.map((p) => (
                  <View key={`${c.name}-${p.name}`} style={styles.propRow}>
                    <Text style={styles.propName}>{p.name}</Text>
                    <Text style={styles.propType}>{p.type}{p.required ? ' (required)' : ''}</Text>
                    {p.description ? <Text style={styles.propDesc}>{p.description}</Text> : null}
                  </View>
                ))}
              </View>
            )}
          </Card>
        ))}
      </ScrollView>
    </AppContainer>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 64 },
  block: { marginBottom: 16 },
  section: { marginTop: 12 },
  sectionTitle: { fontWeight: '800', marginBottom: 6 },
  codeWrap: {
    backgroundColor: '#0b1021',
    borderRadius: 8,
    padding: 10,
  },
  code: {
    color: '#d6deeb',
    fontFamily: Platform.select({ web: 'monospace', default: 'System' }),
    fontSize: 12,
    lineHeight: 18,
  },
  propRow: { marginBottom: 6 },
  propName: { fontWeight: '800' },
  propType: { color: '#555' },
  propDesc: { color: '#333' },
  // Elevated user management styles
  searchSection: { marginTop: 12 },
  searchInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#fafafa',
  },
  resultsSection: { marginTop: 16 },
  resultsTitle: { fontWeight: '800', marginBottom: 12, fontSize: 16 },
  userCard: { marginBottom: 12, padding: 16 },
  elevatedUserCard: { 
    borderWidth: 2, 
    borderColor: '#f59e0b',
    backgroundColor: '#fffbeb'
  },
  userInfo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  userDetails: { flex: 1, marginRight: 12 },
  userNameRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  userName: { fontSize: 16, fontWeight: '600' },
  crownIcon: { fontSize: 18 },
  userEmail: { fontSize: 14, color: '#666', marginBottom: 2 },
  userFullName: { fontSize: 14, color: '#888' },
  statusBadge: { 
    paddingHorizontal: 10, 
    paddingVertical: 6, 
    borderRadius: 6,
    backgroundColor: '#f3f4f6'
  },
  elevatedStatusBadge: {
    backgroundColor: '#fef3c7',
    borderWidth: 1,
    borderColor: '#f59e0b'
  },
  statusText: { fontSize: 12, fontWeight: '700' },
  elevatedBadge: { color: '#f59e0b' },
  normalBadge: { color: '#6b7280' },
  noResults: { marginTop: 16, padding: 12, backgroundColor: '#f3f4f6', borderRadius: 8 },
  actionButtons: { width: '100%' },
});

