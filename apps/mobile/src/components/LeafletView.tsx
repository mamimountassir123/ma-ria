import React, { forwardRef, useImperativeHandle, useRef } from 'react';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { parseMapEvent, type MapEvent } from './mapHtml';
import { GestureIsland } from './GestureIsland';

export interface LeafletHandle { post(command: string): void }

/** Native (Android/iOS): Leaflet map rendered inside a WebView. `post` sends a command built with `mapCommand`. */
export default forwardRef<LeafletHandle, { html: string; onEvent?: (e: MapEvent) => void }>(function LeafletView({ html, onEvent }, ref) {
  const web = useRef<React.ElementRef<typeof WebView>>(null);
  useImperativeHandle(ref, () => ({
    post: (command: string) => web.current?.injectJavaScript(`window.__bhar && window.__bhar(${command}); true;`),
  }), []);
  return (
    // Le doigt sur la carte déplace la carte : ni la page ni les onglets ne glissent.
    <GestureIsland lockPage style={{ flex: 1 }}>
    <WebView
      ref={web}
      nestedScrollEnabled
      originWhitelist={['*']}
      // baseUrl donne une origine (Referer) aux requêtes de tuiles : sans elle, les serveurs
      // OpenStreetMap renvoient des tuiles « Access blocked » sur Android.
      source={{ html, baseUrl: 'https://bhar.app/' }}
      style={{ flex: 1 }}
      javaScriptEnabled
      domStorageEnabled
      onMessage={(e: WebViewMessageEvent) => { const ev = parseMapEvent(e.nativeEvent.data); if (ev && onEvent) onEvent(ev); }}
    />
    </GestureIsland>
  );
});
