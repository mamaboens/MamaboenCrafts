import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';

import { AppText } from '@/components/AppText';
import { Touchable } from '@/components/Touchable';
import { storeImages, storyVideo } from '@/data/images';
import { colors, radius, space } from '@/theme/tokens';

/**
 * Video cerita toko 31 detik. Tidak diputar otomatis: pengguna menekan Putar,
 * lalu kontrol bawaan (jeda, suara, layar penuh) tersedia (antislop R-39).
 */
export function StoryVideo() {
  const [started, setStarted] = useState(false);
  const player = useVideoPlayer(storyVideo, (p) => { p.loop = false; });

  if (!started) {
    return (
      <Touchable role="button" aria-label="Putar video cerita Mamaboen Crafts, 31 detik" onPress={() => { setStarted(true); player.play(); }}
        style={styles.frame}>
        <Image source={storeImages['video-poster']} style={StyleSheet.absoluteFill} contentFit="cover"
          accessibilityLabel="Cuplikan video katalog Mamaboen Crafts" />
        <View style={styles.play} aria-hidden>
          <View style={styles.triangle} />
        </View>
        <View style={styles.caption} aria-hidden>
          <AppText variant="meta" tone="ivory">Putar video, 31 detik</AppText>
        </View>
      </Touchable>
    );
  }
  return (
    <View style={styles.frame}>
      <VideoView player={player} style={StyleSheet.absoluteFill} nativeControls contentFit="contain" />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { aspectRatio: 16 / 9, borderRadius: radius.card, overflow: 'hidden', backgroundColor: colors.forest },
  play: {
    position: 'absolute', alignSelf: 'center', top: '50%', marginTop: -32, width: 64, height: 64, borderRadius: 32,
    backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center',
  },
  triangle: {
    marginLeft: 5, width: 0, height: 0, borderTopWidth: 11, borderBottomWidth: 11, borderLeftWidth: 18,
    borderTopColor: 'transparent', borderBottomColor: 'transparent', borderLeftColor: colors.night,
  },
  caption: {
    position: 'absolute', left: space.md, bottom: space.md, backgroundColor: 'rgba(16,48,42,0.85)',
    paddingHorizontal: space.md, paddingVertical: space.xs, borderRadius: radius.pill,
  },
});
