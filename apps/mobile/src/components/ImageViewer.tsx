import React, { useMemo, useRef, useState } from 'react';
import {
  Animated, FlatList, Image, Modal, PanResponder, Platform, Pressable, StatusBar, Text, View, useWindowDimensions,
  type GestureResponderEvent, type ImageSourcePropType,
} from 'react-native';
import { useApp } from '@/lib/app-context';
import {
  DOUBLE_TAP_MS, MIN_SCALE, clampPan, clampScale, doubleTapZoom, isDoubleTap, isTap, pinchScale, shouldCloseOnSwipe, touchDistance,
} from '@/lib/zoom';

const NATIVE = Platform.OS !== 'web';

/**
 * Visualiseur plein écran « à la Facebook » : la photo s'ouvre en grand sur fond noir, sans recharger
 * la publication. Pincer (2 doigts) ou double-tap pour zoomer, glisser pour se déplacer dans la photo
 * zoomée, glisser vers le bas (ou ✕) pour fermer, glisser à gauche/droite pour la photo suivante.
 */
export function ImageViewer({ images, index, onClose, footer }: { images: ImageSourcePropType[]; index: number; onClose: () => void; footer?: React.ReactNode }) {
  const { t } = useApp();
  const { width: w, height: h } = useWindowDimensions();
  const [page, setPage] = useState(index);
  const [zoomed, setZoomed] = useState(false);
  // Barre du haut + infos de la publication (j'aime, commentaires, texte) : un tap les cache / les montre ; cachées pendant le zoom.
  const [chrome, setChrome] = useState(true);
  const showChrome = chrome && !zoomed;
  return (
    <Modal visible transparent={false} animationType="fade" onRequestClose={onClose} statusBarTranslucent supportedOrientations={['portrait', 'landscape']}>
      <StatusBar barStyle="light-content" />
      <View style={{ flex: 1, backgroundColor: '#000', direction: 'ltr' }}>
        <FlatList
          data={images}
          horizontal
          pagingEnabled
          scrollEnabled={!zoomed && images.length > 1}
          initialScrollIndex={index}
          getItemLayout={(_, i) => ({ length: w, offset: w * i, index: i })}
          showsHorizontalScrollIndicator={false}
          keyExtractor={(_, i) => String(i)}
          onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / w))}
          onScroll={Platform.OS === 'web' ? (e) => setPage(Math.round(e.nativeEvent.contentOffset.x / w)) : undefined}
          scrollEventThrottle={64}
          renderItem={({ item }) => <ZoomPage source={item} w={w} h={h} onZoom={setZoomed} onClose={onClose} onSingleTap={() => setChrome((c) => !c)} />}
        />
        {showChrome ? <View style={{ position: 'absolute', top: 0, left: 0, right: 0, paddingTop: NATIVE ? 36 : 12, paddingHorizontal: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ color: '#FFF', fontSize: 15, fontWeight: '700' }}>{images.length > 1 ? `${page + 1} / ${images.length}` : ''}</Text>
          <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel={t('common.close')}
            style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#FFF', fontSize: 22, fontWeight: '700' }}>✕</Text>
          </Pressable>
        </View> : null}
        {showChrome && footer ? (
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)' }}>{footer}</View>
        ) : null}
      </View>
    </Modal>
  );
}

