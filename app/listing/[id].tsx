import { Stack, useLocalSearchParams } from 'expo-router';
import { ArrowUpToLine, ExternalLink, ShieldAlert } from 'lucide-react-native';
import { useState } from 'react';
import { Image, Linking, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Text } from '@/src/components/Text';

import { brand } from '@/constants/Colors';
import { ageBandLabel, categoryLabel, conditionOf } from '@/src/data/catalog';
import { bumpListing, bumpWaitMs, fetchListing } from '@/src/api/listings';
import { useAuth } from '@/src/lib/auth';
import { newPriceUrl } from '@/src/lib/newPrice';
import { ageSinceManufacture, isCarSeat, RECALL_CHECK_URL, yearMonthLabel } from '@/src/lib/safety';
import { colors } from '@/src/theme/tokens';
import { ErrorView, Loading } from '@/src/components/ui';
import { useAsync } from '@/src/lib/useAsync';
import { savingRate, timeAgo, won } from '@/src/lib/format';

export default function ListingDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { width } = useWindowDimensions();
  const { data: item, error, loading, reload } = useAsync(() => fetchListing(id), [id]);
  const { session } = useAuth();
  const [bumping, setBumping] = useState(false);
  const [bumpMsg, setBumpMsg] = useState<string | null>(null);
  if (loading) return <Loading />;
  if (error) return <ErrorView error={error} onRetry={reload} />;
  if (!item) return <Text style={{ padding: 20 }}>상품을 찾을 수 없어요</Text>;

  const cond = conditionOf(item.condition);
  const saving = savingRate(item.price, item.newPrice);
  const mine = session?.user.id === item.sellerId;
  const waitMs = bumpWaitMs(item.bumpedAt);
  const made = item.manufacturedOn ? ageSinceManufacture(item.manufacturedOn) : null;
  const bumped = new Date(item.bumpedAt).getTime() - new Date(item.createdAt).getTime() > 60_000;

  const bump = async () => {
    setBumping(true);
    setBumpMsg(null);
    try {
      await bumpListing(item.id);
      setBumpMsg('목록 맨 위로 올렸어요. 24시간 뒤에 다시 올릴 수 있어요.');
      reload();
    } catch (e) {
      setBumpMsg((e as Error).message);
    } finally {
      setBumping(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: brand.white }}>
      <Stack.Screen options={{ title: '' }} />
      <ScrollView>
        <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
          {(item.photos.length ? item.photos : [undefined]).map((uri, i) => (
            <Image key={i} source={uri ? { uri } : undefined} style={[styles.photo, { width }]} />
          ))}
        </ScrollView>
        <View style={styles.body}>
          <Text style={styles.meta}>{categoryLabel(item.categoryId)} · {item.region} · {timeAgo(item.createdAt)}{bumped ? ` · 끌올 ${timeAgo(item.bumpedAt)}` : ''}</Text>
          <Text style={styles.title}>{item.title}</Text>
          {item.hasReceipt && (
            <View style={styles.receipt}>
              <Text style={styles.receiptText}>🧾 구매 영수증 확인 · 판매자가 실제 구매 영수증을 보관하고 있어요</Text>
            </View>
          )}

          <View style={styles.specs}>
            <Spec k="상태" v={`${item.condition}급 · ${cond.label}`} color={cond.color} />
            <Spec k="사용 기간" v={`${item.usedMonths}개월`} />
            <Spec k="추천 월령" v={item.ageBands.map(ageBandLabel).join(', ')} />
            {item.brand && <Spec k="브랜드" v={item.brand} />}
            {item.modelName && <Spec k="모델명" v={item.modelName} />}
            {item.manufacturedOn && made && (
              <Spec k="제조연월" v={`${yearMonthLabel(item.manufacturedOn)} (제조 후 ${made.label})`} />
            )}
            {item.accidentHistory !== undefined && (
              <Spec
                k="사고·파손"
                v={item.accidentHistory ? '이력 있음 · 설명을 꼭 확인하세요' : '이력 없음 (판매자 확인)'}
                color={item.accidentHistory ? colors.coralDeep : undefined}
              />
            )}
          </View>

          <View style={styles.compare}>
            {saving !== null && item.newPrice && (
              <>
                <Text style={styles.meta}>판매자가 적은 신품가 {won(item.newPrice)}</Text>
                <Text style={styles.compareMain}>지금 사면 {won(item.newPrice - item.price)} 절약 ({saving}%)</Text>
              </>
            )}
            <Pressable onPress={() => Linking.openURL(newPriceUrl(item.title, item.brand))} style={styles.linkRow} hitSlop={6}>
              <Text style={styles.link}>새 제품 가격 보기</Text>
              <ExternalLink size={14} color={brand.primaryDark} strokeWidth={2} />
            </Pressable>
          </View>

          {item.safetySensitive && (
            <View style={styles.safety}>
              <View style={styles.linkRow}>
                <ShieldAlert size={16} color="#8A5300" strokeWidth={2.2} />
                <Text style={styles.safetyTitle}>안전 제품 확인</Text>
              </View>
              <Text style={styles.safetyText}>
                아장은 판매자가 적은 모델명·제조연월·사고 이력을 같은 형식으로 보여 드려요. 상태 등급은 안전성을 보증하지 않아요. 구매 전에 모델명으로 리콜 여부를 조회해 보세요.
              </Text>
              {isCarSeat(item.title) && (
                <Text style={styles.safetyText}>
                  카시트는 제조사가 정한 사용 기한이 있어요. 제품 라벨이나 설명서에서 기한을 확인하고, 사고를 겪은 카시트는 피하세요.
                </Text>
              )}
              <Pressable onPress={() => Linking.openURL(RECALL_CHECK_URL)} style={styles.recallButton}>
                <Text style={styles.recallText}>제품안전정보센터에서 리콜 조회</Text>
                <ExternalLink size={14} color="#8A5300" strokeWidth={2} />
              </Pressable>
            </View>
          )}

          <Text style={styles.desc}>{item.description}</Text>
          <Text style={styles.meta}>관심 {item.likes}</Text>
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <Text style={styles.price}>{won(item.price)}</Text>
        {mine ? (
          <Pressable
            style={[styles.button, styles.linkRow, (waitMs > 0 || bumping || item.status !== 'selling') && { opacity: 0.4 }]}
            disabled={waitMs > 0 || bumping || item.status !== 'selling'}
            onPress={bump}>
            <ArrowUpToLine size={16} color={brand.white} strokeWidth={2.4} />
            <Text style={styles.buttonText}>
              {bumping ? '올리는 중…' : waitMs > 0 ? `${Math.ceil(waitMs / 3_600_000)}시간 뒤 끌어올리기` : '무료로 끌어올리기'}
            </Text>
          </Pressable>
        ) : (
          <Pressable style={styles.button}>
            <Text style={styles.buttonText}>채팅하기</Text>
          </Pressable>
        )}
      </View>
      {bumpMsg && <Text style={styles.bumpMsg}>{bumpMsg}</Text>}
    </View>
  );
}

