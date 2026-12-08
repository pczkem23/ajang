import '../global.css';

import { Jua_400Regular } from '@expo-google-fonts/jua';
import { useFonts } from 'expo-font';
import { DefaultTheme, Stack, ThemeProvider, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import 'react-native-reanimated';

import { BrandLoading } from '@/src/components/BrandLoading';
import { colors, fonts } from '@/src/theme/tokens';
import { AuthProvider, isOnboarded, useAuth } from '@/src/lib/auth';


export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

export const unstable_settings = {
  anchor: '(tabs)',
};

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
    // 이름은 src/theme/tokens.ts 의 fonts, global.css 의 --font-* 와 같아야 해요.
    'Pretendard-Regular': require('../assets/fonts/Pretendard-Regular.otf'),
    'Pretendard-SemiBold': require('../assets/fonts/Pretendard-SemiBold.otf'),
    'Pretendard-Bold': require('../assets/fonts/Pretendard-Bold.otf'),
    Jua_400Regular,
  });

  // Expo Router uses Error Boundaries to catch errors in the navigation tree.
  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) {
    return null;
  }

  return (
    <AuthProvider>
      <RootLayoutNav />
    </AuthProvider>
  );
}

function RootLayoutNav() {
  const { session, profile, loading } = useAuth();
  // 로딩 화면이 깜빡 지나가지 않도록 최소 1.2초는 보여줘요.
  const [minShown, setMinShown] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setMinShown(true), 1200);
    return () => clearTimeout(t);
  }, []);
  const segments = useSegments();
  const router = useRouter();

  // 로그인 → 온보딩 → 메인 순서로 이동
  useEffect(() => {
    if (loading || !minShown) return;
    const top = segments[0];
    if (!session) {
      if (top !== 'login') router.replace('/login');
    } else if (!isOnboarded(profile)) {
      if (top !== 'onboarding') router.replace('/onboarding');
    } else if (top === 'login' || top === 'onboarding') {
      router.replace('/');
    }
  }, [loading, minShown, session, profile, segments, router]);

  if (loading || !minShown) return <BrandLoading />;

  return (
    <ThemeProvider value={DefaultTheme}>
      <Stack
        screenOptions={{
          headerTitleStyle: { fontFamily: fonts.bold, color: colors.ink },
          headerBackTitleStyle: { fontFamily: fonts.regular },
          headerTintColor: colors.ink,
          contentStyle: { backgroundColor: colors.white },
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false }} />
        <Stack.Screen name="items/new" options={{ title: '구매 기록하기', headerBackTitle: '뒤로' }} />
        <Stack.Screen name="items/[id]" options={{ title: '', headerBackTitle: '뒤로' }} />
        <Stack.Screen name="listing/[id]" options={{ title: '', headerBackTitle: '뒤로' }} />
      </Stack>
    </ThemeProvider>
  );
}
