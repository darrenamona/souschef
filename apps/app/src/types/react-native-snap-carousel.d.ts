declare module 'react-native-webview' {
  import * as React from 'react';
  import { ViewProps } from 'react-native';

  export interface WebViewProps extends ViewProps {
    source: { uri: string };
    javaScriptEnabled?: boolean;
    domStorageEnabled?: boolean;
  }

  export class WebView extends React.Component<WebViewProps> {}
}

declare module 'react-native-snap-carousel';