function Spec({ k, v, color }: { k: string; v: string; color?: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <Text style={[styles.meta, { width: 64 }]}>{k}</Text>
      <Text style={{ flex: 1, fontSize: 14, color: color ?? brand.ink, fontWeight: color ? '700' : '400' }}>{v}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  photo: { aspectRatio: 1, backgroundColor: brand.line },
  body: { padding: 16, gap: 12 },
  title: { fontSize: 20, fontWeight: '700', color: brand.ink },
  meta: { fontSize: 13, color: brand.sub },
  specs: { gap: 8, padding: 14, backgroundColor: brand.cream, borderRadius: 12 },
  compare: { gap: 2 },
  compareMain: { fontSize: 15, fontWeight: '700', color: brand.primaryDark },
  receipt: { backgroundColor: '#E8F6EF', borderRadius: 10, padding: 10 },
  receiptText: { fontSize: 13, color: '#1F6E4A', fontWeight: '600' },
  safety: { backgroundColor: '#FFF4E5', borderRadius: 10, padding: 12, gap: 8 },
  safetyText: { fontSize: 13, color: '#8A5300', lineHeight: 19 },
  safetyTitle: { fontSize: 14, fontWeight: '700', color: '#8A5300' },
  recallButton: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', borderWidth: 1, borderColor: '#E8C48A', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
  recallText: { fontSize: 13, fontWeight: '600', color: '#8A5300' },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  link: { fontSize: 14, fontWeight: '600', color: brand.primaryDark },
  bumpMsg: { fontSize: 13, color: brand.sub, textAlign: 'center', paddingBottom: 10 },
  desc: { fontSize: 15, lineHeight: 23, color: brand.ink },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, borderTopWidth: 1, borderColor: brand.line },
  price: { fontSize: 19, fontWeight: '700', color: brand.ink },
  button: { backgroundColor: brand.primary, borderRadius: 10, paddingHorizontal: 22, paddingVertical: 12 },
  buttonText: { color: brand.white, fontWeight: '700', fontSize: 15 },
});
