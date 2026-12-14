import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Modal,
  Image,
  Alert,
  Linking,
  PanResponder,
  StatusBar,
  Platform,
  SafeAreaView,
  StyleSheet,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

const STORAGE_KEY = 'ouailmommy_v1';
const PREVIEW_H = 210;

const CATEGORIES = [
  { id: 'dream', label: 'احلامي السانشارلية', emoji: '💖' },
  { id: 'daily', label: 'احلامي اليومية', emoji: '🌈' },
  { id: 'eye', label: 'احلامي الاوفتالمولوجية', emoji: '👁️' },
];

const COLORS = [
  '#FFD6E8', '#FFE8B8', '#D6F5E3', '#D6E8FF',
  '#E8D6FF', '#FFF3A8', '#FFD9C7', '#CFF3F3',
];

const SHAPES = [
  { id: 'soft', label: 'ناعمة', style: { borderRadius: 26 } },
  { id: 'bubble', label: 'فقاعة', style: { borderRadius: 90 } },
  {
    id: 'leaf',
    label: 'ورقة',
    style: {
      borderTopLeftRadius: 70, borderBottomRightRadius: 70,
      borderTopRightRadius: 10, borderBottomLeftRadius: 10,
    },
  },
  {
    id: 'cloud',
    label: 'سحابة',
    style: {
      borderTopLeftRadius: 80, borderTopRightRadius: 30,
      borderBottomLeftRadius: 30, borderBottomRightRadius: 80,
    },
  },
  { id: 'square', label: 'مربعة', style: { borderRadius: 6 } },
];

const FRAMES = [
  { id: 'none', label: 'بدون' },
  { id: 'solid', label: 'خط' },
  { id: 'dashed', label: 'متقطع' },
  { id: 'dotted', label: 'نقاط' },
  { id: 'flowers', label: '🌸 ازهار' },
  { id: 'stars', label: '⭐ نجوم' },
  { id: 'hearts', label: '💖 قلوب' },
];

const CUTE_STICKERS = [
  '🐻', '🧸', '🐰', '🐇', '🐼', '🐨', '🐱', '🐶',
  '🦊', '🐥', '🦄', '🐑', '🐸', '🦋', '🐞', '🐝',
  '🎀', '💖', '🌸', '⭐', '🌈', '☁️', '🍓', '🍭',
];

const FRAME_EMOJI = { flowers: '🌸', stars: '⭐', hearts: '💖' };

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// \u00A0 (non-breaking space) keeps "1 400" as one number inside right-to-left text,
// and \u200F makes sure the currency sits on the correct side.
const fmt = (n) =>
  '\u200F' +
  String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0') +
  '\u00A0دج';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const emptyNote = (type) => ({
  id: uid(),
  type,
  title: '',
  body: '',
  link: '',
  price: '',
  included: true,
  color: COLORS[0],
  shape: 'soft',
  frame: 'none',
  stickers: [],
});

/* ------------------------------------------------------------------ */
/*  Draggable sticker                                                  */
/* ------------------------------------------------------------------ */

