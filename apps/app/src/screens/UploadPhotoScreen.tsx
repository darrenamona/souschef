import React, { useCallback, useState } from 'react';
import { Alert, Image, Switch, Text, TextInput, View } from 'react-native';
import { AppContainer, H1, P, Card, AppButton, Spacer, Row } from '../components/ui';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import * as ImagePicker from 'expo-image-picker';

type UploadUrlResponse = {
  uploadUrl: string;
  key: string;
  fields?: Record<string, string>;
};

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const ALLOWED_MIME = ['image/jpeg', 'image/jpg', 'image/png'];
const TITLE_LIMIT = 30;
const DESCRIPTION_LIMIT = 80;

export default function UploadPhotoScreen() {
  const { user } = useAuth();
  const [selectedAsset, setSelectedAsset] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [titleInput, setTitleInput] = useState('');
  const [descriptionInput, setDescriptionInput] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const invokeFunction = useCallback(async (name: string, body: any) => {
    const attemptInvoke = async () => supabase.functions.invoke(name, { body });
    let resp;
    try {
      resp = await attemptInvoke();
    } catch (err) {
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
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
  }, []);

  const getUploadUrl = useCallback(
    async (mimeType: string): Promise<UploadUrlResponse> => {
      const { data, error } = await invokeFunction('photos-get-upload-url', { mime_type: mimeType });
      if (error) throw error;
      return data as UploadUrlResponse;
    },
    [invokeFunction]
  );

  const selectPhoto = useCallback(async () => {
    setUploadError(null);
    if (!user?.id) {
      Alert.alert('Not signed in', 'You need to be signed in to upload.');
      return;
    }
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (perm.status !== 'granted') {
      Alert.alert('Permission required', 'Please allow photo library access to upload.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: false,
      quality: 0.9,
    });
    if (result.canceled) return;
    const asset = result.assets[0];
    const mimeTypeRaw = (asset.mimeType || '').toLowerCase();
    const ext = asset.fileName?.split('.').pop()?.toLowerCase();
    const inferredMime =
      ALLOWED_MIME.includes(mimeTypeRaw) ? mimeTypeRaw : ext === 'png' ? 'image/png' : 'image/jpeg';
    if (!ALLOWED_MIME.includes(inferredMime)) {
      Alert.alert('Unsupported file', 'Please choose a JPG or PNG image.');
      return;
    }
    setSelectedAsset(asset);
  }, [user?.id]);

  const showValidationError = useCallback((msg: string) => {
    setUploadError(msg);
    Alert.alert('Upload blocked', msg);
  }, []);

  const uploadSelected = useCallback(async () => {
    if (!user?.id) {
      Alert.alert('Not signed in', 'You need to be signed in to upload.');
      return;
    }
    if (!selectedAsset) {
      Alert.alert('No photo selected', 'Pick a photo first.');
      return;
    }
    setUploadError(null);
    const trimmedTitle = titleInput.trim();
    const trimmedDesc = descriptionInput.trim();
    if (!trimmedTitle.length) {
      showValidationError('Please add a title (max 30 characters).');
      return;
    }
    if (trimmedTitle.length > TITLE_LIMIT) {
      showValidationError(`Keep the title under ${TITLE_LIMIT} characters.`);
      return;
    }
    if (trimmedDesc.length > DESCRIPTION_LIMIT) {
      showValidationError(`Keep the description under ${DESCRIPTION_LIMIT} characters.`);
      return;
    }
    try {
      setUploading(true);
      const asset = selectedAsset;
      const mimeTypeRaw = (asset.mimeType || '').toLowerCase();
      const ext = asset.fileName?.split('.').pop()?.toLowerCase();
      const inferredMime =
        ALLOWED_MIME.includes(mimeTypeRaw) ? mimeTypeRaw : ext === 'png' ? 'image/png' : 'image/jpeg';
      if (!ALLOWED_MIME.includes(inferredMime)) {
        Alert.alert('Unsupported file', 'Please choose a JPG or PNG image.');
        setUploading(false);
        return;
      }

      const upload = await getUploadUrl(inferredMime);
      if (!upload?.uploadUrl || !upload?.key) {
        throw new Error('Upload URL or key unavailable from edge function');
      }

      const resp = await fetch(asset.uri);
      const blob = await resp.blob();

      const res = await fetch(upload.uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': inferredMime },
        body: blob,
      });
      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`Upload failed (${res.status}): ${errorText}`);
      }

      const { error: insertError } = await supabase.from('photos').insert({
        user_id: user.id,
        s3_key: upload.key,
        title: trimmedTitle || null,
        description: trimmedDesc || null,
        is_public: isPublic,
        mime_type: inferredMime,
        size: asset.fileSize ?? null,
      });
      if (insertError) throw insertError;

      setTitleInput('');
      setDescriptionInput('');
      setIsPublic(true);
      setSelectedAsset(null);
      Alert.alert('Success', 'Photo uploaded successfully!');
    } catch (err: any) {
      console.error(err);
      const msg = err?.message || 'Upload failed';
      setUploadError(msg);
      Alert.alert('Upload failed', msg);
    } finally {
      setUploading(false);
    }
  }, [user?.id, selectedAsset, getUploadUrl, titleInput, descriptionInput, isPublic]);

  return (
    <AppContainer>
      <H1>Upload Photo</H1>
      <P>Select a JPG/PNG, add details, and upload.</P>
      <Spacer h={12} />

      <Card>
        <Text style={{ fontWeight: '800', marginBottom: 8 }}>Photo</Text>
        <Row gap={8} center style={{ marginBottom: 8 }}>
          <AppButton title="Select Photo" onPress={selectPhoto} />
          <View style={{ flex: 1 }} />
          <AppButton
            title={uploading ? 'Uploading...' : 'Upload'}
            onPress={uploadSelected}
            disabled={uploading || !selectedAsset}
          />
        </Row>
        {selectedAsset ? (
          <Card style={{ padding: 8, backgroundColor: '#f8f8f8', borderColor: '#eee', marginBottom: 8 }}>
            <Row gap={8} center>
              <Image source={{ uri: selectedAsset.uri }} style={{ width: 96, height: 96, borderRadius: 10 }} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '700' }}>{selectedAsset.fileName || 'Selected photo'}</Text>
                <Text style={{ color: '#666' }}>{selectedAsset.mimeType || 'image'}</Text>
              </View>
              <AppButton title="Clear" onPress={() => setSelectedAsset(null)} />
            </Row>
          </Card>
        ) : null}

        <TextInput
          value={titleInput}
          onChangeText={setTitleInput}
          placeholder="Title"
          maxLength={TITLE_LIMIT}
          style={{
            borderColor: '#ddd',
            borderWidth: 1,
            borderRadius: 10,
            paddingHorizontal: 12,
            paddingVertical: 10,
            backgroundColor: '#fff',
            marginBottom: 8,
          }}
        />
        <TextInput
          value={descriptionInput}
          onChangeText={setDescriptionInput}
          placeholder="Description"
          maxLength={DESCRIPTION_LIMIT}
          multiline
          style={{
            borderColor: '#ddd',
            borderWidth: 1,
            borderRadius: 10,
            paddingHorizontal: 12,
            paddingVertical: 10,
            backgroundColor: '#fff',
            marginBottom: 8,
            minHeight: 60,
          }}
        />
        <Row gap={8} center>
          <Text style={{ fontWeight: '700' }}>Public</Text>
          <Switch value={isPublic} onValueChange={setIsPublic} />
          <View style={{ flex: 1 }} />
        </Row>
        {uploadError ? <Text style={{ color: 'red', marginTop: 6 }}>{uploadError}</Text> : null}
      </Card>

      <Spacer h={120} />
    </AppContainer>
  );
}
