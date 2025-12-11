import React from 'react';
import { Platform } from 'react-native';
import { GoogleReCaptchaProvider, useGoogleReCaptcha } from 'react-google-recaptcha-v3';

type Props = { children: React.ReactNode };

// Reads site key from Expo public env; falls back to Vite var for convenience
const SITE_KEY = (
  process.env.EXPO_PUBLIC_RECAPTCHA_V3_SITE_KEY ||
  process.env.VITE_RECAPTCHA_V3_SITE_KEY ||
  ''
).toString().trim();

export const RecaptchaProvider: React.FC<Props> = ({ children }) => {
  if (Platform.OS !== 'web' || !SITE_KEY) {
    return <>{children}</>;
  }

  // Small helper to pre-initialize the v3 script so first use is snappy
  const Warmup: React.FC = () => {
    const { executeRecaptcha } = useGoogleReCaptcha();
    React.useEffect(() => {
      let canceled = false;
      const run = async () => {
        // Give the script a tick to attach, then request a token once in background
        try {
          await new Promise((r) => setTimeout(r, 300));
          if (!executeRecaptcha || canceled) return;
          await executeRecaptcha('warmup');
        } catch {}
      };
      run();
      return () => { canceled = true; };
    }, [executeRecaptcha]);
    return null;
  };

  return (
    <GoogleReCaptchaProvider
      reCaptchaKey={SITE_KEY}
      scriptProps={{
        async: true,
        defer: true,
        appendTo: 'head',
        nonce: undefined,
      }}
      container={{
        element: undefined,
        parameters: { render: 'explicit' },
      }}
    >
      <Warmup />
      {children}
    </GoogleReCaptchaProvider>
  );
};

export default RecaptchaProvider;