function Sticker({ s, w, h, editable, selected, onSelect, onMove, onDragState }) {
  const [drag, setDrag] = useState({ dx: 0, dy: 0 });
  const latest = useRef({});
  latest.current = { s, w, h, onSelect, onMove, onDragState };

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        latest.current.onSelect && latest.current.onSelect(latest.current.s.id);
        latest.current.onDragState && latest.current.onDragState(true);
      },
      onPanResponderMove: (_, g) => setDrag({ dx: g.dx, dy: g.dy }),
      onPanResponderRelease: (_, g) => {
        const { s: cs, w: cw, h: ch, onMove: move, onDragState: ds } = latest.current;
        const size = cs.size * cw;
        const x = clamp((cs.x * cw + g.dx) / cw, -0.05, 1 - size / cw + 0.05);
        const y = clamp((cs.y * ch + g.dy) / ch, -0.05, 1 - size / ch + 0.05);
        move && move(cs.id, x, y);
        setDrag({ dx: 0, dy: 0 });
        ds && ds(false);
      },
      onPanResponderTerminate: () => {
        setDrag({ dx: 0, dy: 0 });
        latest.current.onDragState && latest.current.onDragState(false);
      },
    })
  ).current;

  const size = s.size * w;
  const common = {
    position: 'absolute',
    left: s.x * w + drag.dx,
    top: s.y * h + drag.dy,
    width: size,
    height: size,
  };

  const img = s.emoji ? (
    <View
      style={[
        { flex: 1, alignItems: 'center', justifyContent: 'center' },
        selected && editable && { borderWidth: 2, borderColor: '#FF5FA2', borderRadius: 14, borderStyle: 'dashed' },
      ]}
    >
      <Text style={{ fontSize: size * 0.78, lineHeight: size * 0.95, includeFontPadding: false }}>
        {s.emoji}
      </Text>
    </View>
  ) : (
    <Image
      source={{ uri: s.uri }}
      style={[
        styles.stickerImg,
        selected && editable && { borderColor: '#FF5FA2' },
      ]}
    />
  );

  if (!editable) {
    return <View pointerEvents="none" style={common}>{img}</View>;
  }
  return (
    <View style={common} {...responder.panHandlers}>
      {img}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/*  The note "canvas" (shape + frame + text + stickers)                */
/* ------------------------------------------------------------------ */

function NoteCanvas({
  note, editable, selectedId, onSelect, onMoveSticker, onDragState,
}) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const shape = SHAPES.find((x) => x.id === note.shape) || SHAPES[0];
  const emoji = FRAME_EMOJI[note.frame];

  const frameStyle =
    note.frame === 'solid'
      ? { borderWidth: 4, borderColor: '#FF7FB5', borderStyle: 'solid' }
      : note.frame === 'dashed'
      ? { borderWidth: 4, borderColor: '#B58CFF', borderStyle: 'dashed' }
      : note.frame === 'dotted'
      ? { borderWidth: 5, borderColor: '#5CC8B4', borderStyle: 'dotted' }
      : emoji
      ? { borderWidth: 2, borderColor: 'rgba(0,0,0,0.05)' }
      : { borderWidth: 2, borderColor: 'rgba(0,0,0,0.05)' };

  const pad = note.shape === 'bubble' ? 30 : 16;

  return (
    <View
      onLayout={(e) =>
        setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })
      }
      style={[
        styles.canvas,
        { backgroundColor: note.color, height: PREVIEW_H },
        shape.style,
        frameStyle,
      ]}
    >
      {emoji ? (
        <>
          <Text style={styles.emojiRow} numberOfLines={1}>
            {(emoji + ' ').repeat(14)}
          </Text>
          <Text style={[styles.emojiRow, { top: undefined, bottom: 4 }]} numberOfLines={1}>
            {(emoji + ' ').repeat(14)}
          </Text>
        </>
      ) : null}

      <View style={{ flex: 1, padding: pad, paddingTop: emoji ? 30 : pad }}>
        {note.title ? (
          <Text style={styles.canvasTitle} numberOfLines={2}>
            {note.title}
          </Text>
        ) : (
          <Text style={[styles.canvasTitle, { opacity: 0.35 }]}>العنوان…</Text>
        )}

        {note.type === 'dream' && (note.price !== '' || note.link) ? (
          <View style={{ marginTop: 4 }}>
            {note.price !== '' && (
              <Text style={styles.canvasPrice}>💰 {fmt(note.price)}</Text>
            )}
            {note.link ? (
              <Text
                style={styles.canvasLink}
                numberOfLines={1}
                onPress={() => !editable && openLink(note.link)}
              >
                🔗 {note.link}
              </Text>
            ) : null}
          </View>
        ) : null}

        {note.body ? (
          <Text style={styles.canvasBody} numberOfLines={note.type === 'dream' ? 3 : 6}>
            {note.body}
          </Text>
        ) : null}
      </View>

      {size.w > 0 &&
        note.stickers.map((s) => (
          <Sticker
            key={s.id}
            s={s}
            w={size.w}
            h={size.h}
            editable={editable}
            selected={selectedId === s.id}
            onSelect={onSelect}
            onMove={onMoveSticker}
            onDragState={onDragState}
          />
        ))}
    </View>
  );
}

