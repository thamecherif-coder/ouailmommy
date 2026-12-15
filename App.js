import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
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
  AppState,
  Vibration,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import * as Notifications from 'expo-notifications';
import * as LocalAuthentication from 'expo-local-authentication';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import PUZZLES from './puzzles';
import { BANK } from './bank';
import { buildGrid, keyOf, normTyped, generatePuzzle, verifyPuzzle } from './crossword';

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

const K_OLD = 'ouailmommy_v1';
const K_INDEX = 'om2_index';
const K_NOTE = 'om2_note_';
const K_SETTINGS = 'om2_settings';
const K_STUDY = 'om2_study';
const K_GAMES = 'om2_games';
const PREVIEW_H = 210;

const CATEGORIES = [
  { id: 'dream', label: 'احلامي السانشارلية', emoji: '💖' },
  { id: 'daily', label: 'احلامي اليومية', emoji: '🌈' },
  { id: 'eye', label: 'احلامي الاوفتالمولوجية', emoji: '👁️' },
  { id: 'recipe', label: 'وصفات سانشارلية', emoji: '🧁' },
  { id: 'games', label: 'لعبوباتي', emoji: '🎮' },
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

const FRAME_EMOJI = { flowers: '🌸', stars: '⭐', hearts: '💖' };

const CUTE_STICKERS = [
  '🐻', '🧸', '🐰', '🐇', '🐼', '🐨', '🐱', '🐶',
  '🦊', '🐥', '🦄', '🐑', '🐸', '🦋', '🐞', '🐝',
  '🎀', '💖', '🌸', '⭐', '🌈', '☁️', '🍓', '🍭',
  '🧁', '🍰', '🍪', '🥕', '🍋', '🥑', '🍩', '🥞',
];

const THEMES = {
  pink: {
    name: 'وردي 🎀', swatch: '#FF5FA2', bar: 'dark-content',
    bg: '#FFF5FA', header: '#FFE3F0', card: '#FFFFFF', border: '#FFD6E8',
    accent: '#FF5FA2', text: '#7A4A63', soft: '#B0608A', input: '#FFFFFF',
    chipOn: '#FFD6E8', placeholder: '#C9A5B8', danger: '#FFD0D0', tool: '#D6F5E3',
    toolText: '#3F5F4C', highlight: '#FFF0A8', highlightText: '#C26A00',
    lilac: '#E8D6FF', lilacText: '#5A3A8C', cancel: '#D9C7D1', onAccent: '#FFFFFF',
  },
  night: {
    name: 'ليلي 🌙', swatch: '#2A2440', bar: 'light-content',
    bg: '#1E1A2B', header: '#2A2440', card: '#2F2947', border: '#4A4170',
    accent: '#FF8AC0', text: '#EDE3F7', soft: '#B9A8D6', input: '#2F2947',
    chipOn: '#4A4170', placeholder: '#8C7FAE', danger: '#7A3A4A', tool: '#2F5A4A',
    toolText: '#D6F5E3', highlight: '#4A3F20', highlightText: '#FFD66B',
    lilac: '#4A4170', lilacText: '#E8D6FF', cancel: '#4A4170', onAccent: '#1E1A2B',
  },
  mint: {
    name: 'نعناعي 🍃', swatch: '#3FBF8A', bar: 'dark-content',
    bg: '#F2FBF6', header: '#D9F5E5', card: '#FFFFFF', border: '#BFE9D3',
    accent: '#3FBF8A', text: '#2F5A47', soft: '#5E9A80', input: '#FFFFFF',
    chipOn: '#BFE9D3', placeholder: '#9CC7B2', danger: '#FFD0D0', tool: '#D6F5E3',
    toolText: '#3F5F4C', highlight: '#FFF3A8', highlightText: '#8A6A00',
    lilac: '#E8D6FF', lilacText: '#5A3A8C', cancel: '#CFE3D8', onAccent: '#FFFFFF',
  },
  lavender: {
    name: 'بنفسجي 💜', swatch: '#9B6BFF', bar: 'dark-content',
    bg: '#F7F2FF', header: '#E8DDFF', card: '#FFFFFF', border: '#D9C8FF',
    accent: '#9B6BFF', text: '#4F3A7A', soft: '#8C73BE', input: '#FFFFFF',
    chipOn: '#D9C8FF', placeholder: '#B9A5E0', danger: '#FFD0D0', tool: '#D6F5E3',
    toolText: '#3F5F4C', highlight: '#FFF0A8', highlightText: '#8A6A00',
    lilac: '#E8D6FF', lilacText: '#5A3A8C', cancel: '#D9CCEB', onAccent: '#FFFFFF',
  },
};

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

//   (non-breaking space) keeps "1 400" as one number inside right-to-left text,
// and ‏ makes sure the currency sits on the correct side.
const fmt = (n) =>
  '‏' +
  String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') +
  ' دج';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const num = (v) => Number(v) || 0;
const pad2 = (n) => String(n).padStart(2, '0');

const fmtDate = (iso) => {
  const d = new Date(iso);
  return `${d.getFullYear()}/${pad2(d.getMonth() + 1)}/${pad2(d.getDate())}`;
};
const fmtDateTime = (iso) => {
  const d = new Date(iso);
  return `${fmtDate(iso)}  ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};

const noon = (d) => {
  const x = new Date(d);
  x.setHours(12, 0, 0, 0);
  return x;
};
const daysUntil = (iso) => Math.round((noon(iso) - noon(new Date())) / 86400000);
const monthsLeft = (iso) => Math.max(1, Math.ceil(daysUntil(iso) / 30));

const newNote = (type) => ({
  id: uid(),
  type,
  title: '',
  body: '',
  link: '',
  price: '',
  saved: '',
  included: true,
  bought: false,
  pinned: false,
  targetDate: null,
  items: [],
  videos: [],
  reminderAt: null,
  notifId: null,
  color: type === 'recipe' ? COLORS[1] : COLORS[0],
  shape: 'soft',
  frame: 'none',
  stickers: [],
  createdAt: Date.now(),
});

const norm = (n) => ({
  ...newNote(n.type || 'daily'),
  ...n,
  items: n.items || [],
  videos: n.videos || [],
  stickers: n.stickers || [],
});

const DEFAULT_STUDY = { cards: [], topics: [], exam: null };

function openLink(raw) {
  let url = String(raw || '').trim();
  if (!url) return;
  if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
  Linking.openURL(url).catch(() => Alert.alert('تعذر فتح الرابط'));
}

function pickDate(initialIso, onPick, futureOnly) {
  DateTimePickerAndroid.open({
    value: initialIso ? new Date(initialIso) : new Date(),
    mode: 'date',
    minimumDate: futureOnly ? new Date() : undefined,
    onChange: (e, d) => {
      if (e.type === 'set' && d) onPick(d);
    },
  });
}

function pickDateTime(initialIso, onPick) {
  pickDate(
    initialIso,
    (d) => {
      DateTimePickerAndroid.open({
        value: d,
        mode: 'time',
        is24Hour: true,
        onChange: (e, t) => {
          if (e.type === 'set' && t) {
            const x = new Date(d);
            x.setHours(t.getHours(), t.getMinutes(), 0, 0);
            onPick(x);
          }
        },
      });
    },
    true
  );
}

/* ------------------------------------------------------------------ */
/*  Notifications                                                      */
/* ------------------------------------------------------------------ */

try {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
} catch (e) {}

async function ensureNotifPermission() {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('reminders', {
        name: 'التذكيرات',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
      });
    }
    const cur = await Notifications.getPermissionsAsync();
    if (cur.granted) return true;
    const req = await Notifications.requestPermissionsAsync();
    return !!req.granted;
  } catch (e) {
    return false;
  }
}

async function scheduleAt(date, title, body) {
  return Notifications.scheduleNotificationAsync({
    content: { title, body, sound: true },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date,
      channelId: 'reminders',
    },
  });
}

async function cancelNotif(id) {
  if (!id) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch (e) {}
}

/* ------------------------------------------------------------------ */
/*  Theme                                                              */
/* ------------------------------------------------------------------ */

const AppCtx = createContext(null);
const useApp = () => useContext(AppCtx);

function makeStyles(t) {
  return StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: t.bg,
      paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight || 0 : 0,
    },
    header: {
      backgroundColor: t.header,
      paddingVertical: 12,
      paddingHorizontal: 14,
      flexDirection: 'row-reverse',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderBottomLeftRadius: 28,
      borderBottomRightRadius: 28,
    },
    appName: { fontSize: 24, fontWeight: '800', color: t.accent },
    headerBtns: { flexDirection: 'row', gap: 8 },
    headerBtn: {
      width: 40, height: 40, borderRadius: 20, backgroundColor: t.card,
      alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: t.border,
    },
    searchBox: {
      marginHorizontal: 14, marginTop: 10, backgroundColor: t.input, borderRadius: 16,
      borderWidth: 2, borderColor: t.border, paddingHorizontal: 14, paddingVertical: 8,
      fontSize: 16, color: t.text,
    },

    tabs: { flexDirection: 'row-reverse', flexWrap: 'wrap', padding: 10, gap: 8 },
    tab: {
      width: '48.5%', backgroundColor: t.card, borderRadius: 18, paddingVertical: 8,
      paddingHorizontal: 6, alignItems: 'center', flexDirection: 'row-reverse',
      justifyContent: 'center', gap: 6, borderWidth: 2, borderColor: t.border,
    },
    tabOn: { backgroundColor: t.accent, borderColor: t.accent },
    tabEmoji: { fontSize: 20 },
    tabText: { fontSize: 12, fontWeight: '800', color: t.soft, textAlign: 'center', flexShrink: 1 },
    tabTextOn: { color: t.onAccent },

    summary: {
      backgroundColor: t.card, borderRadius: 24, padding: 16, marginBottom: 16,
      borderWidth: 3, borderColor: t.border, borderStyle: 'dashed',
    },
    summaryTitle: { fontSize: 18, fontWeight: '800', color: t.accent, textAlign: 'right', marginBottom: 8 },
    sumRow: {
      flexDirection: 'row-reverse', justifyContent: 'space-between',
      alignItems: 'center', marginVertical: 5,
    },
    sumLabel: { fontSize: 14, color: t.text, fontWeight: '600' },
    sumValue: { fontSize: 17, fontWeight: '800', color: t.text },
    stepper: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    stepBtn: {
      width: 36, height: 36, borderRadius: 18, backgroundColor: t.chipOn,
      alignItems: 'center', justifyContent: 'center',
    },
    stepText: { fontSize: 22, fontWeight: '800', color: t.accent },
    stepValue: { fontSize: 18, fontWeight: '800', minWidth: 30, textAlign: 'center', color: t.text },
    monthlyBox: {
      marginTop: 10, backgroundColor: t.highlight, borderRadius: 18, padding: 12, alignItems: 'center',
    },
    monthlyLabel: { fontSize: 14, color: t.highlightText, fontWeight: '700' },
    monthlyValue: { fontSize: 26, fontWeight: '900', color: t.highlightText, marginTop: 2 },

    barOuter: { height: 14, borderRadius: 7, backgroundColor: t.chipOn, overflow: 'hidden', marginVertical: 6 },
    barInner: { height: '100%', borderRadius: 7, backgroundColor: t.accent },
    barText: { fontSize: 12, fontWeight: '700', color: t.soft, textAlign: 'right' },

    cardWrap: { marginBottom: 20 },
    ribbon: {
      position: 'absolute', top: 10, left: 10, backgroundColor: '#FFD66B',
      borderRadius: 12, paddingHorizontal: 10, paddingVertical: 3, zIndex: 5,
    },
    ribbonText: { fontSize: 12, fontWeight: '900', color: '#7A4A00' },
    pinBadge: { position: 'absolute', top: 8, right: 12, fontSize: 20, zIndex: 5 },
    strip: {
      backgroundColor: t.card, borderRadius: 18, borderWidth: 2, borderColor: t.border,
      padding: 10, marginTop: 8,
    },
    stripTitle: { fontSize: 13, fontWeight: '800', color: t.accent, textAlign: 'right', marginBottom: 4 },
    stripText: { fontSize: 14, color: t.text, textAlign: 'right', lineHeight: 22 },
    itemRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, paddingVertical: 3 },
    itemText: { flex: 1, fontSize: 15, color: t.text, textAlign: 'right' },
    itemDone: { textDecorationLine: 'line-through', opacity: 0.5 },
    cardActions: { flexDirection: 'row-reverse', gap: 8, marginTop: 8, flexWrap: 'wrap' },
    miniBtn: {
      backgroundColor: t.card, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6,
      borderWidth: 1.5, borderColor: t.border,
    },
    miniText: { fontSize: 13, fontWeight: '700', color: t.text },
    linkBtn: {
      backgroundColor: t.lilac, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8, marginTop: 6,
    },
    linkBtnText: { fontSize: 13, fontWeight: '800', color: t.lilacText, textAlign: 'right' },

    empty: { alignItems: 'center', marginTop: 40 },
    emptyText: { textAlign: 'center', color: t.soft, fontSize: 16, marginTop: 10, lineHeight: 26 },

    fab: {
      position: 'absolute', bottom: 24, left: 24, width: 64, height: 64, borderRadius: 32,
      backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center', elevation: 6,
    },
    fabText: { color: t.onAccent, fontSize: 34, lineHeight: 38, fontWeight: '700' },

    modalWrap: {
      flex: 1, backgroundColor: t.bg,
      paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight || 0 : 0,
    },
    editorHeader: { fontSize: 22, fontWeight: '800', color: t.accent, textAlign: 'center', marginBottom: 10 },
    label: { fontSize: 15, fontWeight: '800', color: t.text, textAlign: 'right', marginTop: 14, marginBottom: 6 },
    input: {
      backgroundColor: t.input, borderRadius: 16, borderWidth: 2, borderColor: t.border,
      paddingHorizontal: 14, paddingVertical: 10, fontSize: 16, color: t.text,
    },
    addRow: { flexDirection: 'row-reverse', gap: 8, alignItems: 'center' },
    addBtn: {
      width: 46, height: 46, borderRadius: 23, backgroundColor: t.accent,
      alignItems: 'center', justifyContent: 'center',
    },
    addBtnText: { color: t.onAccent, fontSize: 26, fontWeight: '800', lineHeight: 30 },
    checkRow: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'flex-start', gap: 10, marginTop: 12 },
    checkText: { fontSize: 15, fontWeight: '700', color: t.text },
    chipsRow: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8 },
    chip: {
      backgroundColor: t.card, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 7,
      borderWidth: 2, borderColor: t.border,
    },
    chipOn: { backgroundColor: t.chipOn, borderColor: t.accent },
    chipText: { fontSize: 14, fontWeight: '700', color: t.text },
    colorDot: { width: 38, height: 38, borderRadius: 19, borderWidth: 2, borderColor: '#fff', elevation: 2 },
    colorDotOn: { borderColor: t.accent, borderWidth: 3 },
    emojiBtn: {
      width: 52, height: 52, borderRadius: 16, backgroundColor: t.card,
      borderWidth: 2, borderColor: t.border, alignItems: 'center', justifyContent: 'center',
    },
    stickerBtn: { backgroundColor: t.lilac, borderRadius: 18, paddingVertical: 12, alignItems: 'center' },
    stickerBtnText: { fontSize: 16, fontWeight: '800', color: t.lilacText },
    hint: { textAlign: 'right', color: t.soft, fontSize: 12, marginVertical: 6 },
    stickerTools: { flexDirection: 'row-reverse', gap: 8, marginTop: 10, flexWrap: 'wrap' },
    toolBtn: { backgroundColor: t.tool, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8 },
    toolText: { fontSize: 13, fontWeight: '800', color: t.toolText },
    softBtn: {
      backgroundColor: t.chipOn, borderRadius: 16, paddingVertical: 11, paddingHorizontal: 16,
      alignItems: 'center',
    },
    softBtnText: { fontSize: 15, fontWeight: '800', color: t.text },
    btnRow: { flexDirection: 'row-reverse', gap: 12, marginTop: 24 },
    bigBtn: { flex: 1, borderRadius: 20, paddingVertical: 14, alignItems: 'center' },
    saveBtn: { backgroundColor: t.accent },
    cancelBtn: { backgroundColor: t.cancel },
    bigBtnText: { fontSize: 18, fontWeight: '800', color: t.onAccent },

    subTabs: { flexDirection: 'row-reverse', gap: 8, marginBottom: 12 },
    subTab: {
      flex: 1, backgroundColor: t.card, borderRadius: 14, paddingVertical: 8, alignItems: 'center',
      borderWidth: 2, borderColor: t.border,
    },
    subTabOn: { backgroundColor: t.chipOn, borderColor: t.accent },
    subTabText: { fontSize: 13, fontWeight: '800', color: t.text },
    panel: {
      backgroundColor: t.card, borderRadius: 22, borderWidth: 2, borderColor: t.border,
      padding: 14, marginBottom: 12,
    },
    panelTitle: { fontSize: 17, fontWeight: '800', color: t.accent, textAlign: 'right' },
    bigText: { fontSize: 22, fontWeight: '900', color: t.text, textAlign: 'right', marginTop: 4 },
    cardItem: {
      backgroundColor: t.card, borderRadius: 18, borderWidth: 2, borderColor: t.border,
      padding: 12, marginBottom: 10,
    },
    cardQ: { fontSize: 16, fontWeight: '800', color: t.text, textAlign: 'right' },
    cardA: { fontSize: 15, color: t.soft, textAlign: 'right', marginTop: 4 },

    flash: {
      minHeight: 240, borderRadius: 28, padding: 24, alignItems: 'center', justifyContent: 'center',
      borderWidth: 3, borderColor: t.accent, backgroundColor: t.card,
    },
    flashText: { fontSize: 24, fontWeight: '800', color: t.text, textAlign: 'center', lineHeight: 36 },
    flashHint: { fontSize: 13, color: t.soft, marginTop: 14 },
    timerText: { fontSize: 64, fontWeight: '900', color: t.accent, textAlign: 'center', marginVertical: 20 },

    lockWrap: {
      ...StyleSheet.absoluteFillObject, backgroundColor: t.bg, alignItems: 'center',
      justifyContent: 'center', zIndex: 100, padding: 30,
    },
    lockTitle: { fontSize: 26, fontWeight: '900', color: t.accent, marginTop: 10 },
    swatch: { width: 46, height: 46, borderRadius: 23, borderWidth: 3, borderColor: '#fff', elevation: 2 },
    swatchOn: { borderColor: t.accent },

    cell: {
      backgroundColor: t.card, borderWidth: 1, borderColor: t.border,
      alignItems: 'center', justifyContent: 'center',
    },
    cellText: { fontWeight: '800', color: t.text, textAlign: 'center' },
    cellNum: { position: 'absolute', top: 0, right: 2, color: t.soft, fontWeight: '700' },
    clueBar: {
      flexDirection: 'row-reverse', alignItems: 'center', gap: 6, backgroundColor: t.highlight,
      borderRadius: 16, paddingHorizontal: 8, paddingVertical: 8, marginTop: 4,
    },
    clueText: { flex: 1, fontSize: 15, fontWeight: '800', color: t.highlightText, textAlign: 'right' },
    clueArrow: {
      width: 34, height: 34, borderRadius: 17, backgroundColor: t.card,
      alignItems: 'center', justifyContent: 'center',
    },
    clueArrowText: { fontSize: 14, color: t.accent, fontWeight: '900' },
    toolRow: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 6, marginTop: 8 },
    toolChip: {
      backgroundColor: t.card, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 6,
      borderWidth: 1.5, borderColor: t.border,
    },
    toolChipText: { fontSize: 12, fontWeight: '800', color: t.text },
    numBadge: {
      minWidth: 28, height: 28, borderRadius: 14, backgroundColor: t.chipOn,
      alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4,
    },
    numBadgeText: { fontSize: 13, fontWeight: '900', color: t.text },
  });
}

// styles that do not depend on the theme (the note itself keeps its own pastel colors)
const cv = StyleSheet.create({
  canvas: { width: '100%', overflow: 'hidden' },
  title: { fontSize: 20, fontWeight: '800', color: '#5A3550', textAlign: 'right' },
  price: { fontSize: 16, fontWeight: '800', color: '#C2185B', textAlign: 'right' },
  link: { fontSize: 12, color: '#2766C9', textAlign: 'right', textDecorationLine: 'underline' },
  body: { fontSize: 15, color: '#5A3550', textAlign: 'right', marginTop: 6, lineHeight: 22 },
  emojiRow: { position: 'absolute', top: 4, left: 6, right: 6, fontSize: 14, textAlign: 'center' },
  stickerImg: { width: '100%', height: '100%', borderRadius: 14, borderWidth: 3, borderColor: '#fff' },
});

/* ------------------------------------------------------------------ */
/*  Small shared pieces                                                */
/* ------------------------------------------------------------------ */

function Bar({ value }) {
  const { s } = useApp();
  return (
    <View style={s.barOuter}>
      <View style={[s.barInner, { width: `${clamp(value, 0, 1) * 100}%` }]} />
    </View>
  );
}

function CheckBox({ on, onPress }) {
  return (
    <TouchableOpacity onPress={onPress} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
      <Text style={{ fontSize: 24 }}>{on ? '✅' : '⬜'}</Text>
    </TouchableOpacity>
  );
}

function AddRow({ placeholder, onAdd, keyboardType, multiline }) {
  const { s, t } = useApp();
  const [text, setText] = useState('');
  const add = () => {
    const v = text.trim();
    if (!v) return;
    onAdd(v);
    setText('');
  };
  return (
    <View style={s.addRow}>
      <TextInput
        style={[s.input, { flex: 1 }]}
        value={text}
        onChangeText={setText}
        placeholder={placeholder}
        placeholderTextColor={t.placeholder}
        onSubmitEditing={add}
        keyboardType={keyboardType}
        autoCapitalize={keyboardType === 'url' ? 'none' : 'sentences'}
        multiline={multiline}
        textAlign={keyboardType === 'url' ? 'left' : 'right'}
      />
      <TouchableOpacity style={s.addBtn} onPress={add}>
        <Text style={s.addBtnText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/*  Draggable sticker (photo or emoji)                                 */
/* ------------------------------------------------------------------ */

function Sticker({ st, w, h, editable, selected, onSelect, onMove, onDragState }) {
  const [drag, setDrag] = useState({ dx: 0, dy: 0 });
  const latest = useRef({});
  latest.current = { st, w, h, onSelect, onMove, onDragState };

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        const c = latest.current;
        c.onSelect && c.onSelect(c.st.id);
        c.onDragState && c.onDragState(true);
      },
      onPanResponderMove: (_, g) => setDrag({ dx: g.dx, dy: g.dy }),
      onPanResponderRelease: (_, g) => {
        const { st: cs, w: cw, h: ch, onMove: move, onDragState: ds } = latest.current;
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

  const size = st.size * w;
  const common = {
    position: 'absolute',
    left: st.x * w + drag.dx,
    top: st.y * h + drag.dy,
    width: size,
    height: size,
  };

  const img = st.emoji ? (
    <View
      style={[
        { flex: 1, alignItems: 'center', justifyContent: 'center' },
        selected && editable && {
          borderWidth: 2, borderColor: '#FF5FA2', borderRadius: 14, borderStyle: 'dashed',
        },
      ]}
    >
      <Text style={{ fontSize: size * 0.78, lineHeight: size * 0.95, includeFontPadding: false }}>
        {st.emoji}
      </Text>
    </View>
  ) : (
    <Image
      source={{ uri: st.uri }}
      style={[cv.stickerImg, selected && editable && { borderColor: '#FF5FA2' }]}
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

function NoteCanvas({ note, editable, selectedId, onSelect, onMoveSticker, onDragState }) {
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
      : { borderWidth: 2, borderColor: 'rgba(0,0,0,0.05)' };

  const pad = note.shape === 'bubble' ? 30 : 16;
  const isDream = note.type === 'dream';

  return (
    <View
      onLayout={(e) =>
        setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })
      }
      style={[cv.canvas, { backgroundColor: note.color, height: PREVIEW_H }, shape.style, frameStyle]}
    >
      {emoji ? (
        <>
          <Text style={cv.emojiRow} numberOfLines={1}>{(emoji + ' ').repeat(14)}</Text>
          <Text style={[cv.emojiRow, { top: undefined, bottom: 4 }]} numberOfLines={1}>
            {(emoji + ' ').repeat(14)}
          </Text>
        </>
      ) : null}

      <View style={{ flex: 1, padding: pad, paddingTop: emoji ? 30 : pad }}>
        {note.title ? (
          <Text style={cv.title} numberOfLines={2}>{note.title}</Text>
        ) : (
          <Text style={[cv.title, { opacity: 0.35 }]}>العنوان…</Text>
        )}

        {isDream && (note.price !== '' || note.link) ? (
          <View style={{ marginTop: 4 }}>
            {note.price !== '' && <Text style={cv.price}>💰 {fmt(note.price)}</Text>}
            {note.link ? (
              <Text
                style={cv.link}
                numberOfLines={1}
                onPress={() => !editable && openLink(note.link)}
              >
                🔗 {note.link}
              </Text>
            ) : null}
          </View>
        ) : null}

        {note.body ? (
          <Text style={cv.body} numberOfLines={isDream ? 3 : 6}>{note.body}</Text>
        ) : null}
      </View>

      {size.w > 0 &&
        note.stickers.map((st) => (
          <Sticker
            key={st.id}
            st={st}
            w={size.w}
            h={size.h}
            editable={editable}
            selected={selectedId === st.id}
            onSelect={onSelect}
            onMove={onMoveSticker}
            onDragState={onDragState}
          />
        ))}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/*  Editor pieces                                                      */
/* ------------------------------------------------------------------ */

function ItemsEditor({ items, onChange, placeholder }) {
  const { s } = useApp();
  return (
    <View>
      <AddRow
        placeholder={placeholder}
        onAdd={(text) => onChange([...items, { id: uid(), text, done: false }])}
      />
      {items.map((it) => (
        <View key={it.id} style={s.itemRow}>
          <CheckBox
            on={it.done}
            onPress={() =>
              onChange(items.map((x) => (x.id === it.id ? { ...x, done: !x.done } : x)))
            }
          />
          <Text style={[s.itemText, it.done && s.itemDone]}>{it.text}</Text>
          <TouchableOpacity onPress={() => onChange(items.filter((x) => x.id !== it.id))}>
            <Text style={{ fontSize: 20 }}>✕</Text>
          </TouchableOpacity>
        </View>
      ))}
    </View>
  );
}

function VideosEditor({ videos, onChange }) {
  const { s } = useApp();
  return (
    <View>
      <AddRow
        placeholder="https://youtube.com/..."
        keyboardType="url"
        onAdd={(url) => onChange([...videos, { id: uid(), url }])}
      />
      {videos.map((v) => (
        <View key={v.id} style={s.itemRow}>
          <Text style={{ fontSize: 20 }}>▶️</Text>
          <Text style={[s.itemText, { textAlign: 'left' }]} numberOfLines={1}>{v.url}</Text>
          <TouchableOpacity onPress={() => onChange(videos.filter((x) => x.id !== v.id))}>
            <Text style={{ fontSize: 20 }}>✕</Text>
          </TouchableOpacity>
        </View>
      ))}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/*  Editor                                                             */
/* ------------------------------------------------------------------ */

function Editor({ initial, isNew, onSave, onCancel }) {
  const { s, t, guard } = useApp();
  const [note, setNote] = useState(initial);
  const [selected, setSelected] = useState(null);
  const [scrollOn, setScrollOn] = useState(true);

  const set = (patch) => setNote((n) => ({ ...n, ...patch }));
  const cat = CATEGORIES.find((c) => c.id === note.type);
  const isDream = note.type === 'dream';
  const isRecipe = note.type === 'recipe';
  const hasItems = note.type === 'daily' || isRecipe;

  const addSticker = () =>
    guard(async () => {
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
          { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG, base64: true }
        );
        const sticker = {
          id: uid(),
          uri: 'data:image/jpeg;base64,' + small.base64,
          x: 0.35, y: 0.3, size: 0.28,
        };
        setNote((n) => ({ ...n, stickers: [...n.stickers, sticker] }));
        setSelected(sticker.id);
      } catch (e) {
        Alert.alert('حدث خطأ أثناء إضافة الصورة');
      }
    });

  const addEmojiSticker = (emoji) => {
    const sticker = {
      id: uid(), emoji,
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
      stickers: n.stickers.map((st) => (st.id === id ? { ...st, x, y } : st)),
    }));

  const resizeSelected = (delta) =>
    setNote((n) => ({
      ...n,
      stickers: n.stickers.map((st) =>
        st.id === selected ? { ...st, size: clamp(st.size + delta, 0.1, 0.7) } : st
      ),
    }));

  const removeSelected = () => {
    setNote((n) => ({ ...n, stickers: n.stickers.filter((st) => st.id !== selected) }));
    setSelected(null);
  };

  const save = () => {
    if (!note.title.trim() && !note.body.trim() && note.items.length === 0) {
      Alert.alert('اكتبي شيئاً أولاً ✏️');
      return;
    }
    onSave(note);
  };

  const ph = t.placeholder;

  return (
    <Modal visible animationType="slide" onRequestClose={onCancel}>
      <SafeAreaView style={s.modalWrap}>
        <ScrollView
          scrollEnabled={scrollOn}
          contentContainerStyle={{ padding: 16, paddingBottom: 60 }}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={s.editorHeader}>
            {cat.emoji} {isNew ? 'ملاحظة جديدة' : 'تعديل الملاحظة'}
          </Text>

          <Text style={s.label}>العنوان</Text>
          <TextInput
            style={s.input}
            value={note.title}
            onChangeText={(v) => set({ title: v })}
            placeholder={isDream ? 'مثلاً: ساعة يد ⌚' : isRecipe ? 'مثلاً: كيك الفراولة 🍓' : 'العنوان'}
            placeholderTextColor={ph}
            textAlign="right"
          />

          {isDream && (
            <>
              <Text style={s.label}>السعر (دج)</Text>
              <TextInput
                style={s.input}
                value={String(note.price)}
                onChangeText={(v) => set({ price: v.replace(/[^0-9]/g, '') })}
                placeholder="0"
                placeholderTextColor={ph}
                keyboardType="numeric"
                textAlign="right"
              />

              <Text style={s.label}>المبلغ المدّخر حتى الآن (دج)</Text>
              <TextInput
                style={s.input}
                value={String(note.saved)}
                onChangeText={(v) => set({ saved: v.replace(/[^0-9]/g, '') })}
                placeholder="0"
                placeholderTextColor={ph}
                keyboardType="numeric"
                textAlign="right"
              />

              <Text style={s.label}>رابط المنتج</Text>
              <TextInput
                style={[s.input, { textAlign: 'left' }]}
                value={note.link}
                onChangeText={(v) => set({ link: v })}
                placeholder="https://..."
                placeholderTextColor={ph}
                autoCapitalize="none"
                keyboardType="url"
              />

              <Text style={s.label}>🎯 تاريخ الهدف (اختياري)</Text>
              <View style={s.addRow}>
                <TouchableOpacity
                  style={[s.softBtn, { flex: 1 }]}
                  onPress={() =>
                    pickDate(note.targetDate, (d) => set({ targetDate: noon(d).toISOString() }), true)
                  }
                >
                  <Text style={s.softBtnText}>
                    {note.targetDate ? fmtDate(note.targetDate) : 'اختاري التاريخ'}
                  </Text>
                </TouchableOpacity>
                {note.targetDate ? (
                  <TouchableOpacity onPress={() => set({ targetDate: null })}>
                    <Text style={{ fontSize: 24 }}>✕</Text>
                  </TouchableOpacity>
                ) : null}
              </View>

              <TouchableOpacity style={s.checkRow} onPress={() => set({ included: !note.included })}>
                <Text style={s.checkText}>احسبيه ضمن مجموع الادخار</Text>
                <Text style={{ fontSize: 24 }}>{note.included ? '✅' : '⬜'}</Text>
              </TouchableOpacity>

              <TouchableOpacity style={s.checkRow} onPress={() => set({ bought: !note.bought })}>
                <Text style={s.checkText}>🎉 اشتريته بالفعل</Text>
                <Text style={{ fontSize: 24 }}>{note.bought ? '✅' : '⬜'}</Text>
              </TouchableOpacity>
            </>
          )}

          {isRecipe && (
            <>
              <Text style={s.label}>المكونات 🥕</Text>
              <ItemsEditor
                items={note.items}
                onChange={(items) => set({ items })}
                placeholder="مثلاً: 2 كوب دقيق"
              />
              <Text style={s.label}>روابط فيديو التحضير ▶️</Text>
              <VideosEditor videos={note.videos} onChange={(videos) => set({ videos })} />
            </>
          )}

          {note.type === 'daily' && (
            <>
              <Text style={s.label}>قائمة المهام ✅</Text>
              <ItemsEditor
                items={note.items}
                onChange={(items) => set({ items })}
                placeholder="أضيفي مهمة…"
              />
            </>
          )}

          <Text style={s.label}>{isRecipe ? 'طريقة التحضير 👩‍🍳' : 'الملاحظة'}</Text>
          <TextInput
            style={[s.input, { height: isRecipe ? 160 : 110, textAlignVertical: 'top' }]}
            value={note.body}
            onChangeText={(v) => set({ body: v })}
            placeholder="اكتبي هنا…"
            placeholderTextColor={ph}
            multiline
            textAlign="right"
          />

          <Text style={s.label}>⏰ تذكير</Text>
          <View style={s.addRow}>
            <TouchableOpacity
              style={[s.softBtn, { flex: 1 }]}
              onPress={() =>
                pickDateTime(note.reminderAt, (d) => set({ reminderAt: d.toISOString() }))
              }
            >
              <Text style={s.softBtnText}>
                {note.reminderAt ? fmtDateTime(note.reminderAt) : 'حددي موعد التذكير'}
              </Text>
            </TouchableOpacity>
            {note.reminderAt ? (
              <TouchableOpacity onPress={() => set({ reminderAt: null })}>
                <Text style={{ fontSize: 24 }}>✕</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          <TouchableOpacity style={s.checkRow} onPress={() => set({ pinned: !note.pinned })}>
            <Text style={s.checkText}>
              {isDream ? '⭐ حلم مهم (يظهر في الأعلى)' : '📌 تثبيت في الأعلى'}
            </Text>
            <Text style={{ fontSize: 24 }}>{note.pinned ? '✅' : '⬜'}</Text>
          </TouchableOpacity>

          <Text style={s.label}>اللون 🎨</Text>
          <View style={s.chipsRow}>
            {COLORS.map((c) => (
              <TouchableOpacity
                key={c}
                onPress={() => set({ color: c })}
                style={[s.colorDot, { backgroundColor: c }, note.color === c && s.colorDotOn]}
              />
            ))}
          </View>

          <Text style={s.label}>الشكل 🔷</Text>
          <View style={s.chipsRow}>
            {SHAPES.map((sh) => (
              <TouchableOpacity
                key={sh.id}
                onPress={() => set({ shape: sh.id })}
                style={[s.chip, note.shape === sh.id && s.chipOn]}
              >
                <Text style={s.chipText}>{sh.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={s.label}>الإطار 🖼️</Text>
          <View style={s.chipsRow}>
            {FRAMES.map((f) => (
              <TouchableOpacity
                key={f.id}
                onPress={() => set({ frame: f.id })}
                style={[s.chip, note.frame === f.id && s.chipOn]}
              >
                <Text style={s.chipText}>{f.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={s.label}>الملصقات 🌟</Text>
          <TouchableOpacity style={s.stickerBtn} onPress={addSticker}>
            <Text style={s.stickerBtnText}>📷 أضيفي صورة من المعرض</Text>
          </TouchableOpacity>

          <Text style={[s.label, { marginTop: 10 }]}>ملصقات لطيفة 🐻🐰</Text>
          <View style={s.chipsRow}>
            {CUTE_STICKERS.map((e) => (
              <TouchableOpacity key={e} style={s.emojiBtn} onPress={() => addEmojiSticker(e)}>
                <Text style={{ fontSize: 28 }}>{e}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={s.hint}>اسحبي الملصق بإصبعك لتحريكه داخل الملاحظة</Text>

          <NoteCanvas
            note={note}
            editable
            selectedId={selected}
            onSelect={setSelected}
            onMoveSticker={moveSticker}
            onDragState={(d) => setScrollOn(!d)}
          />

          {selected && note.stickers.some((st) => st.id === selected) ? (
            <View style={s.stickerTools}>
              <TouchableOpacity style={s.toolBtn} onPress={() => resizeSelected(0.05)}>
                <Text style={s.toolText}>➕ أكبر</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.toolBtn} onPress={() => resizeSelected(-0.05)}>
                <Text style={s.toolText}>➖ أصغر</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.toolBtn, { backgroundColor: t.danger }]}
                onPress={removeSelected}
              >
                <Text style={s.toolText}>🗑️ حذف الملصق</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          <View style={s.btnRow}>
            <TouchableOpacity style={[s.bigBtn, s.cancelBtn]} onPress={onCancel}>
              <Text style={s.bigBtnText}>إلغاء</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[s.bigBtn, s.saveBtn]} onPress={save}>
              <Text style={s.bigBtnText}>💾 حفظ</Text>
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
  const { s } = useApp();
  const active = notes.filter((n) => n.included && !n.bought && num(n.price) > 0);
  const total = active.reduce((sum, n) => sum + num(n.price), 0);
  const saved = active.reduce((sum, n) => sum + Math.min(num(n.saved), num(n.price)), 0);
  const remaining = Math.max(0, total - saved);
  const monthly = months > 0 ? Math.ceil(remaining / months) : 0;
  const boughtCount = notes.filter((n) => n.bought).length;

  return (
    <View style={s.summary}>
      <Text style={s.summaryTitle}>🧮 حساب الادخار</Text>

      <View style={s.sumRow}>
        <Text style={s.sumLabel}>مجموع أحلامي ({active.length}):</Text>
        <Text style={s.sumValue}>{fmt(total)}</Text>
      </View>

      <View style={s.sumRow}>
        <Text style={s.sumLabel}>ما ادخرته حتى الآن:</Text>
        <Text style={s.sumValue}>{fmt(saved)}</Text>
      </View>
      <Bar value={total > 0 ? saved / total : 0} />
      <Text style={s.barText}>
        {total > 0 ? Math.round((saved / total) * 100) : 0}% من الهدف · المتبقي {fmt(remaining)}
      </Text>

      <View style={s.sumRow}>
        <Text style={s.sumLabel}>أريد تحقيقها خلال (شهر):</Text>
        <View style={s.stepper}>
          <TouchableOpacity style={s.stepBtn} onPress={() => setMonths(clamp(months - 1, 1, 240))}>
            <Text style={s.stepText}>−</Text>
          </TouchableOpacity>
          <Text style={s.stepValue}>{months}</Text>
          <TouchableOpacity style={s.stepBtn} onPress={() => setMonths(clamp(months + 1, 1, 240))}>
            <Text style={s.stepText}>+</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={s.monthlyBox}>
        <Text style={s.monthlyLabel}>يجب أن أدّخر كل شهر 🐷</Text>
        <Text style={s.monthlyValue}>{fmt(monthly)}</Text>
      </View>

      {boughtCount > 0 && (
        <Text style={[s.barText, { marginTop: 8, textAlign: 'center' }]}>
          🎉 حققتِ {boughtCount} من أحلامك!
        </Text>
      )}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/*  Note card                                                          */
/* ------------------------------------------------------------------ */

function NoteCard({ note, onEdit, onDelete, onPatch }) {
  const { s, t } = useApp();
  const [open, setOpen] = useState(false);
  const isDream = note.type === 'dream';
  const price = num(note.price);
  const saved = Math.min(num(note.saved), price);
  const hasItems = note.items.length > 0;
  const doneCount = note.items.filter((i) => i.done).length;
  const reminderPast = note.reminderAt && new Date(note.reminderAt) < new Date();
  const longBody = (note.body || '').length > 110;

  const bump = (amount) => {
    const next = price > 0 ? Math.min(price, num(note.saved) + amount) : num(note.saved) + amount;
    onPatch(note.id, { saved: String(next) });
    if (price > 0 && next >= price && !note.bought) {
      Alert.alert('🎉 مبروك!', 'وصلتِ إلى المبلغ كاملاً! هل اشتريتِه؟', [
        { text: 'لاحقاً', style: 'cancel' },
        { text: 'نعم اشتريته 🛍️', onPress: () => onPatch(note.id, { bought: true }) },
      ]);
    }
  };

  const toggleBought = () => {
    const next = !note.bought;
    onPatch(note.id, { bought: next });
    if (next) Alert.alert('🎉🎉🎉', 'مبروك! تحقق حلم جديد 💖');
  };

  return (
    <View style={s.cardWrap}>
      {note.bought && (
        <View style={s.ribbon}>
          <Text style={s.ribbonText}>🎉 تم شراؤه</Text>
        </View>
      )}
      {note.pinned && <Text style={s.pinBadge}>{isDream ? '⭐' : '📌'}</Text>}

      <View style={note.bought ? { opacity: 0.6 } : null}>
        <NoteCanvas note={note} editable={false} />
      </View>

      {isDream && price > 0 && (
        <View style={s.strip}>
          <Bar value={saved / price} />
          <Text style={s.barText}>
            ادخرتِ {fmt(saved)} من {fmt(price)} ({Math.round((saved / price) * 100)}%)
          </Text>

          {!note.bought && (
            <View style={[s.cardActions, { marginTop: 6 }]}>
              {[1000, 5000, 10000].map((a) => (
                <TouchableOpacity key={a} style={s.miniBtn} onPress={() => bump(a)}>
                  <Text style={s.miniText}>+{String(a).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {note.targetDate && !note.bought ? (
            <Text style={[s.stripText, { marginTop: 6 }]}>
              {daysUntil(note.targetDate) < 0
                ? '⚠️ انتهى موعد الهدف ' + fmtDate(note.targetDate)
                : `🎯 قبل ${fmtDate(note.targetDate)} — يلزم ادخار ${fmt(
                    Math.ceil((price - saved) / monthsLeft(note.targetDate))
                  )} شهرياً`}
            </Text>
          ) : null}
        </View>
      )}

      {hasItems && (
        <View style={s.strip}>
          <Text style={s.stripTitle}>
            {note.type === 'recipe' ? '🥕 المكونات' : '✅ المهام'} ({doneCount}/{note.items.length})
          </Text>
          {note.items.map((it) => (
            <View key={it.id} style={s.itemRow}>
              <CheckBox
                on={it.done}
                onPress={() =>
                  onPatch(note.id, {
                    items: note.items.map((x) => (x.id === it.id ? { ...x, done: !x.done } : x)),
                  })
                }
              />
              <Text style={[s.itemText, it.done && s.itemDone]}>{it.text}</Text>
            </View>
          ))}
        </View>
      )}

      {note.type === 'recipe' && note.videos.length > 0 && (
        <View style={s.strip}>
          <Text style={s.stripTitle}>▶️ فيديوهات التحضير</Text>
          {note.videos.map((v, i) => (
            <TouchableOpacity key={v.id} style={s.linkBtn} onPress={() => openLink(v.url)}>
              <Text style={s.linkBtnText} numberOfLines={1}>▶️ شاهدي الفيديو {i + 1}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {note.reminderAt ? (
        <Text style={[s.barText, { marginTop: 6 }]}>
          ⏰ {fmtDateTime(note.reminderAt)} {reminderPast ? '(انتهى)' : ''}
        </Text>
      ) : null}

      {longBody && (
        <TouchableOpacity onPress={() => setOpen(!open)} style={{ marginTop: 6 }}>
          <Text style={[s.barText, { color: t.accent }]}>
            {open ? '▲ إخفاء النص' : '📖 عرض النص كاملاً'}
          </Text>
        </TouchableOpacity>
      )}
      {open && (
        <View style={s.strip}>
          <Text style={s.stripText}>{note.body}</Text>
        </View>
      )}

      <View style={s.cardActions}>
        {isDream && (
          <>
            <TouchableOpacity
              style={s.miniBtn}
              onPress={() => onPatch(note.id, { included: !note.included })}
            >
              <Text style={s.miniText}>{note.included ? '✅ محسوب' : '⬜ غير محسوب'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.miniBtn} onPress={toggleBought}>
              <Text style={s.miniText}>{note.bought ? '↩️ لم أشترِه' : '🛍️ اشتريته'}</Text>
            </TouchableOpacity>
          </>
        )}
        <TouchableOpacity style={s.miniBtn} onPress={() => onPatch(note.id, { pinned: !note.pinned })}>
          <Text style={s.miniText}>
            {isDream ? (note.pinned ? '⭐ مهم' : '☆ مهم') : note.pinned ? '📌 مثبّت' : '📍 تثبيت'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.miniBtn} onPress={() => onEdit(note)}>
          <Text style={s.miniText}>✏️ تعديل</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[s.miniBtn, { backgroundColor: t.danger }]} onPress={() => onDelete(note)}>
          <Text style={s.miniText}>🗑️ حذف</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/*  Study tools (eye category)                                         */
/* ------------------------------------------------------------------ */

function ExamModal({ visible, exam, onSave, onClose }) {
  const { s, t } = useApp();
  const [name, setName] = useState('');
  const [date, setDate] = useState(null);

  useEffect(() => {
    if (visible) {
      setName(exam ? exam.name : '');
      setDate(exam ? exam.date : null);
    }
  }, [visible]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={s.modalWrap}>
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <Text style={s.editorHeader}>⏳ موعد الامتحان</Text>
          <Text style={s.label}>اسم الامتحان</Text>
          <TextInput
            style={s.input}
            value={name}
            onChangeText={setName}
            placeholder="مثلاً: امتحان طب العيون"
            placeholderTextColor={t.placeholder}
            textAlign="right"
          />
          <Text style={s.label}>التاريخ</Text>
          <TouchableOpacity
            style={s.softBtn}
            onPress={() => pickDate(date, (d) => setDate(noon(d).toISOString()), true)}
          >
            <Text style={s.softBtnText}>{date ? fmtDate(date) : 'اختاري التاريخ'}</Text>
          </TouchableOpacity>
          <View style={s.btnRow}>
            <TouchableOpacity style={[s.bigBtn, s.cancelBtn]} onPress={onClose}>
              <Text style={s.bigBtnText}>إلغاء</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.bigBtn, s.saveBtn]}
              onPress={() => {
                if (!date) {
                  Alert.alert('اختاري التاريخ أولاً');
                  return;
                }
                onSave({ name: name.trim() || 'الامتحان', date });
              }}
            >
              <Text style={s.bigBtnText}>💾 حفظ</Text>
            </TouchableOpacity>
          </View>
          {exam ? (
            <TouchableOpacity
              style={[s.softBtn, { marginTop: 16, backgroundColor: t.danger }]}
              onPress={() => onSave(null)}
            >
              <Text style={s.softBtnText}>🗑️ حذف الموعد</Text>
            </TouchableOpacity>
          ) : null}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

function TimerModal({ visible, onClose }) {
  const { s } = useApp();
  const [mode, setMode] = useState('focus');
  const [secs, setSecs] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const endRef = useRef(0);
  const notifRef = useRef(null);

  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => {
      const left = Math.max(0, Math.round((endRef.current - Date.now()) / 1000));
      setSecs(left);
      if (left <= 0) {
        clearInterval(id);
        setRunning(false);
        Vibration.vibrate([0, 500, 300, 500]);
        Alert.alert(
          mode === 'focus' ? 'انتهى وقت المذاكرة 🎉' : 'انتهت الاستراحة ✨',
          mode === 'focus' ? 'خذي استراحة قصيرة 🍵' : 'هيا نكمل المذاكرة 📚'
        );
      }
    }, 500);
    return () => clearInterval(id);
  }, [running, mode]);

  const stopNotif = async () => {
    await cancelNotif(notifRef.current);
    notifRef.current = null;
  };

  const start = async () => {
    endRef.current = Date.now() + secs * 1000;
    setRunning(true);
    try {
      if (await ensureNotifPermission()) {
        notifRef.current = await scheduleAt(
          new Date(endRef.current),
          mode === 'focus' ? 'انتهى وقت المذاكرة 🎉' : 'انتهت الاستراحة ✨',
          'OuailMommy'
        );
      }
    } catch (e) {}
  };

  const pause = async () => {
    setRunning(false);
    await stopNotif();
  };

  const choose = async (m) => {
    setRunning(false);
    await stopNotif();
    setMode(m);
    setSecs(m === 'focus' ? 25 * 60 : 5 * 60);
  };

  const reset = async () => {
    setRunning(false);
    await stopNotif();
    setSecs(mode === 'focus' ? 25 * 60 : 5 * 60);
  };

  const mm = pad2(Math.floor(secs / 60));
  const ss = pad2(secs % 60);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={s.modalWrap}>
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <Text style={s.editorHeader}>🍅 مؤقت المذاكرة</Text>
          <View style={s.subTabs}>
            <TouchableOpacity
              style={[s.subTab, mode === 'focus' && s.subTabOn]}
              onPress={() => choose('focus')}
            >
              <Text style={s.subTabText}>📚 مذاكرة 25</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.subTab, mode === 'break' && s.subTabOn]}
              onPress={() => choose('break')}
            >
              <Text style={s.subTabText}>🍵 استراحة 5</Text>
            </TouchableOpacity>
          </View>

          <Text style={s.timerText}>{mm}:{ss}</Text>

          <View style={s.btnRow}>
            <TouchableOpacity style={[s.bigBtn, s.cancelBtn]} onPress={reset}>
              <Text style={s.bigBtnText}>↺ إعادة</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.bigBtn, s.saveBtn]}
              onPress={running ? pause : start}
            >
              <Text style={s.bigBtnText}>{running ? '⏸ إيقاف' : '▶️ ابدئي'}</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={[s.softBtn, { marginTop: 24 }]} onPress={onClose}>
            <Text style={s.softBtnText}>إغلاق (المؤقت يستمر)</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

function ReviewModal({ visible, cards, onMark, onClose }) {
  const { s } = useApp();
  const [queue, setQueue] = useState([]);
  const [i, setI] = useState(0);
  const [flip, setFlip] = useState(false);

  useEffect(() => {
    if (visible) {
      const unknown = cards.filter((c) => !c.known);
      setQueue((unknown.length ? unknown : cards).map((c) => c.id));
      setI(0);
      setFlip(false);
    }
  }, [visible]);

  const done = i >= queue.length;
  const card = done ? null : cards.find((c) => c.id === queue[i]);

  const next = (known) => {
    if (card && known) onMark(card.id, true);
    setI(i + 1);
    setFlip(false);
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={s.modalWrap}>
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <Text style={s.editorHeader}>🃏 مراجعة البطاقات</Text>
          {done || !card ? (
            <View style={s.empty}>
              <Text style={{ fontSize: 64 }}>🎉</Text>
              <Text style={s.emptyText}>أحسنتِ! أنهيتِ المراجعة</Text>
            </View>
          ) : (
            <>
              <Text style={s.barText}>{i + 1} / {queue.length}</Text>
              <TouchableOpacity activeOpacity={0.9} style={s.flash} onPress={() => setFlip(!flip)}>
                <Text style={s.flashText}>{flip ? card.a : card.q}</Text>
                <Text style={s.flashHint}>{flip ? 'الجواب' : 'اضغطي لرؤية الجواب 👆'}</Text>
              </TouchableOpacity>
              {flip && (
                <View style={s.btnRow}>
                  <TouchableOpacity style={[s.bigBtn, s.cancelBtn]} onPress={() => next(false)}>
                    <Text style={s.bigBtnText}>🔁 أعيديها</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[s.bigBtn, s.saveBtn]} onPress={() => next(true)}>
                    <Text style={s.bigBtnText}>✅ عرفتها</Text>
                  </TouchableOpacity>
                </View>
              )}
            </>
          )}
          <TouchableOpacity style={[s.softBtn, { marginTop: 24 }]} onPress={onClose}>
            <Text style={s.softBtnText}>إغلاق</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

function CardsView({ study, setStudy }) {
  const { s, t } = useApp();
  const [q, setQ] = useState('');
  const [a, setA] = useState('');
  const [reviewing, setReviewing] = useState(false);
  const cards = study.cards;
  const known = cards.filter((c) => c.known).length;

  const add = () => {
    if (!q.trim() || !a.trim()) {
      Alert.alert('اكتبي السؤال والجواب معاً');
      return;
    }
    setStudy({ ...study, cards: [{ id: uid(), q: q.trim(), a: a.trim(), known: false }, ...cards] });
    setQ('');
    setA('');
  };

  return (
    <View>
      <View style={s.panel}>
        <Text style={s.panelTitle}>🃏 بطاقة جديدة</Text>
        <TextInput
          style={[s.input, { marginTop: 8 }]}
          value={q}
          onChangeText={setQ}
          placeholder="السؤال"
          placeholderTextColor={t.placeholder}
          textAlign="right"
          multiline
        />
        <TextInput
          style={[s.input, { marginTop: 8 }]}
          value={a}
          onChangeText={setA}
          placeholder="الجواب"
          placeholderTextColor={t.placeholder}
          textAlign="right"
          multiline
        />
        <TouchableOpacity style={[s.softBtn, { marginTop: 10, backgroundColor: t.accent }]} onPress={add}>
          <Text style={[s.softBtnText, { color: t.onAccent }]}>＋ أضيفي البطاقة</Text>
        </TouchableOpacity>
      </View>

      {cards.length > 0 && (
        <>
          <Text style={s.barText}>عرفتِ {known} من {cards.length} بطاقة</Text>
          <Bar value={cards.length ? known / cards.length : 0} />
          <View style={[s.cardActions, { marginBottom: 12 }]}>
            <TouchableOpacity style={[s.miniBtn, { backgroundColor: t.chipOn }]} onPress={() => setReviewing(true)}>
              <Text style={s.miniText}>▶️ ابدئي المراجعة</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={s.miniBtn}
              onPress={() => setStudy({ ...study, cards: cards.map((c) => ({ ...c, known: false })) })}
            >
              <Text style={s.miniText}>↺ إعادة الكل</Text>
            </TouchableOpacity>
          </View>
        </>
      )}

      {cards.map((c) => (
        <View key={c.id} style={s.cardItem}>
          <Text style={s.cardQ}>{c.known ? '✅ ' : ''}{c.q}</Text>
          <Text style={s.cardA}>{c.a}</Text>
          <View style={s.cardActions}>
            <TouchableOpacity
              style={s.miniBtn}
              onPress={() =>
                setStudy({ ...study, cards: cards.map((x) => (x.id === c.id ? { ...x, known: !x.known } : x)) })
              }
            >
              <Text style={s.miniText}>{c.known ? 'أعيديها' : '✅ عرفتها'}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.miniBtn, { backgroundColor: t.danger }]}
              onPress={() =>
                Alert.alert('حذف البطاقة', 'هل أنتِ متأكدة؟', [
                  { text: 'لا', style: 'cancel' },
                  {
                    text: 'نعم',
                    style: 'destructive',
                    onPress: () => setStudy({ ...study, cards: cards.filter((x) => x.id !== c.id) }),
                  },
                ])
              }
            >
              <Text style={s.miniText}>🗑️ حذف</Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}

      <ReviewModal
        visible={reviewing}
        cards={cards}
        onMark={(id, k) =>
          setStudy({ ...study, cards: cards.map((x) => (x.id === id ? { ...x, known: k } : x)) })
        }
        onClose={() => setReviewing(false)}
      />
    </View>
  );
}

function TopicsView({ study, setStudy }) {
  const { s, t } = useApp();
  const topics = study.topics;
  const done = topics.filter((x) => x.done).length;
  const pct = topics.length ? Math.round((done / topics.length) * 100) : 0;

  return (
    <View>
      <View style={s.panel}>
        <Text style={s.panelTitle}>📋 المواضيع التي أنهيتها</Text>
        <Text style={s.bigText}>{done} من {topics.length} ({pct}%)</Text>
        <Bar value={topics.length ? done / topics.length : 0} />
      </View>

      <AddRow
        placeholder="أضيفي موضوعاً (مثلاً: تشريح القرنية)"
        onAdd={(text) => setStudy({ ...study, topics: [...topics, { id: uid(), text, done: false }] })}
      />

      {topics.map((tp) => (
        <View key={tp.id} style={[s.cardItem, s.itemRow, { marginTop: 8, marginBottom: 0 }]}>
          <CheckBox
            on={tp.done}
            onPress={() =>
              setStudy({ ...study, topics: topics.map((x) => (x.id === tp.id ? { ...x, done: !x.done } : x)) })
            }
          />
          <Text style={[s.itemText, tp.done && s.itemDone]}>{tp.text}</Text>
          <TouchableOpacity
            onPress={() => setStudy({ ...study, topics: topics.filter((x) => x.id !== tp.id) })}
          >
            <Text style={{ fontSize: 20, color: t.soft }}>✕</Text>
          </TouchableOpacity>
        </View>
      ))}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/*  Settings                                                           */
/* ------------------------------------------------------------------ */

function SettingsModal({ visible, onClose, theme, setTheme, lock, setLock, getBackup, applyBackup }) {
  const { s, t, guard } = useApp();

  const toggleLock = async () => {
    if (lock) {
      setLock(false);
      return;
    }
    try {
      const has = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      if (!has || !enrolled) {
        Alert.alert('فعّلي قفل الشاشة (بصمة أو رمز) في إعدادات الهاتف أولاً 🔒');
        return;
      }
      const ok = await guard(() =>
        LocalAuthentication.authenticateAsync({ promptMessage: 'تأكيد تفعيل القفل' })
      );
      if (ok && ok.success) setLock(true);
    } catch (e) {
      Alert.alert('تعذر تفعيل القفل');
    }
  };

  const exportBackup = () =>
    guard(async () => {
      try {
        const d = new Date();
        const stamp = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
        const uri = FileSystem.cacheDirectory + `OuailMommy-backup-${stamp}.json`;
        await FileSystem.writeAsStringAsync(uri, JSON.stringify(getBackup()));
        if (!(await Sharing.isAvailableAsync())) {
          Alert.alert('المشاركة غير متاحة على هذا الهاتف');
          return;
        }
        await Sharing.shareAsync(uri, {
          mimeType: 'application/json',
          dialogTitle: 'احفظي النسخة الاحتياطية (Drive أو واتساب أو تيليجرام)',
        });
      } catch (e) {
        Alert.alert('تعذر إنشاء النسخة الاحتياطية');
      }
    });

  const importBackup = () =>
    guard(async () => {
      try {
        const res = await DocumentPicker.getDocumentAsync({
          type: '*/*',
          copyToCacheDirectory: true,
        });
        if (res.canceled || !res.assets || !res.assets.length) return;
        const raw = await FileSystem.readAsStringAsync(res.assets[0].uri);
        const data = JSON.parse(raw);
        if (!data || data.app !== 'OuailMommy' || !Array.isArray(data.notes)) {
          Alert.alert('هذا الملف ليس نسخة احتياطية من OuailMommy');
          return;
        }
        Alert.alert(
          'استعادة النسخة',
          `تحتوي النسخة على ${data.notes.length} ملاحظة. ماذا تريدين؟`,
          [
            { text: 'إلغاء', style: 'cancel' },
            { text: 'دمج مع الحالي', onPress: () => applyBackup(data, 'merge') },
            {
              text: 'استبدال الكل',
              style: 'destructive',
              onPress: () => applyBackup(data, 'replace'),
            },
          ]
        );
      } catch (e) {
        Alert.alert('تعذر قراءة الملف');
      }
    });

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={s.modalWrap}>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }}>
          <Text style={s.editorHeader}>⚙️ الإعدادات</Text>

          <Text style={s.label}>المظهر 🎨</Text>
          <View style={[s.chipsRow, { gap: 14 }]}>
            {Object.keys(THEMES).map((k) => (
              <TouchableOpacity key={k} onPress={() => setTheme(k)} style={{ alignItems: 'center' }}>
                <View
                  style={[s.swatch, { backgroundColor: THEMES[k].swatch }, theme === k && s.swatchOn]}
                />
                <Text style={[s.barText, { marginTop: 4 }]}>{THEMES[k].name}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={s.label}>القفل 🔒</Text>
          <TouchableOpacity style={s.checkRow} onPress={toggleLock}>
            <Text style={s.checkText}>طلب البصمة أو الرمز عند فتح التطبيق</Text>
            <Text style={{ fontSize: 24 }}>{lock ? '✅' : '⬜'}</Text>
          </TouchableOpacity>

          <Text style={s.label}>النسخ الاحتياطي 💾</Text>
          <Text style={s.hint}>
            احفظي النسخة في مكان آمن (مثل Google Drive أو تيليجرام) حتى لا تضيع ملاحظاتك إذا غيرتِ الهاتف.
          </Text>
          <TouchableOpacity style={[s.softBtn, { marginBottom: 10 }]} onPress={exportBackup}>
            <Text style={s.softBtnText}>📤 حفظ نسخة احتياطية</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.softBtn} onPress={importBackup}>
            <Text style={s.softBtnText}>📥 استعادة من ملف</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[s.bigBtn, s.saveBtn, { marginTop: 30 }]} onPress={onClose}>
            <Text style={s.bigBtnText}>تم</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/*  Lock screen                                                        */
/* ------------------------------------------------------------------ */

function LockScreen({ onUnlock }) {
  const { s } = useApp();
  const busy = useRef(false);

  const tryAuth = async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      if (!enrolled) {
        onUnlock();
        return;
      }
      const res = await LocalAuthentication.authenticateAsync({
        promptMessage: 'افتحي OuailMommy',
        cancelLabel: 'إلغاء',
      });
      if (res.success) onUnlock();
    } catch (e) {
    } finally {
      busy.current = false;
    }
  };

  useEffect(() => {
    tryAuth();
  }, []);

  return (
    <View style={s.lockWrap}>
      <Text style={{ fontSize: 70 }}>🔒</Text>
      <Text style={s.lockTitle}>OuailMommy</Text>
      <TouchableOpacity style={[s.bigBtn, s.saveBtn, { marginTop: 30, alignSelf: 'stretch' }]} onPress={tryAuth}>
        <Text style={s.bigBtnText}>🔓 افتحي</Text>
      </TouchableOpacity>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/*  Games: crosswords (لعبوباتي)                                       */
/* ------------------------------------------------------------------ */

const THEME_CHOICES = [
  { id: 'mix', title: 'منوعات', emoji: '🌈', mains: [], fillers: null },
  { id: 'cartoon', title: 'عالم الكرتون', emoji: '🎬', mains: ['c'], fillers: ['g', 'f', 'n', 'u', 'w'] },
  { id: 'med', title: 'الطب والصحة', emoji: '🩺', mains: ['m'], fillers: ['e', 'x', 'n', 'f', 'g'] },
  { id: 'eye', title: 'طب العيون', emoji: '👁️', mains: ['e', 'm'], fillers: ['x', 'n', 'g'] },
  { id: 'sport', title: 'عالم الرياضة', emoji: '⚽', mains: ['s'], fillers: ['a', 'w', 'g', 'n'] },
  { id: 'dz', title: 'الجزائر بلدي', emoji: '🇩🇿', mains: ['a', 'f'], fillers: ['w', 'h', 'g', 'n', 's'] },
  { id: 'sci', title: 'علوم وفضاء', emoji: '🚀', mains: ['x', 'n'], fillers: ['g', 'w', 'm'] },
  { id: 'cult', title: 'ثقافة وتاريخ', emoji: '📚', mains: ['u', 'h', 'w'], fillers: ['g', 'a', 'x'] },
  { id: 'food', title: 'أكل وطبيعة', emoji: '🍓', mains: ['f', 'n', 'c'], fillers: ['g', 'u', 'w'] },
];

const gridCache = {};
const gridOf = (p) => gridCache[p.id] || (gridCache[p.id] = buildGrid(p));

const percentDone = (p, cells) => {
  const all = Object.values(gridOf(p).cells);
  if (!all.length || !cells) return 0;
  let ok = 0;
  all.forEach((c) => {
    if (cells[c.id] && keyOf(cells[c.id]) === keyOf(c.ch)) ok++;
  });
  return ok / all.length;
};

function CrosswordModal({ puzzle, saved, onProgress, onClose }) {
  const { s, t } = useApp();
  const G = useMemo(() => gridOf(puzzle), [puzzle]);
  const ordered = useMemo(
    () =>
      [...G.words].sort(
        (a, b) => (a.dir === b.dir ? 0 : a.dir === 'A' ? -1 : 1) || a.n - b.n
      ),
    [G]
  );

  const [cells, setCells] = useState((saved && saved.cells) || {});
  const first = ordered[0];
  const [sel, setSel] = useState(first ? first.ids[0] : '');
  const [dir, setDir] = useState(first ? first.dir : 'A');
  const [zoom, setZoom] = useState(34);
  const [check, setCheck] = useState(false);
  const inputRef = useRef(null);
  const hRef = useRef(null);
  const selRef = useRef(sel);
  const dirRef = useRef(dir);
  const solvedRef = useRef(!!(saved && saved.solved));
  selRef.current = sel;
  dirRef.current = dir;

  const wordFor = (id, d) => {
    const c = G.cells[id];
    if (!c) return null;
    const a = d === 'A' ? c.a : c.d;
    const b = d === 'A' ? c.d : c.a;
    const wi = a >= 0 ? a : b;
    return wi >= 0 ? G.words[wi] : null;
  };

  const cw = wordFor(sel, dir);
  const edir = cw ? cw.dir : dir;
  const inWord = {};
  if (cw) cw.ids.forEach((id) => (inWord[id] = true));

  const isRight = (id) => cells[id] && keyOf(cells[id]) === keyOf(G.cells[id].ch);
  const wordDone = (w) => w.ids.every((id) => isRight(id));
  const total = Object.keys(G.cells).length;
  const rightCount = Object.keys(G.cells).filter((id) => isRight(id)).length;

  /* save + detect completion */
  useEffect(() => {
    const done = total > 0 && rightCount === total;
    const timer = setTimeout(() => onProgress(cells, done || solvedRef.current), 300);
    if (done && !solvedRef.current) {
      solvedRef.current = true;
      Alert.alert('🎉🎉 أحسنتِ!', 'حللتِ اللغز بالكامل! 💖', [
        { text: 'لغز آخر', onPress: onClose },
        { text: 'تم' },
      ]);
    }
    return () => clearTimeout(timer);
  }, [cells]);

  const openKeyboard = () => {
    const i = inputRef.current;
    if (!i) return;
    i.blur();
    setTimeout(() => i.focus(), 60);
  };

  const onCell = (id) => {
    const c = G.cells[id];
    if (id === sel) {
      if (c.a >= 0 && c.d >= 0) setDir(edir === 'A' ? 'D' : 'A');
    } else {
      setSel(id);
      if (dir === 'A' && c.a < 0) setDir('D');
      else if (dir === 'D' && c.d < 0) setDir('A');
    }
    openKeyboard();
  };

  const onType = (text) => {
    let cur = selRef.current;
    let d = dirRef.current;
    const updates = {};
    Array.from(text || '').forEach((raw) => {
      const ch = normTyped(raw);
      if (!ch || !G.cells[cur]) return;
      updates[cur] = ch;
      const w = wordFor(cur, d);
      if (w) {
        const k = w.ids.indexOf(cur);
        if (k < w.ids.length - 1) cur = w.ids[k + 1];
        d = w.dir;
      }
    });
    if (Object.keys(updates).length) {
      selRef.current = cur;
      dirRef.current = d;
      setCells((p) => ({ ...p, ...updates }));
      setSel(cur);
      setDir(d);
    }
  };

  const onKey = (e) => {
    if (e.nativeEvent.key !== 'Backspace') return;
    const w = wordFor(sel, dir);
    if (cells[sel]) {
      setCells((p) => {
        const n = { ...p };
        delete n[sel];
        return n;
      });
    } else if (w) {
      const k = w.ids.indexOf(sel);
      if (k > 0) {
        const prev = w.ids[k - 1];
        setCells((p) => {
          const n = { ...p };
          delete n[prev];
          return n;
        });
        setSel(prev);
      }
    }
  };

  const selectWord = (w) => {
    const target = w.ids.find((id) => !cells[id]) || w.ids[0];
    setSel(target);
    setDir(w.dir);
    openKeyboard();
  };

  const step = (delta) => {
    if (!ordered.length) return;
    const idx = cw ? ordered.findIndex((w) => w.i === cw.i) : 0;
    selectWord(ordered[(idx + delta + ordered.length) % ordered.length]);
  };

  const revealLetter = () => {
    if (!G.cells[sel]) return;
    setCells((p) => ({ ...p, [sel]: G.cells[sel].ch }));
  };
  const revealWord = () => {
    if (!cw) return;
    setCells((p) => {
      const n = { ...p };
      cw.ids.forEach((id) => (n[id] = G.cells[id].ch));
      return n;
    });
  };
  const clearWrong = () =>
    setCells((p) => {
      const n = {};
      Object.keys(p).forEach((id) => {
        if (G.cells[id] && keyOf(p[id]) === keyOf(G.cells[id].ch)) n[id] = p[id];
      });
      return n;
    });
  const resetAll = () =>
    Alert.alert('البدء من جديد', 'سيتم مسح كل ما كتبتِه في هذا اللغز. متأكدة؟', [
      { text: 'لا', style: 'cancel' },
      {
        text: 'نعم',
        style: 'destructive',
        onPress: () => {
          solvedRef.current = false;
          setCells({});
        },
      },
    ]);

  const cs = zoom;
  const rowsArr = [];
  for (let r = 0; r < G.rows; r++) rowsArr.push(r);
  const colsArr = [];
  for (let x = 0; x < G.cols; x++) colsArr.push(x);

  const renderCell = (r, x) => {
    const id = r + ',' + x;
    const c = G.cells[id];
    if (!c) return <View key={x} style={{ width: cs, height: cs }} />;
    const letter = cells[id] || '';
    const isSel = id === sel;
    const inW = inWord[id];
    const wrong = check && letter && !isRight(id);
    const right = check && letter && isRight(id);
    return (
      <TouchableOpacity
        key={x}
        activeOpacity={0.8}
        onPress={() => onCell(id)}
        style={[
          s.cell,
          { width: cs, height: cs },
          inW && { backgroundColor: t.chipOn },
          isSel && { backgroundColor: t.accent, borderColor: t.accent },
        ]}
      >
        {c.num ? (
          <Text style={[s.cellNum, { fontSize: Math.max(8, cs * 0.27) }, isSel && { color: t.onAccent }]}>
            {c.num}
          </Text>
        ) : null}
        <Text
          style={[
            s.cellText,
            { fontSize: cs * 0.56 },
            isSel && { color: t.onAccent },
            wrong && { color: '#E53935' },
            right && !isSel && { color: '#2E9E5B' },
          ]}
        >
          {letter}
        </Text>
      </TouchableOpacity>
    );
  };

  const across = G.words.filter((w) => w.dir === 'A').sort((a, b) => a.n - b.n);
  const down = G.words.filter((w) => w.dir === 'D').sort((a, b) => a.n - b.n);

  const clueRow = (w) => (
    <TouchableOpacity key={w.i} style={s.itemRow} onPress={() => selectWord(w)}>
      <View style={[s.numBadge, cw && cw.i === w.i && { backgroundColor: t.accent }]}>
        <Text style={[s.numBadgeText, cw && cw.i === w.i && { color: t.onAccent }]}>{w.n}</Text>
      </View>
      <Text style={[s.itemText, wordDone(w) && s.itemDone]}>
        {wordDone(w) ? '✅ ' : ''}{w.clue} ({w.len})
      </Text>
    </TouchableOpacity>
  );

  const tool = (label, onPress, extra) => (
    <TouchableOpacity style={[s.toolChip, extra]} onPress={onPress}>
      <Text style={s.toolChipText}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={s.modalWrap}>
        <View style={{ paddingHorizontal: 12, paddingTop: 8 }}>
          <View style={[s.addRow, { justifyContent: 'space-between' }]}>
            <Text style={[s.panelTitle, { flex: 1 }]}>{puzzle.emoji} {puzzle.title}</Text>
            <TouchableOpacity style={s.headerBtn} onPress={onClose}>
              <Text style={{ fontSize: 18 }}>✖️</Text>
            </TouchableOpacity>
          </View>
          <Bar value={total ? rightCount / total : 0} />

          <View style={s.clueBar}>
            <TouchableOpacity onPress={() => step(-1)} style={s.clueArrow}>
              <Text style={s.clueArrowText}>▶</Text>
            </TouchableOpacity>
            <Text style={s.clueText} numberOfLines={3}>
              {cw
                ? `${cw.n} ${cw.dir === 'A' ? 'أفقي ⬅️' : 'عمودي ⬇️'} (${cw.len} حروف): ${cw.clue}`
                : 'اضغطي على أي مربع'}
            </Text>
            <TouchableOpacity onPress={() => step(1)} style={s.clueArrow}>
              <Text style={s.clueArrowText}>◀</Text>
            </TouchableOpacity>
          </View>

          <View style={s.toolRow}>
            {tool('⌨️ الكتابة', openKeyboard)}
            {tool('💡 حرف', revealLetter)}
            {tool('💡 كلمة', revealWord)}
            {tool(check ? '✔️ إخفاء التحقق' : '✔️ تحقق', () => setCheck(!check), check && { backgroundColor: t.highlight })}
            {tool('🧹 الأخطاء', clearWrong)}
            {tool('➕', () => setZoom(Math.min(52, zoom + 6)))}
            {tool('➖', () => setZoom(Math.max(22, zoom - 6)))}
            {tool('↺ من جديد', resetAll)}
          </View>

          <TextInput
            ref={inputRef}
            value=""
            onChangeText={onType}
            onKeyPress={onKey}
            autoCorrect={false}
            autoCapitalize="none"
            spellCheck={false}
            caretHidden
            contextMenuHidden
            importantForAutofill="no"
            style={{ position: 'absolute', top: 0, left: 0, width: 1, height: 1, opacity: 0 }}
          />
        </View>

        <ScrollView contentContainerStyle={{ paddingBottom: 380 }} keyboardShouldPersistTaps="always">
          <ScrollView
            horizontal
            ref={hRef}
            onContentSizeChange={(w) => hRef.current && hRef.current.scrollTo({ x: w, animated: false })}
            keyboardShouldPersistTaps="always"
            showsHorizontalScrollIndicator
          >
            <View style={{ padding: 10 }}>
              {rowsArr.map((r) => (
                <View key={r} style={{ flexDirection: 'row-reverse' }}>
                  {colsArr.map((x) => renderCell(r, x))}
                </View>
              ))}
            </View>
          </ScrollView>

          <View style={{ paddingHorizontal: 14 }}>
            <Text style={s.label}>⬅️ أفقي</Text>
            {across.map(clueRow)}
            <Text style={s.label}>⬇️ عمودي</Text>
            {down.map(clueRow)}
            <TouchableOpacity style={[s.softBtn, { marginTop: 20 }]} onPress={onClose}>
              <Text style={s.softBtnText}>📚 اختاري لغزاً آخر (تقدمك محفوظ)</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

function GamesView({ games, setGames }) {
  const { s, t } = useApp();
  const [playing, setPlaying] = useState(null);
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);

  const all = PUZZLES.concat(games.custom || []);
  const current = playing ? all.find((p) => p.id === playing) : null;

  const saveProgress = (id, cells, solved) =>
    setGames((g) => ({ ...g, progress: { ...g.progress, [id]: { cells, solved } } }));

  const resetPuzzle = (p) =>
    Alert.alert('البدء من جديد', `مسح تقدمك في «${p.title}»؟`, [
      { text: 'لا', style: 'cancel' },
      {
        text: 'نعم',
        style: 'destructive',
        onPress: () =>
          setGames((g) => {
            const pr = { ...g.progress };
            delete pr[p.id];
            return { ...g, progress: pr };
          }),
      },
    ]);

  const removeCustom = (p) =>
    Alert.alert('حذف اللغز', 'هل أنتِ متأكدة؟', [
      { text: 'لا', style: 'cancel' },
      {
        text: 'نعم',
        style: 'destructive',
        onPress: () =>
          setGames((g) => {
            const pr = { ...g.progress };
            delete pr[p.id];
            return { ...g, progress: pr, custom: g.custom.filter((x) => x.id !== p.id) };
          }),
      },
    ]);

  const makeNew = (choice) => {
    setPicking(false);
    setBusy(true);
    setTimeout(() => {
      try {
        let res = null;
        for (let k = 0; k < 3 && !res; k++) {
          const cand = generatePuzzle(BANK, {
            size: 15,
            mains: choice.mains,
            fillers: choice.fillers,
            timeMs: 2500,
            minTries: 30,
            mainBonus: choice.mains.length ? 7 : 0,
          });
          if (verifyPuzzle(cand).length === 0 && cand.words.length >= 25) res = cand;
        }
        if (!res) {
          Alert.alert('تعذر إنشاء لغز، حاولي مرة أخرى');
        } else {
          const p = {
            id: 'c' + uid(),
            title: choice.title + ' (عشوائي)',
            emoji: '🎲',
            rows: res.rows,
            cols: res.cols,
            words: res.words.map((w) => ({ dir: w.dir, r: w.r, x: w.x, ans: w.ans, clue: w.clue })),
          };
          setGames((g) => ({ ...g, custom: [p, ...(g.custom || [])].slice(0, 12) }));
          setPlaying(p.id);
        }
      } catch (e) {
        Alert.alert('تعذر إنشاء لغز، حاولي مرة أخرى');
      }
      setBusy(false);
    }, 80);
  };

  return (
    <View>
      <View style={s.panel}>
        <Text style={s.panelTitle}>🎮 لعبوباتي — الكلمات المتقاطعة</Text>
        <Text style={[s.stripText, { marginTop: 4 }]}>
          اضغطي على المربع ثم اكتبي الحرف بلوحة المفاتيح. تقدمك يُحفظ تلقائياً، وإذا كان اللغز صعباً اختاري لغزاً آخر أو أنشئي لغزاً جديداً.
        </Text>
        <TouchableOpacity
          style={[s.softBtn, { marginTop: 10, backgroundColor: t.accent }]}
          onPress={() => setPicking(!picking)}
          disabled={busy}
        >
          <Text style={[s.softBtnText, { color: t.onAccent }]}>
            {busy ? '⏳ جاري تحضير لغز جديد…' : '🎲 لغز جديد بكلمات مختلفة'}
          </Text>
        </TouchableOpacity>
        {picking && (
          <View style={[s.chipsRow, { marginTop: 10 }]}>
            {THEME_CHOICES.map((c) => (
              <TouchableOpacity key={c.id} style={s.chip} onPress={() => makeNew(c)}>
                <Text style={s.chipText}>{c.emoji} {c.title}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>

      {all.map((p) => {
        const pr = games.progress[p.id];
        const pct = pr ? percentDone(p, pr.cells) : 0;
        const started = pr && Object.keys(pr.cells || {}).length > 0;
        return (
          <View key={p.id} style={s.cardItem}>
            <Text style={s.cardQ}>
              {p.emoji} {p.title} {pr && pr.solved ? '✅' : ''}
            </Text>
            <Text style={s.cardA}>
              {p.words.length} كلمة · {p.rows}×{p.cols} ·{' '}
              {pr && pr.solved ? 'محلول' : started ? `قيد اللعب ${Math.round(pct * 100)}%` : 'جديد'}
            </Text>
            {started ? <Bar value={pct} /> : null}
            <View style={s.cardActions}>
              <TouchableOpacity
                style={[s.miniBtn, { backgroundColor: t.chipOn }]}
                onPress={() => setPlaying(p.id)}
              >
                <Text style={s.miniText}>{started ? '▶️ متابعة' : '▶️ ابدئي'}</Text>
              </TouchableOpacity>
              {started ? (
                <TouchableOpacity style={s.miniBtn} onPress={() => resetPuzzle(p)}>
                  <Text style={s.miniText}>🔄 من جديد</Text>
                </TouchableOpacity>
              ) : null}
              {p.id.charAt(0) === 'c' ? (
                <TouchableOpacity
                  style={[s.miniBtn, { backgroundColor: t.danger }]}
                  onPress={() => removeCustom(p)}
                >
                  <Text style={s.miniText}>🗑️ حذف</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>
        );
      })}

      {current && (
        <CrosswordModal
          key={current.id}
          puzzle={current}
          saved={games.progress[current.id]}
          onProgress={(cells, solved) => saveProgress(current.id, cells, solved)}
          onClose={() => setPlaying(null)}
        />
      )}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/*  App                                                                */
/* ------------------------------------------------------------------ */

export default function App() {
  const [notes, setNotes] = useState([]);
  const [study, setStudyState] = useState(DEFAULT_STUDY);
  const [games, setGames] = useState({ progress: {}, custom: [] });
  const [months, setMonths] = useState(12);
  const [themeKey, setThemeKey] = useState('pink');
  const [lock, setLock] = useState(false);
  const [locked, setLocked] = useState(false);
  const [tab, setTab] = useState('dream');
  const [sub, setSub] = useState('notes');
  const [editing, setEditing] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [query, setQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showTimer, setShowTimer] = useState(false);
  const [showExam, setShowExam] = useState(false);

  const savedRef = useRef({});
  const suppress = useRef(false);
  const bgAt = useRef(0);
  const lockRef = useRef(false);
  lockRef.current = lock;

  const t = THEMES[themeKey] || THEMES.pink;
  const s = useMemo(() => makeStyles(t), [themeKey]);

  const guard = async (fn) => {
    suppress.current = true;
    try {
      return await fn();
    } finally {
      setTimeout(() => {
        suppress.current = false;
      }, 1500);
    }
  };

  /* ---------- load ---------- */
  useEffect(() => {
    (async () => {
      let loadedNotes = [];
      let settings = {};
      let st = DEFAULT_STUDY;
      let gm = { progress: {}, custom: [] };
      try {
        const idxRaw = await AsyncStorage.getItem(K_INDEX);
        if (idxRaw) {
          const ids = JSON.parse(idxRaw);
          const pairs = await AsyncStorage.multiGet(ids.map((i) => K_NOTE + i));
          loadedNotes = pairs.map(([, v]) => (v ? norm(JSON.parse(v)) : null)).filter(Boolean);
          const saved = {};
          loadedNotes.forEach((n) => {
            saved[n.id] = n;
          });
          savedRef.current = saved;
        } else {
          const old = await AsyncStorage.getItem(K_OLD);
          if (old) {
            const d = JSON.parse(old);
            loadedNotes = (d.notes || []).map(norm);
            settings.months = d.months;
          }
        }
        const sRaw = await AsyncStorage.getItem(K_SETTINGS);
        if (sRaw) settings = { ...settings, ...JSON.parse(sRaw) };
        const stRaw = await AsyncStorage.getItem(K_STUDY);
        if (stRaw) st = { ...DEFAULT_STUDY, ...JSON.parse(stRaw) };
        const gRaw = await AsyncStorage.getItem(K_GAMES);
        if (gRaw) gm = { ...gm, ...JSON.parse(gRaw) };
      } catch (e) {}
      setNotes(loadedNotes);
      setStudyState(st);
      setGames(gm);
      if (settings.months) setMonths(settings.months);
      if (settings.theme && THEMES[settings.theme]) setThemeKey(settings.theme);
      if (settings.lock) {
        setLock(true);
        setLocked(true);
      }
      setLoaded(true);
    })();
  }, []);

  /* ---------- save notes (one storage row per note) ---------- */
  useEffect(() => {
    if (!loaded) return;
    const prev = savedRef.current;
    const next = {};
    const writes = [];
    notes.forEach((n) => {
      next[n.id] = n;
      if (prev[n.id] !== n) writes.push([K_NOTE + n.id, JSON.stringify(n)]);
    });
    const removed = Object.keys(prev).filter((id) => !next[id]).map((id) => K_NOTE + id);
    savedRef.current = next;
    (async () => {
      try {
        if (writes.length) await AsyncStorage.multiSet(writes);
        if (removed.length) await AsyncStorage.multiRemove(removed);
        await AsyncStorage.setItem(K_INDEX, JSON.stringify(notes.map((n) => n.id)));
      } catch (e) {
        Alert.alert('تعذر الحفظ — قد تكون الذاكرة ممتلئة بالصور');
      }
    })();
  }, [notes, loaded]);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(K_SETTINGS, JSON.stringify({ months, theme: themeKey, lock })).catch(() => {});
  }, [months, themeKey, lock, loaded]);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(K_STUDY, JSON.stringify(study)).catch(() => {});
  }, [study, loaded]);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(K_GAMES, JSON.stringify(games)).catch(() => {});
  }, [games, loaded]);

  /* ---------- auto lock when coming back after a while ---------- */
  useEffect(() => {
    const sub2 = AppState.addEventListener('change', (st) => {
      if (st === 'background') {
        bgAt.current = Date.now();
      } else if (st === 'active') {
        if (lockRef.current && !suppress.current && bgAt.current && Date.now() - bgAt.current > 30000) {
          setLocked(true);
        }
        bgAt.current = 0;
      }
    });
    return () => sub2.remove();
  }, []);

  /* ---------- note actions ---------- */
  const patchNote = (id, patch) =>
    setNotes((all) => all.map((n) => (n.id === id ? { ...n, ...patch } : n)));

  const saveNote = async (note) => {
    let finalNote = { ...note };
    const old = notes.find((n) => n.id === note.id);
    if (old && old.notifId) {
      await cancelNotif(old.notifId);
    }
    finalNote.notifId = null;
    if (finalNote.reminderAt && new Date(finalNote.reminderAt) > new Date()) {
      try {
        if (await ensureNotifPermission()) {
          finalNote.notifId = await scheduleAt(
            new Date(finalNote.reminderAt),
            finalNote.title || 'تذكير 💖',
            'OuailMommy'
          );
        } else {
          Alert.alert('لم يتم السماح بالإشعارات، لذلك لن يصلكِ التذكير. فعّليها من إعدادات الهاتف.');
        }
      } catch (e) {
        Alert.alert('تعذر ضبط التذكير');
      }
    }
    setNotes((all) => {
      const exists = all.some((n) => n.id === finalNote.id);
      return exists
        ? all.map((n) => (n.id === finalNote.id ? finalNote : n))
        : [finalNote, ...all];
    });
    setEditing(null);
  };

  const deleteNote = (note) =>
    Alert.alert('حذف الملاحظة', 'هل أنتِ متأكدة؟ 🥺', [
      { text: 'لا', style: 'cancel' },
      {
        text: 'نعم، احذفي',
        style: 'destructive',
        onPress: () => {
          cancelNotif(note.notifId);
          setNotes((all) => all.filter((n) => n.id !== note.id));
        },
      },
    ]);

  const setStudy = (v) => setStudyState(v);

  /* ---------- backup ---------- */
  const getBackup = () => ({
    app: 'OuailMommy',
    version: 2,
    exportedAt: new Date().toISOString(),
    notes,
    study,
    games,
    months,
    theme: themeKey,
  });

  const applyBackup = async (data, mode) => {
    try {
      const incoming = data.notes.map(norm).map((n) => ({ ...n, notifId: null }));
      const inStudy = { ...DEFAULT_STUDY, ...(data.study || {}) };
      for (const n of notes) await cancelNotif(n.notifId);

      const inGames = { progress: {}, custom: [], ...(data.games || {}) };
      let merged;
      if (mode === 'replace') {
        merged = incoming;
        setStudyState(inStudy);
        setGames(inGames);
        if (data.months) setMonths(data.months);
      } else {
        const have = new Set(notes.map((n) => n.id));
        merged = [...notes.map((n) => ({ ...n, notifId: null })), ...incoming.filter((n) => !have.has(n.id))];
        const cardIds = new Set(study.cards.map((c) => c.id));
        const topicIds = new Set(study.topics.map((c) => c.id));
        setGames({
          progress: { ...inGames.progress, ...games.progress },
          custom: [
            ...games.custom,
            ...inGames.custom.filter((c) => !games.custom.some((x) => x.id === c.id)),
          ].slice(0, 12),
        });
        setStudyState({
          cards: [...study.cards, ...inStudy.cards.filter((c) => !cardIds.has(c.id))],
          topics: [...study.topics, ...inStudy.topics.filter((c) => !topicIds.has(c.id))],
          exam: study.exam || inStudy.exam,
        });
      }

      // put the reminders back
      if (merged.some((n) => n.reminderAt && new Date(n.reminderAt) > new Date())) {
        if (await ensureNotifPermission()) {
          for (const n of merged) {
            if (n.reminderAt && new Date(n.reminderAt) > new Date()) {
              try {
                n.notifId = await scheduleAt(new Date(n.reminderAt), n.title || 'تذكير 💖', 'OuailMommy');
              } catch (e) {}
            }
          }
        }
      }
      setNotes(merged);
      Alert.alert('تمت الاستعادة ✅');
    } catch (e) {
      Alert.alert('تعذرت الاستعادة');
    }
  };

  /* ---------- list for the current tab ---------- */
  const current = CATEGORIES.find((c) => c.id === tab);
  const tabNotes = notes.filter((n) => n.type === tab);

  const q = query.trim().toLowerCase();
  const list = tabNotes
    .filter((n) => {
      if (!q) return true;
      const hay = [n.title, n.body, n.link, ...n.items.map((i) => i.text)].join(' ').toLowerCase();
      return hay.includes(q);
    })
    .map((n, idx) => ({ n, idx }))
    .sort((a, b) => (b.n.pinned ? 1 : 0) - (a.n.pinned ? 1 : 0) || a.idx - b.idx)
    .map((x) => x.n);

  const ctx = { t, s, guard };

  /* ---------- study header (eye tab) ---------- */
  const exam = study.exam;
  const examDays = exam ? daysUntil(exam.date) : 0;

  const renderEyeTop = () => (
    <View>
      <View style={s.panel}>
        <Text style={s.panelTitle}>⏳ العد التنازلي للامتحان</Text>
        {exam ? (
          <Text style={s.bigText}>
            {exam.name}:{' '}
            {examDays > 0 ? `باقي ${examDays} يوم` : examDays === 0 ? 'اليوم! بالتوفيق 🍀' : 'انتهى الموعد'}
          </Text>
        ) : (
          <Text style={[s.stripText, { marginTop: 4 }]}>لم تحددي موعداً بعد</Text>
        )}
        <View style={s.cardActions}>
          <TouchableOpacity style={s.miniBtn} onPress={() => setShowExam(true)}>
            <Text style={s.miniText}>{exam ? '✏️ تعديل الموعد' : '＋ حددي موعد الامتحان'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.miniBtn} onPress={() => setShowTimer(true)}>
            <Text style={s.miniText}>🍅 مؤقت المذاكرة</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={s.subTabs}>
        {[
          { id: 'notes', label: '📝 ملاحظات' },
          { id: 'cards', label: '🃏 بطاقات' },
          { id: 'topics', label: '📋 المواضيع' },
        ].map((x) => (
          <TouchableOpacity
            key={x.id}
            style={[s.subTab, sub === x.id && s.subTabOn]}
            onPress={() => setSub(x.id)}
          >
            <Text style={s.subTabText}>{x.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const showNotesList = tab !== 'games' && (tab !== 'eye' || sub === 'notes');

  if (!loaded) {
    return (
      <AppCtx.Provider value={ctx}>
        <View style={s.root} />
      </AppCtx.Provider>
    );
  }

  return (
    <AppCtx.Provider value={ctx}>
      <SafeAreaView style={s.root}>
        <StatusBar barStyle={t.bar} backgroundColor={t.header} />

        <View style={s.header}>
          <Text style={s.appName}>🎀 OuailMommy 🎀</Text>
          <View style={s.headerBtns}>
            <TouchableOpacity style={s.headerBtn} onPress={() => setShowSettings(true)}>
              <Text style={{ fontSize: 20 }}>⚙️</Text>
            </TouchableOpacity>
            {tab !== 'games' && (
              <TouchableOpacity
                style={s.headerBtn}
                onPress={() => {
                  if (showSearch) setQuery('');
                  setShowSearch(!showSearch);
                }}
              >
                <Text style={{ fontSize: 20 }}>{showSearch ? '✖️' : '🔍'}</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {showSearch && tab !== 'games' && (
          <TextInput
            style={s.searchBox}
            value={query}
            onChangeText={setQuery}
            placeholder="ابحثي في هذا القسم…"
            placeholderTextColor={t.placeholder}
            textAlign="right"
            autoFocus
          />
        )}

        <View style={s.tabs}>
          {CATEGORIES.map((c) => (
            <TouchableOpacity
              key={c.id}
              style={[s.tab, tab === c.id && s.tabOn]}
              onPress={() => setTab(c.id)}
            >
              <Text style={s.tabEmoji}>{c.emoji}</Text>
              <Text style={[s.tabText, tab === c.id && s.tabTextOn]}>{c.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 110 }} keyboardShouldPersistTaps="handled">
          {tab === 'dream' && <Summary notes={tabNotes} months={months} setMonths={setMonths} />}
          {tab === 'eye' && renderEyeTop()}
          {tab === 'eye' && sub === 'cards' && <CardsView study={study} setStudy={setStudy} />}
          {tab === 'eye' && sub === 'topics' && <TopicsView study={study} setStudy={setStudy} />}
          {tab === 'games' && <GamesView games={games} setGames={setGames} />}

          {showNotesList &&
            (list.length === 0 ? (
              <View style={s.empty}>
                <Text style={{ fontSize: 54 }}>{current.emoji}</Text>
                <Text style={s.emptyText}>
                  {q ? 'لا توجد نتائج' : 'لا توجد ملاحظات بعد\nاضغطي + للإضافة'}
                </Text>
              </View>
            ) : (
              list.map((n) => (
                <NoteCard
                  key={n.id}
                  note={n}
                  onEdit={(x) => setEditing({ note: x, isNew: false })}
                  onDelete={deleteNote}
                  onPatch={patchNote}
                />
              ))
            ))}
        </ScrollView>

        {showNotesList && (
          <TouchableOpacity
            style={s.fab}
            onPress={() => setEditing({ note: newNote(tab), isNew: true })}
          >
            <Text style={s.fabText}>＋</Text>
          </TouchableOpacity>
        )}

        {editing && (
          <Editor
            key={editing.note.id}
            initial={editing.note}
            isNew={editing.isNew}
            onSave={saveNote}
            onCancel={() => setEditing(null)}
          />
        )}

        <ExamModal
          visible={showExam}
          exam={exam}
          onClose={() => setShowExam(false)}
          onSave={(e) => {
            setStudy({ ...study, exam: e });
            setShowExam(false);
          }}
        />
        <TimerModal visible={showTimer} onClose={() => setShowTimer(false)} />

        <SettingsModal
          visible={showSettings}
          onClose={() => setShowSettings(false)}
          theme={themeKey}
          setTheme={setThemeKey}
          lock={lock}
          setLock={setLock}
          getBackup={getBackup}
          applyBackup={applyBackup}
        />

        <Modal visible={locked} animationType="fade" onRequestClose={() => {}}>
          <LockScreen onUnlock={() => setLocked(false)} />
        </Modal>
      </SafeAreaView>
    </AppCtx.Provider>
  );
}