function ZoomPage({ source, w, h, onZoom, onClose, onSingleTap }: { source: ImageSourcePropType; w: number; h: number; onZoom: (z: boolean) => void; onClose: () => void; onSingleTap: () => void }) {
  const scale = useRef(new Animated.Value(1)).current;
  const tx = useRef(new Animated.Value(0)).current;
  const ty = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(1)).current;
  // état courant (hors rendu : les gestes ne doivent pas relancer le rendu à chaque mouvement)
  const st = useRef({ scale: 1, x: 0, y: 0, startScale: 1, startDist: 0, baseX: 0, baseY: 0, fingers: 0, pinched: false, lastTap: null as null | { t: number; x: number; y: number }, tapTimer: null as null | ReturnType<typeof setTimeout> }).current;
  const tapRef = useRef(onSingleTap); tapRef.current = onSingleTap;
  const dims = useRef({ w, h }); dims.current = { w, h };

  const apply = (s: number, x: number, y: number, animate: boolean) => {
    st.scale = s; st.x = x; st.y = y;
    onZoom(s > MIN_SCALE + 0.01);
    if (!animate) { scale.setValue(s); tx.setValue(x); ty.setValue(y); return; }
    Animated.parallel([
      Animated.spring(scale, { toValue: s, useNativeDriver: NATIVE, friction: 7 }),
      Animated.spring(tx, { toValue: x, useNativeDriver: NATIVE, friction: 7 }),
      Animated.spring(ty, { toValue: y, useNativeDriver: NATIVE, friction: 7 }),
    ]).start();
  };

  const responder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (e, g) => e.nativeEvent.touches.length >= 2 || st.scale > MIN_SCALE + 0.01 || Math.abs(g.dy) > Math.abs(g.dx),
    // Photo non zoomée et glissement horizontal : la liste prend le geste (photo suivante).
    onPanResponderTerminationRequest: () => st.scale <= MIN_SCALE + 0.01 && !st.pinched,
    onPanResponderGrant: (e: GestureResponderEvent) => {
      st.fingers = e.nativeEvent.touches.length; st.pinched = false;
      st.baseX = st.x; st.baseY = st.y; st.startDist = 0;
    },
    onPanResponderMove: (e, g) => {
      const touches = e.nativeEvent.touches;
      if (touches.length !== st.fingers) { // un doigt ajouté / levé : nouvelle référence, sans saut
        st.fingers = touches.length; st.startDist = 0; st.baseX = st.x - g.dx; st.baseY = st.y - g.dy;
      }
      const { w: W, h: H } = dims.current;
      if (touches.length >= 2) {
        st.pinched = true;
        const d = touchDistance(touches[0], touches[1]);
        if (!st.startDist) { st.startDist = d; st.startScale = st.scale; }
        const s = pinchScale(st.startScale, st.startDist, d);
        const p = clampPan(st.x, st.y, s, W, H);
        apply(s, p.x, p.y, false);
      } else if (st.scale > MIN_SCALE + 0.01) {
        const p = clampPan(st.baseX + g.dx, st.baseY + g.dy, st.scale, W, H);
        apply(st.scale, p.x, p.y, false);
      } else if (!st.pinched) { // glisser vers le bas pour fermer
        ty.setValue(g.dy);
        fade.setValue(Math.max(0.3, 1 - Math.abs(g.dy) / (H * 0.6)));
      }
    },
    onPanResponderRelease: (e, g) => {
      const { w: W, h: H } = dims.current;
      if (!st.pinched && isTap(g.dx, g.dy)) {
        // coordonnées écran (le visualiseur occupe tout l'écran)
        const now = { t: Date.now(), x: e.nativeEvent.pageX ?? g.x0, y: e.nativeEvent.pageY ?? g.y0 };
        if (isDoubleTap(st.lastTap, now)) {
          st.lastTap = null;
          if (st.tapTimer) { clearTimeout(st.tapTimer); st.tapTimer = null; }
          const z = doubleTapZoom(st.scale, now.x, now.y, W, H);
          apply(z.scale, z.x, z.y, true);
        } else {
          st.lastTap = now;
          // simple tap confirmé seulement si aucun 2e tap n'arrive (sinon c'est un double-tap = zoom)
          if (st.tapTimer) clearTimeout(st.tapTimer);
          st.tapTimer = setTimeout(() => { st.tapTimer = null; tapRef.current(); }, DOUBLE_TAP_MS);
        }
        resetFade();
        return;
      }
      if (!st.pinched && shouldCloseOnSwipe(st.scale, g.dy)) { onClose(); return; }
      const s = clampScale(st.scale);
      const p = s <= MIN_SCALE + 0.01 ? { x: 0, y: 0 } : clampPan(st.x, st.y, s, W, H);
      apply(s, p.x, p.y, true);
      resetFade();
    },
    onPanResponderTerminate: () => { apply(st.scale, st.scale > MIN_SCALE + 0.01 ? st.x : 0, st.scale > MIN_SCALE + 0.01 ? st.y : 0, true); resetFade(); },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), []);
  function resetFade() { Animated.timing(fade, { toValue: 1, duration: 150, useNativeDriver: NATIVE }).start(); }

  return (
    <Animated.View style={{ width: w, height: h, opacity: fade, overflow: 'hidden' }} {...responder.panHandlers}>
      <Animated.View style={{ width: w, height: h, transform: [{ translateX: tx }, { translateY: ty }, { scale }] }}>
        <Image source={source} style={{ width: w, height: h }} resizeMode="contain" accessibilityLabel="photo" />
      </Animated.View>
    </Animated.View>
  );
}