function openLink(raw) {
  let url = raw.trim();
  if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
  Linking.openURL(url).catch(() => Alert.alert('تعذر فتح الرابط'));
}

/* ------------------------------------------------------------------ */
/*  Editor                                                             */
/* ------------------------------------------------------------------ */

function Editor({ initial, onSave, onCancel }) {
  const [note, setNote] = useState(initial);
  const [selected, setSelected] = useState(null);
  const [scrollOn, setScrollOn] = useState(true);

  const set = (patch) => setNote((n) => ({ ...n, ...patch }));

  const addSticker = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('محتاجة إذن الصور لإضافة الملصقات 📷');
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({ quality: 1 });
      if (res.canceled || !res.assets || !res.assets.length) return;
      const small = await ImageManipulator.manipulateAsync(
        res.assets[0].uri,
        [{ resize: { width: 300 } }],
        {
          compress: 0.7,
          format: ImageManipulator.SaveFormat.JPEG,
          base64: true,
        }
      );
      const sticker = {
        id: uid(),
        uri: 'data:image/jpeg;base64,' + small.base64,
        x: 0.35,
        y: 0.3,
        size: 0.28,
      };
      setNote((n) => ({ ...n, stickers: [...n.stickers, sticker] }));
      setSelected(sticker.id);
    } catch (e) {
      Alert.alert('حدث خطأ أثناء إضافة الصورة');
    }
  };

  const addEmojiSticker = (emoji) => {
    const sticker = {
      id: uid(),
      emoji,
      x: 0.1 + Math.random() * 0.5,
      y: 0.15 + Math.random() * 0.3,
      size: 0.24,
    };
    setNote((n) => ({ ...n, stickers: [...n.stickers, sticker] }));
    setSelected(sticker.id);
  };

  const moveSticker = (id, x, y) =>
    setNote((n) => ({
      ...n,
      stickers: n.stickers.map((s) => (s.id === id ? { ...s, x, y } : s)),
    }));

  const resizeSelected = (delta) =>
    setNote((n) => ({
      ...n,
      stickers: n.stickers.map((s) =>
        s.id === selected ? { ...s, size: clamp(s.size + delta, 0.1, 0.7) } : s
      ),
    }));

  const removeSelected = () => {
    setNote((n) => ({ ...n, stickers: n.stickers.filter((s) => s.id !== selected) }));
    setSelected(null);
  };

  const save = () => {
    if (!note.title.trim() && !note.body.trim()) {
      Alert.alert('اكتبي شيئاً أولاً ✏️');
      return;
    }
    onSave(note);
  };

  const isDream = note.type === 'dream';

  return (
    <Modal visible animationType="slide" onRequestClose={onCancel}>
      <SafeAreaView style={styles.editorWrap}>
        <ScrollView
          scrollEnabled={scrollOn}
          contentContainerStyle={{ padding: 16, paddingBottom: 60 }}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.editorHeader}>
            {CATEGORIES.find((c) => c.id === note.type).emoji} ملاحظة جديدة
          </Text>

          <Text style={styles.label}>العنوان</Text>
          <TextInput
            style={styles.input}
            value={note.title}
            onChangeText={(t) => set({ title: t })}
            placeholder={isDream ? 'مثلاً: ساعة يد ⌚' : 'العنوان'}
            placeholderTextColor="#C9A5B8"
            textAlign="right"
          />

          {isDream && (
            <>
              <Text style={styles.label}>السعر (دج)</Text>
              <TextInput
                style={styles.input}
                value={String(note.price)}
                onChangeText={(t) => set({ price: t.replace(/[^0-9.]/g, '') })}
                placeholder="0"
                placeholderTextColor="#C9A5B8"
                keyboardType="numeric"
                textAlign="right"
              />

              <Text style={styles.label}>رابط المنتج</Text>
              <TextInput
                style={[styles.input, { textAlign: 'left' }]}
                value={note.link}
                onChangeText={(t) => set({ link: t })}
                placeholder="https://..."
                placeholderTextColor="#C9A5B8"
                autoCapitalize="none"
                keyboardType="url"
              />

              <TouchableOpacity
                style={styles.checkRow}
                onPress={() => set({ included: !note.included })}
              >
                <Text style={styles.checkText}>احسبيه ضمن مجموع الادخار</Text>
                <Text style={{ fontSize: 24 }}>{note.included ? '✅' : '⬜'}</Text>
              </TouchableOpacity>
            </>
          )}

          <Text style={styles.label}>الملاحظة</Text>
          <TextInput
            style={[styles.input, { height: 110, textAlignVertical: 'top' }]}
            value={note.body}
            onChangeText={(t) => set({ body: t })}
            placeholder="اكتبي هنا…"
            placeholderTextColor="#C9A5B8"
            multiline
            textAlign="right"
          />

          <Text style={styles.label}>اللون 🎨</Text>
          <View style={styles.chipsRow}>
            {COLORS.map((c) => (
              <TouchableOpacity
                key={c}
                onPress={() => set({ color: c })}
                style={[
                  styles.colorDot,
                  { backgroundColor: c },
                  note.color === c && styles.colorDotOn,
                ]}
              />
            ))}
          </View>

          <Text style={styles.label}>الشكل 🔷</Text>
          <View style={styles.chipsRow}>
            {SHAPES.map((s) => (
              <TouchableOpacity
                key={s.id}
                onPress={() => set({ shape: s.id })}
                style={[styles.chip, note.shape === s.id && styles.chipOn]}
              >
                <Text style={styles.chipText}>{s.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>الإطار 🖼️</Text>
          <View style={styles.chipsRow}>
            {FRAMES.map((f) => (
              <TouchableOpacity
                key={f.id}
                onPress={() => set({ frame: f.id })}
                style={[styles.chip, note.frame === f.id && styles.chipOn]}
              >
                <Text style={styles.chipText}>{f.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>الملصقات 🌟</Text>
          <TouchableOpacity style={styles.stickerBtn} onPress={addSticker}>
            <Text style={styles.stickerBtnText}>📷 أضيفي صورة من المعرض</Text>
          </TouchableOpacity>
          <Text style={[styles.label, { marginTop: 10 }]}>ملصقات لطيفة 🐻🐰</Text>
          <View style={styles.chipsRow}>
            {CUTE_STICKERS.map((e) => (
              <TouchableOpacity
                key={e}
                style={styles.emojiBtn}
                onPress={() => addEmojiSticker(e)}
              >
                <Text style={{ fontSize: 28 }}>{e}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.hint}>اسحبي الملصق بإصبعك لتحريكه داخل الملاحظة</Text>

          <NoteCanvas
            note={note}
            editable
            selectedId={selected}
            onSelect={setSelected}
            onMoveSticker={moveSticker}
            onDragState={(d) => setScrollOn(!d)}
          />

          {selected && note.stickers.some((s) => s.id === selected) ? (
            <View style={styles.stickerTools}>
              <TouchableOpacity style={styles.toolBtn} onPress={() => resizeSelected(0.05)}>
                <Text style={styles.toolText}>➕ أكبر</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.toolBtn} onPress={() => resizeSelected(-0.05)}>
                <Text style={styles.toolText}>➖ أصغر</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.toolBtn, { backgroundColor: '#FFD0D0' }]}
                onPress={removeSelected}
              >
                <Text style={styles.toolText}>🗑️ حذف الملصق</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          <View style={styles.btnRow}>
            <TouchableOpacity style={[styles.bigBtn, styles.cancelBtn]} onPress={onCancel}>
              <Text style={styles.bigBtnText}>إلغاء</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.bigBtn, styles.saveBtn]} onPress={save}>
              <Text style={styles.bigBtnText}>💾 حفظ</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/*  Savings summary                                                    */
/* ------------------------------------------------------------------ */

function Summary({ notes, months, setMonths }) {
  const items = notes.filter((n) => n.included && Number(n.price) > 0);
  const total = items.reduce((sum, n) => sum + Number(n.price), 0);
  const monthly = months > 0 ? Math.ceil(total / months) : 0;

  return (
    <View style={styles.summary}>
      <Text style={styles.summaryTitle}>🧮 حساب الادخار</Text>
      <View style={styles.sumRow}>
        <Text style={styles.sumValue}>{fmt(total)}</Text>
        <Text style={styles.sumLabel}>مجموع أحلامي ({items.length}):</Text>
      </View>

      <View style={styles.sumRow}>
        <View style={styles.stepper}>
          <TouchableOpacity
            style={styles.stepBtn}
            onPress={() => setMonths(clamp(months - 1, 1, 240))}
          >
            <Text style={styles.stepText}>−</Text>
          </TouchableOpacity>
          <Text style={styles.stepValue}>{months}</Text>
          <TouchableOpacity
            style={styles.stepBtn}
            onPress={() => setMonths(clamp(months + 1, 1, 240))}
          >
            <Text style={styles.stepText}>+</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.sumLabel}>أريد تحقيقها خلال (شهر):</Text>
      </View>

      <View style={styles.monthlyBox}>
        <Text style={styles.monthlyLabel}>يجب أن أدّخر كل شهر 🐷</Text>
        <Text style={styles.monthlyValue}>{fmt(monthly)}</Text>
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/*  App                                                                */
/* ------------------------------------------------------------------ */

export default function App() {
  const [notes, setNotes] = useState([]);
  const [months, setMonths] = useState(12);
  const [tab, setTab] = useState('dream');
  const [editing, setEditing] = useState(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const data = JSON.parse(raw);
          setNotes(data.notes || []);
          setMonths(data.months || 12);
        }
      } catch (e) {}
      setLoaded(true);
    })();
  }, []);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ notes, months })).catch(() => {
      Alert.alert('تعذر الحفظ — قد تكون الذاكرة ممتلئة بالصور');
    });
  }, [notes, months, loaded]);

  const saveNote = (note) => {
    setNotes((all) => {
      const exists = all.some((n) => n.id === note.id);
      return exists ? all.map((n) => (n.id === note.id ? note : n)) : [note, ...all];
    });
    setEditing(null);
  };

  const deleteNote = (note) =>
    Alert.alert('حذف الملاحظة', 'هل أنتِ متأكدة؟ 🥺', [
      { text: 'لا', style: 'cancel' },
      {
        text: 'نعم، احذفي',
        style: 'destructive',
        onPress: () => setNotes((all) => all.filter((n) => n.id !== note.id)),
      },
    ]);

  const current = CATEGORIES.find((c) => c.id === tab);
  const list = notes.filter((n) => n.type === tab);

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFE3F0" />

      <View style={styles.header}>
        <Text style={styles.appName}>🎀 OuailMommy 🎀</Text>
      </View>

      <View style={styles.tabs}>
        {CATEGORIES.map((c) => (
          <TouchableOpacity
            key={c.id}
            style={[styles.tab, tab === c.id && styles.tabOn]}
            onPress={() => setTab(c.id)}
          >
            <Text style={styles.tabEmoji}>{c.emoji}</Text>
            <Text style={[styles.tabText, tab === c.id && styles.tabTextOn]}>
              {c.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 110 }}>
        {tab === 'dream' && (
          <Summary notes={list} months={months} setMonths={setMonths} />
        )}

        {list.length === 0 ? (
          <View style={styles.empty}>
            <Text style={{ fontSize: 54 }}>{current.emoji}</Text>
            <Text style={styles.emptyText}>لا توجد ملاحظات بعد{'\n'}اضغطي + للإضافة</Text>
          </View>
        ) : (
          list.map((n) => (
            <View key={n.id} style={styles.cardWrap}>
              <NoteCanvas note={n} editable={false} />
              <View style={styles.cardActions}>
                {tab === 'dream' && (
                  <TouchableOpacity
                    style={styles.miniBtn}
                    onPress={() =>
                      setNotes((all) =>
                        all.map((x) =>
                          x.id === n.id ? { ...x, included: !x.included } : x
                        )
                      )
                    }
                  >
                    <Text style={styles.miniText}>
                      {n.included ? '✅ محسوب' : '⬜ غير محسوب'}
                    </Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity style={styles.miniBtn} onPress={() => setEditing(n)}>
                  <Text style={styles.miniText}>✏️ تعديل</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.miniBtn, { backgroundColor: '#FFD0D0' }]}
                  onPress={() => deleteNote(n)}
                >
                  <Text style={styles.miniText}>🗑️ حذف</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <TouchableOpacity style={styles.fab} onPress={() => setEditing(emptyNote(tab))}>
        <Text style={styles.fabText}>＋</Text>
      </TouchableOpacity>

      {editing && (
        <Editor initial={editing} onSave={saveNote} onCancel={() => setEditing(null)} />
      )}
    </SafeAreaView>
  );
}

/* ------------------------------------------------------------------ */
/*  Styles                                                             */
/* ------------------------------------------------------------------ */

const PINK = '#FF5FA2';

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FFF5FA',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight || 0 : 0,
  },
  header: {
    backgroundColor: '#FFE3F0',
    paddingVertical: 14,
    alignItems: 'center',
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  appName: { fontSize: 26, fontWeight: '800', color: PINK },

  tabs: { flexDirection: 'row-reverse', padding: 10, gap: 8 },
  tab: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingVertical: 8,
    paddingHorizontal: 4,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFD6E8',
  },
  tabOn: { backgroundColor: PINK, borderColor: PINK },
  tabEmoji: { fontSize: 20 },
  tabText: { fontSize: 11, fontWeight: '700', color: '#B0608A', textAlign: 'center' },
  tabTextOn: { color: '#fff' },

  summary: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 16,
    marginBottom: 16,
    borderWidth: 3,
    borderColor: '#FFD0E4',
    borderStyle: 'dashed',
  },
  summaryTitle: { fontSize: 18, fontWeight: '800', color: PINK, textAlign: 'right', marginBottom: 8 },
  sumRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 6,
  },
  sumLabel: { fontSize: 14, color: '#7A4A63', fontWeight: '600' },
  sumValue: { fontSize: 18, fontWeight: '800', color: '#7A4A63' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepBtn: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: '#FFD6E8',
    alignItems: 'center', justifyContent: 'center',
  },
  stepText: { fontSize: 22, fontWeight: '800', color: PINK },
  stepValue: { fontSize: 18, fontWeight: '800', minWidth: 30, textAlign: 'center', color: '#7A4A63' },
  monthlyBox: {
    marginTop: 10, backgroundColor: '#FFF0A8', borderRadius: 18,
    padding: 12, alignItems: 'center',
  },
  monthlyLabel: { fontSize: 14, color: '#7A5A00', fontWeight: '700' },
  monthlyValue: { fontSize: 26, fontWeight: '900', color: '#C26A00', marginTop: 2 },

  cardWrap: { marginBottom: 18 },
  cardActions: { flexDirection: 'row-reverse', gap: 8, marginTop: 8, flexWrap: 'wrap' },
  miniBtn: {
    backgroundColor: '#FFFFFF', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6,
    borderWidth: 1.5, borderColor: '#FFD6E8',
  },
  miniText: { fontSize: 13, fontWeight: '700', color: '#7A4A63' },

  canvas: { width: '100%', overflow: 'hidden' },
  canvasTitle: { fontSize: 20, fontWeight: '800', color: '#5A3550', textAlign: 'right' },
  canvasPrice: { fontSize: 16, fontWeight: '800', color: '#C2185B', textAlign: 'right' },
  canvasLink: { fontSize: 12, color: '#2766C9', textAlign: 'right', textDecorationLine: 'underline' },
  canvasBody: { fontSize: 15, color: '#5A3550', textAlign: 'right', marginTop: 6, lineHeight: 22 },
  emojiRow: { position: 'absolute', top: 4, left: 6, right: 6, fontSize: 14, textAlign: 'center' },
  stickerImg: {
    width: '100%', height: '100%', borderRadius: 14, borderWidth: 3, borderColor: '#fff',
  },

  empty: { alignItems: 'center', marginTop: 50 },
  emptyText: { textAlign: 'center', color: '#B0608A', fontSize: 16, marginTop: 10, lineHeight: 26 },

  fab: {
    position: 'absolute', bottom: 24, left: 24, width: 64, height: 64, borderRadius: 32,
    backgroundColor: PINK, alignItems: 'center', justifyContent: 'center', elevation: 6,
  },
  fabText: { color: '#fff', fontSize: 34, lineHeight: 38, fontWeight: '700' },

  editorWrap: {
    flex: 1, backgroundColor: '#FFF5FA',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight || 0 : 0,
  },
  editorHeader: { fontSize: 22, fontWeight: '800', color: PINK, textAlign: 'center', marginBottom: 10 },
  label: { fontSize: 15, fontWeight: '800', color: '#7A4A63', textAlign: 'right', marginTop: 14, marginBottom: 6 },
  input: {
    backgroundColor: '#fff', borderRadius: 16, borderWidth: 2, borderColor: '#FFD6E8',
    paddingHorizontal: 14, paddingVertical: 10, fontSize: 16, color: '#5A3550',
  },
  checkRow: {
    flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'flex-start',
    gap: 10, marginTop: 12,
  },
  checkText: { fontSize: 15, fontWeight: '700', color: '#7A4A63' },
  chipsRow: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8 },
  chip: {
    backgroundColor: '#fff', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 7,
    borderWidth: 2, borderColor: '#FFD6E8',
  },
  chipOn: { backgroundColor: '#FFD6E8', borderColor: PINK },
  chipText: { fontSize: 14, fontWeight: '700', color: '#7A4A63' },
  colorDot: { width: 38, height: 38, borderRadius: 19, borderWidth: 2, borderColor: '#fff', elevation: 2 },
  colorDotOn: { borderColor: PINK, borderWidth: 3 },

  emojiBtn: {
    width: 52, height: 52, borderRadius: 16, backgroundColor: '#fff',
    borderWidth: 2, borderColor: '#FFD6E8', alignItems: 'center', justifyContent: 'center',
  },
  stickerBtn: {
    backgroundColor: '#E8D6FF', borderRadius: 18, paddingVertical: 12, alignItems: 'center',
  },
  stickerBtnText: { fontSize: 16, fontWeight: '800', color: '#5A3A8C' },
  hint: { textAlign: 'right', color: '#B0608A', fontSize: 12, marginVertical: 6 },
  stickerTools: { flexDirection: 'row-reverse', gap: 8, marginTop: 10, flexWrap: 'wrap' },
  toolBtn: { backgroundColor: '#D6F5E3', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8 },
  toolText: { fontSize: 13, fontWeight: '800', color: '#3F5F4C' },

  btnRow: { flexDirection: 'row-reverse', gap: 12, marginTop: 24 },
  bigBtn: { flex: 1, borderRadius: 20, paddingVertical: 14, alignItems: 'center' },
  saveBtn: { backgroundColor: PINK },
  cancelBtn: { backgroundColor: '#D9C7D1' },
  bigBtnText: { fontSize: 18, fontWeight: '800', color: '#fff' },
});
