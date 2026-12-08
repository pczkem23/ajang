import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Text } from '@/src/components/Text';

import { brand } from '@/constants/Colors';
import { draftListingFromPhotos } from '@/src/api/ai';
import { createListing } from '@/src/api/listings';
import { fetchOwnedItem } from '@/src/api/ownedItems';
import { monthsBetween } from '@/src/lib/upload';
import type { OwnedItem } from '@/src/types';
import { Chip } from '@/src/components/Chip';
import { useAuth } from '@/src/lib/auth';
import { AGE_BANDS, CATEGORIES, CONDITIONS } from '@/src/data/catalog';
import type { AgeBandId, CategoryId, ConditionGrade } from '@/src/types';
import { looksSafetySensitive, parseYearMonth, SAFETY_CATEGORIES } from '@/src/lib/safety';

const MAX_PHOTOS = 10;

export default function SellScreen() {
  const { session, profile } = useAuth();
  const router = useRouter();
  const [photos, setPhotos] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { itemId } = useLocalSearchParams<{ itemId?: string }>();
  const [fromItem, setFromItem] = useState<OwnedItem | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CategoryId | null>(null);
  const [ages, setAges] = useState<AgeBandId[]>([]);
  const [condition, setCondition] = useState<ConditionGrade | null>(null);
  const [usedMonths, setUsedMonths] = useState('');
  const [price, setPrice] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [description, setDescription] = useState('');
  const [brandName, setBrandName] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiNote, setAiNote] = useState<string | null>(null);
  // 안전 제품 표준 정보 (카시트·유모차·아기침대 등)
  const [safetyOverride, setSafetyOverride] = useState<boolean | null>(null);
  const [modelName, setModelName] = useState('');
  const [madeYm, setMadeYm] = useState('');
  const [accident, setAccident] = useState<boolean | null>(null);

  // 우리 집 육아용품에서 넘어오면 구매 기록으로 판매글 자동 채우기
  useEffect(() => {
    if (!itemId) return;
    fetchOwnedItem(itemId).then((it) => {
      if (!it) return;
      setFromItem(it);
      setTitle(it.title);
      setCategory(it.categoryId);
      if (it.purchasePrice != null) setNewPrice(String(it.purchasePrice));
      if (it.purchasedOn) setUsedMonths(String(monthsBetween(it.purchasedOn)));
      if (it.photoUrl) setPhotos([it.photoUrl]);
      const lines = [
        it.store && `· 구매처: ${it.store}`,
        it.purchasedOn && `· 구매일: ${it.purchasedOn}`,
        it.receiptPath && '· 구매 영수증 보관 중',
        it.memo && `· ${it.memo}`,
      ].filter(Boolean);
      setDescription(lines.join('\n'));
    });
  }, [itemId]);

  const toggleAge = (id: AgeBandId) => setAges((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const safetyAsked = !!category && SAFETY_CATEGORIES.includes(category);
  const isSafety = safetyAsked && (safetyOverride ?? looksSafetySensitive(title, category));
  const madeOn = parseYearMonth(madeYm);
  const safetyDone = !isSafety || !!(modelName.trim() && madeOn && accident !== null);
  const canSubmit = !!(title && category && ages.length && condition && price && photos.length && safetyDone);

  const pickPhotos = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: MAX_PHOTOS - photos.length,
      quality: 0.7,
    });
    if (!res.canceled) setPhotos((p) => [...p, ...res.assets.map((a) => a.uri)].slice(0, MAX_PHOTOS));
  };

  const reset = () => {
    setPhotos([]); setTitle(''); setCategory(null); setAges([]); setCondition(null);
    setUsedMonths(''); setPrice(''); setNewPrice(''); setDescription(''); setFromItem(null);
    setBrandName(''); setAiNote(null);
    setSafetyOverride(null); setModelName(''); setMadeYm(''); setAccident(null);
    router.setParams({ itemId: undefined });
  };

  // 사진으로 AI 자동 작성 (Liner Router API, 서버 함수 경유)
  const runAi = async () => {
    if (!photos.length || aiBusy) return;
    setAiBusy(true);
    setError(null);
    try {
      const d = await draftListingFromPhotos(photos, title.trim() || undefined);
      if (d.title) setTitle(d.title);
      if (d.brand) setBrandName(d.brand);
      if (d.categoryId) setCategory(d.categoryId);
      if (d.ageBands.length) setAges(d.ageBands);
      if (d.condition) setCondition(d.condition);
      if (d.description) setDescription(fromItem && description ? `${d.description}\n${description}` : d.description);
      setAiNote(
        [
          'AI가 사진을 보고 채웠어요. 등록 전에 꼭 확인하고 고쳐 주세요.',
          d.conditionReason && `상태 판단: ${d.conditionReason}`,
          d.safetyNote && `⚠️ ${d.safetyNote}`,
        ].filter(Boolean).join('\n'),
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setAiBusy(false);
    }
  };

  // 입력값 기반 설명 템플릿
  const fillTemplate = () => {
    const cond = CONDITIONS.find((c) => c.grade === condition);
    setDescription(
      `· 사용 기간: ${usedMonths || '?'}개월\n· 상태: ${condition ?? '?'}급 (${cond?.label ?? ''})\n· 구성품: \n· 하자/흠집: \n· 거래 방법: 직거래 / 택배`,
    );
  };

  const submit = async () => {
    if (!session || !canSubmit) return;
    setBusy(true);
    setError(null);
    try {
      const id = await createListing(session.user.id, {
        title: title.trim(),
        brand: fromItem?.brand ?? (brandName.trim() || undefined),
        ownedItemId: fromItem?.id,
        hasReceipt: !!fromItem?.receiptPath,
        categoryId: category!,
        ageBands: ages,
        condition: condition!,
        usedMonths: Number(usedMonths) || 0,
        price: Number(price),
        newPrice: newPrice ? Number(newPrice) : undefined,
        description: description.trim(),
        region: profile?.region ?? '',
        safetySensitive: isSafety,
        safety: isSafety ? { modelName: modelName.trim(), manufacturedOn: madeOn!, accidentHistory: accident! } : undefined,
        photoUris: photos,
      });
      reset();
      router.push({ pathname: '/listing/[id]', params: { id } });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, gap: 14 }}>
      {fromItem && (
        <View style={styles.fromItem}>
          <Text style={styles.fromItemText}>
            🧾 "{fromItem.title}" 구매 기록으로 채웠어요.{fromItem.receiptPath ? ' 영수증이 있어 "구매 영수증 확인" 배지가 붙어요.' : ''} 상태와 판매가만 정해 주세요.
          </Text>
        </View>
      )}
      <Pressable style={styles.photoBox} onPress={pickPhotos} disabled={photos.length >= MAX_PHOTOS}>
        <Text style={styles.photoText}>📷 사진 추가 ({photos.length}/{MAX_PHOTOS})</Text>
        <Text style={styles.hint}>제품 라벨·사용감이 보이는 사진을 꼭 넣어주세요</Text>
      </Pressable>
      {photos.length > 0 && (
        <ScrollView horizontal contentContainerStyle={{ gap: 8 }}>
          {photos.map((uri, i) => (
            <Pressable key={uri + i} onPress={() => setPhotos((p) => p.filter((_, j) => j !== i))}>
              <Image source={{ uri }} style={styles.thumb} />
              <Text style={styles.remove}>✕</Text>
            </Pressable>
          ))}
        </ScrollView>
      )}
      {photos.length > 0 && (
        <Pressable onPress={runAi} disabled={aiBusy} style={[styles.aiButton, aiBusy && { opacity: 0.5 }]}>
          <Text style={styles.aiButtonText}>{aiBusy ? '✨ AI가 사진을 보는 중…' : '✨ 사진으로 AI 자동 작성'}</Text>
        </Pressable>
      )}
      {aiNote && (
        <View style={styles.aiNote}>
          <Text style={styles.aiNoteText}>{aiNote}</Text>
        </View>
      )}

      <Field label="상품명">
        <TextInput style={styles.input} value={title} onChangeText={setTitle} placeholder="예: 스토케 트립트랩" />
      </Field>

      <Field label="카테고리">
        <View style={styles.wrap}>
          {CATEGORIES.map((c) => (
            <Chip key={c.id} label={c.label} selected={category === c.id} onPress={() => setCategory(c.id)} />
          ))}
        </View>
      </Field>

      {safetyAsked && (
        <View style={styles.safety}>
          <Text style={styles.safetyTitle}>카시트·유모차·아기침대·아기띠 같은 안전 제품인가요?</Text>
          <View style={styles.wrap}>
            <Chip label="네, 안전 제품이에요" selected={isSafety} onPress={() => setSafetyOverride(true)} />
            <Chip label="아니에요" selected={!isSafety} onPress={() => setSafetyOverride(false)} />
          </View>
          {isSafety && (
            <View style={{ gap: 10 }}>
              <Text style={styles.safetyText}>
                구매하는 부모님이 리콜·사용 기한을 확인할 수 있도록 제품 라벨에 적힌 정보를 그대로 적어 주세요. 모든 안전 제품 글에 같은 형식으로 보여요.
              </Text>
              <Field label="모델명 (라벨에 적힌 그대로)">
                <TextInput style={styles.input} value={modelName} onChangeText={setModelName} placeholder="예: 다이치 브이가드 ISOFIX" />
              </Field>
              <Field label="제조연월">
                <TextInput
                  style={styles.input}
                  value={madeYm}
                  onChangeText={setMadeYm}
                  keyboardType="numbers-and-punctuation"
                  placeholder="예: 2023-04"
                  maxLength={7}
                />
                {!!madeYm && !madeOn && <Text style={styles.errorHint}>2023-04 처럼 연도-월로 적어 주세요</Text>}
              </Field>
              <Field label="사고·파손 이력">
                <View style={styles.wrap}>
                  <Chip label="없어요" selected={accident === false} onPress={() => setAccident(false)} />
                  <Chip label="있어요" selected={accident === true} onPress={() => setAccident(true)} />
                </View>
                {accident === true && (
                  <Text style={styles.errorHint}>
                    카시트는 사고를 겪으면 겉으로 멀쩡해도 교체를 권하는 제조사가 많아요. 설명에 어떤 일이 있었는지 꼭 적어 주세요.
                  </Text>
                )}
              </Field>
            </View>
          )}
        </View>
      )}

      <Field label="사용 월령 (복수 선택)">
        <View style={styles.wrap}>
          {AGE_BANDS.map((a) => (
            <Chip key={a.id} label={a.label} selected={ages.includes(a.id)} onPress={() => toggleAge(a.id)} />
          ))}
        </View>
      </Field>

      <Field label="상품 상태">
        <View style={styles.wrap}>
          {CONDITIONS.map((c) => (
            <Chip key={c.grade} label={`${c.grade}급 · ${c.label}`} selected={condition === c.grade} onPress={() => setCondition(c.grade)} />
          ))}
        </View>
      </Field>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Field label="사용 기간(개월)" flex>
          <TextInput style={styles.input} value={usedMonths} onChangeText={setUsedMonths} keyboardType="number-pad" placeholder="8" />
        </Field>
        <Field label="판매가(원)" flex>
          <TextInput style={styles.input} value={price} onChangeText={setPrice} keyboardType="number-pad" placeholder="150000" />
        </Field>
      </View>
      <Field label="신품가(원, 선택) — 절약률로 보여드려요">
        <TextInput style={styles.input} value={newPrice} onChangeText={setNewPrice} keyboardType="number-pad" placeholder="459000" />
      </Field>

      <Field label="설명">
        <Pressable onPress={fillTemplate}>
          <Text style={styles.link}>✨ 설명 템플릿 채우기</Text>
        </Pressable>
        <TextInput
          style={[styles.input, { minHeight: 120, textAlignVertical: 'top' }]}
          value={description}
          onChangeText={setDescription}
          multiline
          placeholder="구성품, 하자, 거래 방법을 적어주세요"
        />
      </Field>

      {isSafety && !safetyDone && <Text style={styles.errorHint}>안전 제품 정보(모델명·제조연월·사고 이력)를 채워야 등록할 수 있어요</Text>}
      {error && <Text style={{ color: brand.primaryDark }}>{error}</Text>}
      <Pressable disabled={!canSubmit || busy} onPress={submit} style={[styles.button, (!canSubmit || busy) && { opacity: 0.4 }]}>
        <Text style={styles.buttonText}>{busy ? '등록 중…' : '등록하기'}</Text>
      </Pressable>
    </ScrollView>
  );
}

