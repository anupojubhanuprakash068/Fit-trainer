import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C, R } from '../theme';

export const Screen = ({ children, scroll = true, style, contentStyle }) => (
  <SafeAreaView style={[s.screen, style]} edges={['top', 'left', 'right']}>
    {scroll ? <ScrollView contentContainerStyle={[s.content, contentStyle]} keyboardShouldPersistTaps="handled">{children}</ScrollView>
      : <View style={[s.content, { flex: 1 }, contentStyle]}>{children}</View>}
  </SafeAreaView>
);
export const H1 = ({ children, style }) => <Text style={[s.h1, style]}>{children}</Text>;
export const H2 = ({ children, style }) => <Text style={[s.h2, style]}>{children}</Text>;
export const Txt = ({ children, dim, small, bold, color, style, center, ...r }) => (
  <Text {...r} style={[s.txt, dim && { color: C.dim }, small && { fontSize: 13 }, bold && { fontWeight: '700' }, color && { color }, center && { textAlign: 'center' }, style]}>{children}</Text>
);
export const Card = ({ children, style, onPress }) => onPress
  ? <TouchableOpacity activeOpacity={0.8} onPress={onPress} style={[s.card, style]}>{children}</TouchableOpacity>
  : <View style={[s.card, style]}>{children}</View>;
export const Row = ({ children, style }) => <View style={[{ flexDirection: 'row', alignItems: 'center' }, style]}>{children}</View>;
export const Gap = ({ h = 12 }) => <View style={{ height: h }} />;

