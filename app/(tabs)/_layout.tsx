import { Tabs } from 'expo-router';
import { Grid2x2, House, MessageCircle, Plus, Sofa, UserRound, type LucideIcon } from 'lucide-react-native';

import type { ColorValue } from 'react-native';

import { useClientOnlyValue } from '@/components/useClientOnlyValue';
import { colors, fonts } from '@/src/theme/tokens';

// 선 아이콘(lucide). 선택된 탭은 선을 굵게 해서 색이 아니어도 구분돼요.
const icon = (Icon: LucideIcon) => ({ focused, color }: { focused: boolean; color: ColorValue }) => (
  <Icon size={24} color={color as string} strokeWidth={focused ? 2.4 : 1.8} />
);

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.coral,
        tabBarInactiveTintColor: '#B5ADA7',
        tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 11 },
        tabBarStyle: { borderTopColor: colors.line },
        headerShown: useClientOnlyValue(false, true),
        headerTitleStyle: { fontFamily: fonts.bold, color: colors.ink },
        headerShadowVisible: false,
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: '홈',
          headerTitle: '아장',
          headerTitleStyle: { fontFamily: fonts.display, fontSize: 24, color: colors.coral },
          headerTitleAlign: 'left',
          tabBarIcon: icon(House),
        }}
      />
      <Tabs.Screen name="category" options={{ title: '카테고리', tabBarIcon: icon(Grid2x2) }} />
      <Tabs.Screen name="items" options={{ title: '우리집', headerTitle: '우리 집 육아용품', tabBarIcon: icon(Sofa) }} />
      <Tabs.Screen name="sell" options={{ title: '판매', headerTitle: '판매하기', tabBarIcon: icon(Plus) }} />
      <Tabs.Screen name="chat" options={{ title: '채팅', tabBarIcon: icon(MessageCircle) }} />
      <Tabs.Screen name="my" options={{ title: '마이', headerTitle: '마이페이지', tabBarIcon: icon(UserRound) }} />
    </Tabs>
  );
}
