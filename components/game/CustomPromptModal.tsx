import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { useT } from '../../i18n';
import { colors, fonts, scaleGradient, scaleStops } from '../../theme';
import { Button, Dialog } from './RoundDialogs';

/**
 * The captain writes their own prompt: the question plus what 1 and 10 mean.
 * Empty scale labels fall back to the placeholders ("Not at all" / "Completely").
 *
 * In landscape, Android types into its own full-screen editing box (with a
 * Next / Done key) rather than squeezing the keyboard under this popup. That
 * is the platform's normal landscape behaviour, and the popup is back when
 * the keyboard closes.
 */
export function CustomPromptModal(props: {
  visible: boolean;
  onCancel: () => void;
  onPlay: (text: string, low: string, high: string) => void;
}) {
  const t = useT();
  const [text, setText] = useState('');
  const [low, setLow] = useState('');
  const [high, setHigh] = useState('');
  // ComponentRef gives the type of the mounted text field, so .focus() is known.
  const lowRef = useRef<ComponentRef<typeof TextInput>>(null);
  const highRef = useRef<ComponentRef<typeof TextInput>>(null);

  // Start empty every time it opens.
  useEffect(() => {
    if (!props.visible) return;
    setText('');
    setLow('');
    setHigh('');
  }, [props.visible]);

  const ready = text.trim().length > 0;
  const play = () => {
    if (!ready) return;
    props.onPlay(text, low.trim() || t.custom.lowPlaceholder, high.trim() || t.custom.highPlaceholder);
  };

  return (
    <Dialog visible={props.visible} accent={colors.ice} onCancel={props.onCancel}>
      <Text style={styles.title}>{t.custom.title}</Text>
      <TextInput
        value={text}
        onChangeText={setText}
        placeholder={t.custom.questionPlaceholder}
        placeholderTextColor={colors.muted}
        accessibilityLabel={t.custom.question}
        style={[styles.input, styles.question]}
        multiline
        maxLength={140}
        submitBehavior="submit"
        returnKeyType="next"
        onSubmitEditing={() => lowRef.current?.focus()}
      />
      {/* The scale, as players will see it: 1 on the left, 10 on the right. */}
      <View style={styles.scale}>
        <Text style={styles.end}>1</Text>
        <TextInput
          ref={lowRef}
          value={low}
          onChangeText={setLow}
          placeholder={t.custom.lowPlaceholder}
          placeholderTextColor={colors.muted}
          accessibilityLabel={t.custom.low}
          style={[styles.input, styles.label]}
          maxLength={32}
          returnKeyType="next"
          onSubmitEditing={() => highRef.current?.focus()}
        />
        <LinearGradient
          colors={scaleGradient}
          locations={scaleStops}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.bar}
        />
        <TextInput
          ref={highRef}
          value={high}
          onChangeText={setHigh}
          placeholder={t.custom.highPlaceholder}
          placeholderTextColor={colors.muted}
          accessibilityLabel={t.custom.high}
          style={[styles.input, styles.label, { textAlign: 'right' }]}
          maxLength={32}
          returnKeyType="done"
          onSubmitEditing={play}
        />
        <Text style={styles.end}>10</Text>
      </View>
      <View style={styles.buttons}>
        <Button label={t.custom.cancel} onPress={props.onCancel} outline={colors.electric} />
        <Button label={t.custom.play} onPress={play} primary={colors.pink} disabled={!ready} />
      </View>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.displayBold, fontSize: 24, color: colors.ink },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.night,
    paddingHorizontal: 12,
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.ink,
  },
  question: { minHeight: 64, paddingVertical: 10, textAlignVertical: 'top' },
  scale: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  end: { fontFamily: fonts.displayBold, fontSize: 14, color: colors.muted },
  label: { width: 170, height: 42, fontSize: 14 },
  bar: { flex: 1, height: 6, borderRadius: 3 },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 4 },
});
