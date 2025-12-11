import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { AppContainer, H1, P, Card, AppButton, Spacer, Row } from '../components/ui';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

type Photo = {
  id: string;
  user_id: string;
  s3_key: string;
  created_at: string;
  title: string | null;
  description: string | null;
  is_public: boolean;
  mime_type: string | null;
  size: number | null;
};

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export default function GalleryScreen() {
  
  const COLUMNS = 4;
  const ROWS = 1;
  const GAP = 8;
  const MAX_CARD_WIDTH = 160;
  const PAGE_SIZE = COLUMNS * ROWS;
  
  const { user } = useAuth();
  const nav = useNavigation<any>();
  const { width } = useWindowDimensions();
  const pageWidth = useMemo(() => Math.min(Math.max(width - 32, 320), 1100), [width]);  const pagesListRef = useRef<FlatList<Photo[]>>(null);
  const myPagesListRef = useRef<FlatList<Photo[]>>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [myPhotos, setMyPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});
  const [currentPage, setCurrentPage] = useState(0);
  const [myPage, setMyPage] = useState(0);
  const [usernames, setUsernames] = useState<Record<string, string>>({});
  const viewabilityConfig = useRef({ viewAreaCoveragePercentThreshold: 60 });
  const myViewabilityConfig = useRef({ viewAreaCoveragePercentThreshold: 60 });
  const onMyViewableItemsChanged = useRef(({ viewableItems }: any) => {
    if (viewableItems?.length) {
      const idx = viewableItems[0]?.index ?? 0;
      setMyPage(idx);
    }
  });

  const invokeFunction = useCallback(
    async (name: string, body: any) => {
      const attemptInvoke = async () => supabase.functions.invoke(name, { body });
      let resp;
      try {
        resp = await attemptInvoke();
      } catch (err) {
        const { data: sessionData } = await supabase.auth.getSession();
        const accessToken = sessionData.session?.access_token || supabaseAnonKey;
        if (!supabaseUrl || !accessToken) throw err;
        const manual = await fetch(`${supabaseUrl}/functions/v1/${name}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify(body),
        });
        if (!manual.ok) {
          const text = await manual.text();
          throw new Error(`Edge call failed: ${manual.status} ${text}`);
        }
        return { data: await manual.json(), error: null };
      }
      return resp;
    },
    []
  );

  const getViewUrl = useCallback(
    async (key: string): Promise<string> => {
      const { data, error } = await invokeFunction('photos-get-view-url', { key });
      if (error) throw error;
      return (data as { url: string }).url;
    },
    [invokeFunction]
  );

  const fetchPhotos = useCallback(async () => {
    try {
      setError(null);
      setLoading(true);

      const baseSelect = `
        id,
        user_id,
        s3_key,
        created_at,
        title,
        description,
        is_public,
        mime_type,
        size
      `;

      let allowedUserIds: string[] | null = null;
      const trimmed = searchTerm.trim();
      if (trimmed) {
        try {
          const { data: profiles } = await supabase
            .from('profiles')
            .select('id, username')
            .ilike('username', `%${trimmed}%`)
            .limit(50);
          const ids = (profiles || []).map((p: any) => p.id).filter(Boolean);
          allowedUserIds = ids.length ? ids : [];
        } catch {
          allowedUserIds = null;
        }
      }

      let query = supabase
        .from('photos')
        .select(baseSelect)
        .order('created_at', { ascending: false });

      if (allowedUserIds !== null) {
        if (allowedUserIds.length === 0) {
          setPhotos([]);
        } else {
          query = query.in('user_id', allowedUserIds);
          const includesMe = user?.id && allowedUserIds.includes(user.id);
          if (!includesMe) {
            query = query.eq('is_public', true);
          } else {
            query = query.or(`is_public.eq.true,user_id.eq.${user!.id}`);
          }
          const { data, error: dbError } = await query;
          if (dbError) throw dbError;
          setPhotos((data as Photo[]) || []);
        }
      } else if (user?.id) {
        query = query.or(`user_id.eq.${user.id},is_public.eq.true`);
        const { data, error: dbError } = await query;
        if (dbError) throw dbError;
        setPhotos((data as Photo[]) || []);
      } else {
        query = query.eq('is_public', true);
        const { data, error: dbError } = await query;
        if (dbError) throw dbError;
        setPhotos((data as Photo[]) || []);
      }

      if (user?.id) {
        const { data: mine, error: myErr } = await supabase
          .from('photos')
          .select(baseSelect)
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });
        if (!myErr) {
          setMyPhotos((mine as Photo[]) || []);
        } else {
          setMyPhotos([]);
        }
      } else {
        setMyPhotos([]);
      }
    } catch (err: any) {
      setError(err.message ?? 'Failed to load photos');
      setPhotos([]);
    } finally {
      setLoading(false);
    }
  }, [searchTerm, user?.id]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchPhotos();
    setRefreshing(false);
  }, [fetchPhotos]);

  useEffect(() => {
    fetchPhotos();
  }, [fetchPhotos]);

  useFocusEffect(
    useCallback(() => {
      setCurrentPage(0);
      pagesListRef.current?.scrollToIndex?.({ index: 0, animated: false });
      fetchPhotos();
    }, [fetchPhotos])
  );

  useEffect(() => {
    if (searchTerm.trim() === '') {
      setCurrentPage(0);
      pagesListRef.current?.scrollToIndex?.({ index: 0, animated: true });
      fetchPhotos();
    }
  }, [searchTerm, fetchPhotos]);

  useEffect(() => {
    const ids = Array.from(
      new Set([
        ...photos.map((p) => p.user_id),
        ...myPhotos.map((p) => p.user_id),
        ...(user?.id ? [user.id] : []),
      ])
    ).filter(Boolean);
    if (!ids.length) return;
    let cancelled = false;
    const loadProfiles = async () => {
      const { data, error } = await supabase.from('profiles').select('id, username').in('id', ids);
      if (!error && data && !cancelled) {
        const map: Record<string, string> = {};
        (data as any[]).forEach((p) => {
          if (p?.id) map[p.id] = p.username || '';
        });
        setUsernames(map);
      }
    };
    loadProfiles();
    return () => {
      cancelled = true;
    };
  }, [photos, myPhotos, user?.id]);

  useEffect(() => {
    const missing = [...photos, ...myPhotos]
      .map((p) => p.s3_key)
      .filter((key) => !signedUrls[key]);
    if (!missing.length) return;
    let cancelled = false;
    const run = async () => {
      for (const key of missing) {
        try {
          const signed = await getViewUrl(key);
          if (cancelled) return;
          setSignedUrls((prev) => ({ ...prev, [key]: signed }));
        } catch (urlError) {
          console.error('Signed URL error', urlError);
        }
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [photos, myPhotos, signedUrls, getViewUrl]);

  const ensureSignedUrl = useCallback(
    async (key: string) => {
      if (signedUrls[key]) return signedUrls[key];
      const url = await getViewUrl(key);
      setSignedUrls((prev) => ({ ...prev, [key]: url }));
      return url;
    },
    [signedUrls, getViewUrl]
  );

  const pages = useMemo(() => {
    const chunks: Photo[][] = [];
    for (let i = 0; i < photos.length; i += PAGE_SIZE) {
      chunks.push(photos.slice(i, i + PAGE_SIZE));
    }
    return chunks;
  }, [photos]);

  const myPages = useMemo(() => {
    const chunks: Photo[][] = [];
    for (let i = 0; i < myPhotos.length; i += PAGE_SIZE) {
      chunks.push(myPhotos.slice(i, i + PAGE_SIZE));
    }
    return chunks;
  }, [myPhotos]);

  const goToPage = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(idx, pages.length - 1));
      setCurrentPage(clamped);
      pagesListRef.current?.scrollToIndex({ index: clamped, animated: true });
    },
    [pages.length]
  );

  const goToMyPage = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(idx, myPages.length - 1));
      setMyPage(clamped);
      myPagesListRef.current?.scrollToIndex({ index: clamped, animated: true });
    },
    [myPages.length]
  );

  const renderPhotoCard = useCallback(
    (item: Photo) => {
      const uri = signedUrls[item.s3_key];
      const username = usernames[item.user_id];
      return (
        <Card key={item.id} style={{ flex: 1, minWidth: 0 }}>
          <View style={{ height: 58, marginBottom: 8, justifyContent: 'space-between' }}>
            <Text
              style={{ fontWeight: '700', lineHeight: 18 }}
              numberOfLines={2}
              ellipsizeMode="tail"
            >
              {item.title || 'Untitled'}
            </Text>
            <Text style={{ color: '#666' }}>{new Date(item.created_at).toLocaleDateString()}</Text>
          </View>
          <View style={{ borderRadius: 9, overflow: 'hidden', backgroundColor: '#f3f4f6' }}>
            {uri ? (
              <Image source={{ uri }} style={{ width: '100%', aspectRatio: 1 }} />
            ) : (
              <View style={{ width: '100%', aspectRatio: 1, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: '#666' }}>Loading...</Text>
              </View>
            )}
          </View>
          <Text style={{ color: '#666', fontWeight: '600', marginTop: 8 }}>
            {username ? `${username}` : 'Unknown user'}
          </Text>
          <View style={{ minHeight: 56, marginTop: 6 }}>
            <Text
              style={{ color: '#555', lineHeight: 18 }}
              numberOfLines={3}
              ellipsizeMode="tail"
            >
              {item.description || ''}
            </Text>
          </View>
        </Card>
      );
    },
    [signedUrls, usernames]
  );

  const renderPage = useCallback(
    ({ item }: { item: Photo[] }) => {
      const gap = GAP;
      const cardWidth = Math.min((pageWidth - gap * (COLUMNS - 1)) / COLUMNS, MAX_CARD_WIDTH);

      const items = [...item];
      while (items.length < PAGE_SIZE) items.push(null as any);

      return (
        <View style={{ width: pageWidth, paddingHorizontal: 8, alignItems: 'center' }}>
          <View style={{ flexDirection: 'row', flexWrap: 'nowrap', justifyContent: 'center' }}>
            {items.map((p, idx) =>
              p ? (
                <View
                  key={p.id}
                  style={{
                    width: cardWidth,
                    marginRight: (idx + 1) % COLUMNS === 0 ? 0 : gap,
                    marginBottom: gap,
                  }}
                >
                  {renderPhotoCard(p)}
                </View>
              ) : (
                <View
                  key={`spacer-${idx}`}
                  style={{
                    width: cardWidth,
                    marginRight: (idx + 1) % COLUMNS === 0 ? 0 : gap,
                    marginBottom: gap,
                  }}
                />
              )
            )}
          </View>
        </View>
      );
    },
    [renderPhotoCard, pageWidth]
  );

  const onViewableItemsChanged = useRef(({ viewableItems }: any) => {
    if (viewableItems?.length) {
      const idx = viewableItems[0]?.index ?? 0;
      setCurrentPage(idx);
    }
  });

  const content = useMemo(() => {
    if (loading) return <ActivityIndicator style={{ marginTop: 24 }} />;
    if (error) return <Text style={{ color: 'red', marginTop: 16 }}>{error}</Text>;
    if (!photos.length) return <Text style={{ marginTop: 16 }}>No photos yet.</Text>;
    return (
      <View>
        <FlatList
          ref={pagesListRef}
          data={pages}
          keyExtractor={(_, idx) => `page-${idx}`}
          renderItem={renderPage}
          horizontal
          pagingEnabled
          scrollEnabled={false}
          showsHorizontalScrollIndicator={false}
          onViewableItemsChanged={onViewableItemsChanged.current}
          viewabilityConfig={viewabilityConfig.current}
          contentContainerStyle={{ paddingVertical: 8 }}
          decelerationRate="fast"
          snapToAlignment="start"
          getItemLayout={(_, index) => ({
            length: pageWidth,
            offset: pageWidth * index,
            index,
          })}
        />
        <Row gap={12} center style={{ justifyContent: 'center', marginTop: 10 }}>
          <TouchableOpacity disabled={currentPage === 0} onPress={() => goToPage(currentPage - 1)}>
            <Text style={{ fontSize: 18, opacity: currentPage === 0 ? 0.4 : 1 }}>{'‹'}</Text>
          </TouchableOpacity>
          <Row gap={8} center>
            {pages.map((_, idx) => (
              <TouchableOpacity key={idx} onPress={() => goToPage(idx)}>
                <Text style={{ fontWeight: currentPage === idx ? '800' : '500' }}>{idx + 1}</Text>
              </TouchableOpacity>
            ))}
          </Row>
          <TouchableOpacity
            disabled={currentPage >= pages.length - 1}
            onPress={() => goToPage(currentPage + 1)}
          >
            <Text style={{ fontSize: 18, opacity: currentPage >= pages.length - 1 ? 0.4 : 1 }}>{'›'}</Text>
          </TouchableOpacity>
        </Row>
      </View>
    );
  }, [loading, error, photos.length, pages, renderPage, currentPage, goToPage, pageWidth]);

  const myContent = useMemo(() => {
    if (!myPhotos.length) return <Text style={{ color: '#666' }}>No uploads yet.</Text>;
    return (
      <View>
        <FlatList
          ref={myPagesListRef}
          data={myPages}
          keyExtractor={(_, idx) => `mypage-${idx}`}
          renderItem={renderPage}
          horizontal
          pagingEnabled
          scrollEnabled={false}
          showsHorizontalScrollIndicator={false}
          onViewableItemsChanged={onMyViewableItemsChanged.current}
          viewabilityConfig={myViewabilityConfig.current}
          contentContainerStyle={{ paddingVertical: 8 }}
          decelerationRate="fast"
          snapToAlignment="start"
          getItemLayout={(_, index) => ({
            length: pageWidth,
            offset: pageWidth * index,
            index,
          })}
        />
        <Row gap={12} center style={{ justifyContent: 'center', marginTop: 10 }}>
          <TouchableOpacity disabled={myPage === 0} onPress={() => goToMyPage(myPage - 1)}>
            <Text style={{ fontSize: 18, opacity: myPage === 0 ? 0.4 : 1 }}>{'‹'}</Text>
          </TouchableOpacity>
          <Row gap={8} center>
            {myPages.map((_, idx) => (
              <TouchableOpacity key={idx} onPress={() => goToMyPage(idx)}>
                <Text style={{ fontWeight: myPage === idx ? '800' : '500' }}>{idx + 1}</Text>
              </TouchableOpacity>
            ))}
          </Row>
          <TouchableOpacity
            disabled={myPage >= myPages.length - 1}
            onPress={() => goToMyPage(myPage + 1)}
          >
            <Text style={{ fontSize: 18, opacity: myPage >= myPages.length - 1 ? 0.4 : 1 }}>{'›'}</Text>
          </TouchableOpacity>
        </Row>
      </View>
    );
  }, [myPhotos.length, myPages, renderPage, myPage, goToMyPage, pageWidth]);
  return (
    <AppContainer>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator
      >
        <Row gap={12} center style={{ alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <H1>Gallery</H1>
            <P>Browse photos. Click "Upload Photo" to make a post</P>
          </View>
          <AppButton title="Upload Photo" onPress={() => nav.navigate('UploadPhoto')} />
        </Row>

        <Spacer h={12} />

        <Card>
          <Text style={{ fontWeight: '800', marginBottom: 8 }}>Search by user</Text>
          <Row gap={8} center>
            <TextInput
              value={searchTerm}
              onChangeText={setSearchTerm}
              placeholder="username"
              autoCapitalize="none"
              style={{
                flex: 1,
                borderColor: '#ddd',
                borderWidth: 1,
                borderRadius: 10,
                paddingHorizontal: 12,
                paddingVertical: 10,
                backgroundColor: '#fff',
              }}
            />
            <AppButton title="Search" onPress={fetchPhotos} />
            <AppButton title="Refresh" onPress={onRefresh} />
          </Row>
        </Card>

        <Spacer h={12} />

        {content}

        <Spacer h={12} />

        <Card>
          <Text style={{ fontWeight: '800', marginBottom: 8 }}>Your Photos</Text>
          {myContent}
        </Card>
      </ScrollView>
    </AppContainer>
  );
}
