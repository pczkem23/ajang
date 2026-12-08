import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Search } from 'lucide-react-native';
import { FlatList, Linking, Pressable, RefreshControl, TextInput, View } from 'react-native';

import { Text } from '@/src/components/Text';

import { fetchListings } from '@/src/api/listings';
import { ListingCard } from '@/src/components/ListingCard';
import { ErrorView } from '@/src/components/ui';
import { ageBandLabel } from '@/src/data/catalog';
import { monthsLabel, monthsOld, recommendedBands } from '@/src/lib/age';
import { useAuth } from '@/src/lib/auth';
import { newPriceUrl } from '@/src/lib/newPrice';
import { useAsync } from '@/src/lib/useAsync';
import { colors } from '@/src/theme/tokens';

export default function HomeScreen() {
  const { profile } = useAuth();
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState('');
  const child = profile?.children[0];
  const months = child ? monthsOld(child) : 0;
  const bands = useMemo(() => recommendedBands(months), [months]);

  const { data, error, loading, reload } = useAsync(() => fetchListings({ query: submitted }), [submitted]);
  useFocusEffect(useCallback(() => { reload(); }, [reload]));

  const sorted = useMemo(() => {
    if (!data || submitted) return data ?? [];
    // 우리 아이 월령에 맞는 상품을 먼저, 그다음 최신순(끌어올림 포함)
    return [...data].sort((a, b) => {
      const am = a.ageBands.some((x) => bands.includes(x)) ? 1 : 0;
      const bm = b.ageBands.some((x) => bands.includes(x)) ? 1 : 0;
      return bm - am || b.bumpedAt.localeCompare(a.bumpedAt);
    });
  }, [data, submitted, bands]);

  if (error) return <ErrorView error={error} onRetry={reload} />;

  return (
    <View className="flex-1 bg-white">
      <View className="px-5 pt-1 pb-3">
        <View className="flex-row items-center gap-2 rounded-full bg-cream px-4">
          <Search size={18} color={colors.sub} strokeWidth={2} />
          <TextInput
            value={query}
            onChangeText={(t) => { setQuery(t); if (!t) setSubmitted(''); }}
            onSubmitEditing={() => setSubmitted(query)}
            returnKeyType="search"
            placeholder="상품명, 브랜드 검색 (예: 트립트랩)"
            placeholderTextColor={colors.sub}
            className="flex-1 py-3 font-pt text-[15px] text-ink"
          />
        </View>
      </View>
      <FlatList
        data={sorted}
        keyExtractor={(i) => i.id}
        renderItem={({ item }) => <ListingCard item={item} />}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={reload} tintColor={colors.coral} />}
        ListHeaderComponent={
          !submitted && child ? (
            // 홈에서 가장 눈에 띄는 한 곳: 우리 아이의 지금 월령
            <View className="mx-5 mb-2 gap-1 rounded-card bg-butter-soft px-5 py-5">
              <Text className="font-display text-[28px] leading-9 text-ink">
                {child.nickname}는 지금 {monthsLabel(months)}
              </Text>
              <Text className="text-[13px] text-sub">{bands.map(ageBandLabel).join(', ')}에 맞는 물건을 먼저 보여드려요</Text>
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          loading ? undefined : (
            <View className="mt-10 items-center gap-3">
              <Text className="text-center leading-[22px] text-sub">
                {submitted ? '아직 이 물건의 중고 매물이 없어요.\n다른 이름으로 찾거나 새 제품 가격을 비교해 보세요.' : '아직 등록된 물건이 없어요.\n첫 판매글을 올려보세요.'}
              </Text>
              {!!submitted && (
                <Pressable onPress={() => Linking.openURL(newPriceUrl(submitted))} className="rounded-full border border-line px-4 py-2">
                  <Text className="font-pt-semi text-[14px] text-coral-deep">새 제품 가격 보기</Text>
                </Pressable>
              )}
            </View>
          )
        }
      />
    </View>
  );
}