function Field({ label, children, flex }: { label: string; children: React.ReactNode; flex?: boolean }) {
  return (
    <View style={[{ gap: 6 }, flex && { flex: 1 }]}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: brand.white },
  photoBox: { borderWidth: 1, borderStyle: 'dashed', borderColor: brand.primary, borderRadius: 12, padding: 20, alignItems: 'center', gap: 4, backgroundColor: brand.cream },
  photoText: { fontSize: 15, fontWeight: '600', color: brand.primaryDark },
  hint: { fontSize: 12, color: brand.sub },
  thumb: { width: 72, height: 72, borderRadius: 8, backgroundColor: brand.line },
  remove: { position: 'absolute', top: 2, right: 6, color: brand.white, fontWeight: '700', textShadowColor: '#0008', textShadowRadius: 3 },
  label: { fontSize: 13, fontWeight: '600', color: brand.ink },
  input: { backgroundColor: brand.white, borderWidth: 1, borderColor: brand.line, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, color: brand.ink },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  fromItem: { backgroundColor: '#E8F6EF', borderRadius: 10, padding: 12 },
  fromItemText: { fontSize: 13, color: '#1F6E4A', lineHeight: 19 },
  safety: { backgroundColor: '#FFF4E5', borderRadius: 10, padding: 12, gap: 10 },
  safetyText: { fontSize: 13, color: '#8A5300', lineHeight: 19 },
  safetyTitle: { fontSize: 14, fontWeight: '700', color: '#8A5300' },
  errorHint: { fontSize: 12, color: brand.primaryDark, lineHeight: 17 },
  aiButton: { backgroundColor: brand.primaryDark, borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  aiButtonText: { color: brand.white, fontSize: 15, fontWeight: '700' },
  aiNote: { backgroundColor: '#EEF2FF', borderRadius: 10, padding: 12 },
  aiNoteText: { fontSize: 13, color: '#3730A3', lineHeight: 19 },
  link: { color: brand.primaryDark, fontSize: 13, fontWeight: '600' },
  button: { backgroundColor: brand.primary, borderRadius: 12, paddingVertical: 15, alignItems: 'center', marginTop: 6 },
  buttonText: { color: brand.white, fontSize: 16, fontWeight: '700' },
});