export const Btn = ({ title, onPress, kind = 'primary', small, disabled, style }) => (
  <TouchableOpacity disabled={disabled} activeOpacity={0.8} onPress={onPress}
    style={[s.btn, kind === 'ghost' && s.btnGhost, kind === 'danger' && s.btnDanger, small && { paddingVertical: 10 }, disabled && { opacity: 0.4 }, style]}>
    <Text style={[s.btnTxt, kind !== 'primary' && { color: kind === 'danger' ? C.danger : C.text }, small && { fontSize: 14 }]}>{title}</Text>
  </TouchableOpacity>
);
export const Chip = ({ label, active, onPress, style }) => (
  <TouchableOpacity onPress={onPress} style={[s.chip, active && s.chipOn, style]}>
    <Text style={[s.chipTxt, active && { color: C.bg, fontWeight: '700' }]}>{label}</Text>
  </TouchableOpacity>
);
export const Wrap = ({ children, style }) => <View style={[{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, style]}>{children}</View>;

export const Field = ({ label, value, onChangeText, keyboardType, placeholder, suffix, secure, multiline }) => (
  <View style={{ marginBottom: 14 }}>
    {!!label && <Txt dim small style={{ marginBottom: 6 }}>{label}</Txt>}
    <View style={s.inputWrap}>
      <TextInput value={value == null ? '' : String(value)} onChangeText={onChangeText} keyboardType={keyboardType}
        placeholder={placeholder} placeholderTextColor={C.dim} secureTextEntry={secure} multiline={multiline}
        autoCapitalize="none" style={[s.input, multiline && { minHeight: 70, textAlignVertical: 'top' }]} />
      {!!suffix && <Text style={{ color: C.dim }}>{suffix}</Text>}
    </View>
  </View>
);

export const Stepper = ({ label, value, onChange, min = 0, max = 999, step = 1, unit = '' }) => (
  <View style={{ marginBottom: 14 }}>
    {!!label && <Txt dim small style={{ marginBottom: 6 }}>{label}</Txt>}
    <Row style={{ justifyContent: 'space-between' }}>
      <TouchableOpacity style={s.stepBtn} onPress={() => onChange(Math.max(min, +(value - step).toFixed(2)))}><Text style={s.stepTxt}>−</Text></TouchableOpacity>
      <Text style={s.stepVal}>{value}{unit}</Text>
      <TouchableOpacity style={s.stepBtn} onPress={() => onChange(Math.min(max, +(value + step).toFixed(2)))}><Text style={s.stepTxt}>+</Text></TouchableOpacity>
    </Row>
  </View>
);

export const Bar = ({ pct, color = C.accent, height = 8 }) => (
  <View style={{ height, borderRadius: height, backgroundColor: C.card2, overflow: 'hidden' }}>
    <View style={{ width: `${Math.max(0, Math.min(100, pct))}%`, height, backgroundColor: color }} />
  </View>
);

export const Stat = ({ label, value, sub, color = C.text, style }) => (
  <View style={[s.stat, style]}>
    <Text style={{ color: C.dim, fontSize: 12 }}>{label}</Text>
    <Text style={{ color, fontSize: 24, fontWeight: '800', marginTop: 2 }}>{value}</Text>
    {!!sub && <Text style={{ color: C.dim, fontSize: 11 }}>{sub}</Text>}
  </View>
);

export const BarChart = ({ data, height = 120, color = C.accent, format = (v) => v }) => {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', height, gap: 6 }}>
        {data.map((d, i) => (
          <View key={i} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height }}>
            <Text style={{ color: C.dim, fontSize: 10, marginBottom: 2 }}>{d.value ? format(d.value) : ''}</Text>
            <View style={{ width: '70%', height: Math.max(3, (d.value / max) * (height - 16)), backgroundColor: d.value ? color : C.card2, borderRadius: 5 }} />
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
        {data.map((d, i) => <Text key={i} style={{ flex: 1, textAlign: 'center', color: C.dim, fontSize: 10 }} numberOfLines={1}>{d.label}</Text>)}
      </View>
    </View>
  );
};

export const LineChart = ({ data, height = 130, color = C.info, format = (v) => v }) => {
  const [w, setW] = useState(0);
  if (!data.length) return <Txt dim small>No data yet.</Txt>;
  const vals = data.map((d) => d.value);
  const lo = Math.min(...vals), hi = Math.max(...vals);
  const span = hi - lo || 1;
  const padX = 14, padY = 16;
  const x = (i) => padX + (data.length === 1 ? (w - 2 * padX) / 2 : (i / (data.length - 1)) * (w - 2 * padX));
  const y = (v) => padY + (1 - (v - lo) / span) * (height - 2 * padY);
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: height + 18 }}>
      {w > 0 && data.slice(1).map((d, i) => {
        const x1 = x(i), y1 = y(data[i].value), x2 = x(i + 1), y2 = y(d.value);
        const len = Math.hypot(x2 - x1, y2 - y1);
        return <View key={`l${i}`} style={{ position: 'absolute', left: (x1 + x2) / 2 - len / 2, top: (y1 + y2) / 2 - 1, width: len, height: 2, backgroundColor: color, transform: [{ rotate: `${Math.atan2(y2 - y1, x2 - x1)}rad` }] }} />;
      })}
      {w > 0 && data.map((d, i) => (
        <View key={`p${i}`} style={{ position: 'absolute', left: x(i) - 4, top: y(d.value) - 4 }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
          {(i === 0 || i === data.length - 1 || d.value === hi) && <Text style={{ position: 'absolute', top: -14, left: -8, width: 32, textAlign: 'center', color: C.dim, fontSize: 10 }}>{format(d.value)}</Text>}
        </View>
      ))}
      <View style={{ position: 'absolute', top: height, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ color: C.dim, fontSize: 10 }}>{data[0].label}</Text>
        <Text style={{ color: C.dim, fontSize: 10 }}>{data[data.length - 1].label}</Text>
      </View>
    </View>
  );
};

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  content: { padding: 18, paddingBottom: 40 },
  h1: { color: C.text, fontSize: 28, fontWeight: '800', marginBottom: 4 },
  h2: { color: C.text, fontSize: 18, fontWeight: '700', marginBottom: 10, marginTop: 6 },
  txt: { color: C.text, fontSize: 15, lineHeight: 22 },
  card: { backgroundColor: C.card, borderRadius: R.lg, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: C.border },
  btn: { backgroundColor: C.accent, borderRadius: R.md, paddingVertical: 15, paddingHorizontal: 20, alignItems: 'center' },
  btnGhost: { backgroundColor: 'transparent', borderWidth: 1, borderColor: C.border },
  btnDanger: { backgroundColor: 'transparent', borderWidth: 1, borderColor: C.danger },
  btnTxt: { color: C.bg, fontWeight: '800', fontSize: 16 },
  chip: { paddingVertical: 9, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: C.border, backgroundColor: C.card },
  chipOn: { backgroundColor: C.accent, borderColor: C.accent },
  chipTxt: { color: C.text, fontSize: 14 },
  inputWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card2, borderRadius: R.md, paddingHorizontal: 14, borderWidth: 1, borderColor: C.border },
  input: { flex: 1, color: C.text, fontSize: 16, paddingVertical: 12 },
  stepBtn: { width: 52, height: 48, borderRadius: R.md, backgroundColor: C.card2, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.border },
  stepTxt: { color: C.text, fontSize: 24, fontWeight: '700' },
  stepVal: { color: C.text, fontSize: 22, fontWeight: '800' },
  stat: { flex: 1, backgroundColor: C.card, borderRadius: R.md, padding: 12, borderWidth: 1, borderColor: C.border },
});
