import React, { useEffect, useState } from 'react';
import { Animated, Text, StyleSheet, View } from 'react-native';
import { onToast } from './ToastService';

export default function Toast() {
  const [msg, setMsg] = useState('');
  const [anim] = useState(new Animated.Value(0));

  useEffect(() => {
    const off = onToast((m) => {
      setMsg(m);
      Animated.sequence([
        Animated.timing(anim, { toValue: 1, duration: 250, useNativeDriver: true }),
        Animated.delay(2000),
        Animated.timing(anim, { toValue: 0, duration: 200, useNativeDriver: true })
      ]).start();
    });
    return off;
  }, [anim]);

  if (!msg) return null;

  return (
    <Animated.View pointerEvents="none" style={[styles.container, { opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0,1], outputRange: [20,0] }) }] }]}>
      <Text style={styles.text}>{msg}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { position: 'absolute', bottom: 40, left: '10%', right: '10%', backgroundColor: '#1f2937', padding: 12, borderRadius: 999, alignItems: 'center', zIndex: 9999 },
  text: { color: 'white', fontWeight: '600' }
});
