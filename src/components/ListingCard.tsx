import { Link } from 'expo-router';
import { Image } from 'expo-image';
import { ReceiptText, ShieldAlert } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/src/components/Text';

import { brand } from '@/constants/Colors';
import { PressableScale } from '@/src/components/PressableScale';
import { colors, radius } from '@/src/theme/tokens';
import { conditionOf } from '../data/catalog';
import { savingRate, timeAgo, won } from '../lib/format';
import { ageSinceManufacture } from '../lib/safety';
import type { Listing } from '../types';

const STATUS_LABEL = { selling: null, reserved: '예약중', sold: '거래완료' } as const;

export function ListingCard({ item }: { item: Listing }) {
  const cond = conditionOf(item.condition);
  const saving = savingRate(item.price, item.newPrice);
  const status = STATUS_LABEL[item.status];
  const bumped = new Date(item.bumpedAt).getTime() - new Date(item.createdAt).getTime() > 60_000;

  return (
    <Link href={{ pathname: '/listing/[id]', params: { id: item.id } }} asChild>
      <PressableScale style={styles.card}>
        <Image source={item.photos[0]} style={styles.photo} contentFit="cover" transition={200} />
        <View style={styles.body}>
          <Text style={styles.title} numberOfLines={2}>
            {item.title}
          </Text>
          <Text style={styles.meta}>
            {item.region} · {bumped ? `끌올 ${timeAgo(item.bumpedAt)}` : timeAgo(item.createdAt)}
          </Text>
          <View style={styles.row}>
            <View style={[styles.badge, { backgroundColor: cond.color }]}>
              <Text style={styles.badgeText}>{item.condition}급</Text>
            </View>
            <Text style={styles.meta}>{item.usedMonths}개월 사용</Text>
            {item.hasReceipt && (
              <View style={styles.receiptRow}>
                <ReceiptText size={12} color={colors.mint} strokeWidth={2.2} />
                <Text style={styles.receipt}>영수증 확인</Text>
              </View>
            )}
            {item.safetySensitive && item.manufacturedOn && (
              <View style={styles.receiptRow}>
                <ShieldAlert size={12} color={colors.coralDeep} strokeWidth={2.2} />
                <Text style={styles.made}>제조 {ageSinceManufacture(item.manufacturedOn).label}</Text>
              </View>
            )}
          </View>
          <View style={styles.row}>
            {status && (
              <View style={[styles.badge, { backgroundColor: brand.ink }]}>
                <Text style={styles.badgeText}>{status}</Text>
              </View>
            )}
            <Text style={styles.price}>{won(item.price)}</Text>
            {saving !== null && <Text style={styles.saving}>신품 대비 {saving}%↓</Text>}
          </View>
        </View>
      </PressableScale>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', padding: 14, gap: 12, borderBottomWidth: 1, borderColor: brand.line, backgroundColor: brand.white },
  photo: { width: 104, height: 104, borderRadius: radius.field, backgroundColor: brand.line },
  body: { flex: 1, gap: 4 },
  title: { fontSize: 15, color: brand.ink, fontWeight: '500' },
  meta: { fontSize: 12, color: brand.sub },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  badge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: radius.badge },
  receiptRow: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  badgeText: { color: brand.white, fontSize: 11, fontWeight: '700' },
  receipt: { fontSize: 11, color: colors.mint, fontWeight: '600' },
  made: { fontSize: 11, color: colors.coralDeep, fontWeight: '600' },
  price: { fontSize: 16, fontWeight: '700', color: brand.ink },
  saving: { fontSize: 12, color: brand.primaryDark, fontWeight: '600' },
});
