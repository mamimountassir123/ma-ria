import React, { useState } from 'react';
import { baseLang } from '@bhar/core';
import { answer, type AssistantAnswer } from '@bhar/core';
import { Badge, Button, Card, Chip, ChipRow, Field, Gap, Loading, Muted, Screen, Txt } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { loadForecast } from '@/lib/marine';
import { C, S, themed } from '@/lib/theme';

const KIND_STYLE = themed(() => ({ fact: { fg: C.deep, bg: C.foam }, forecast: { fg: C.ocean, bg: C.oceanBg }, observation: { fg: C.warn, bg: C.warnBg }, advice: { fg: C.ok, bg: C.okBg } } as const));
const EXAMPLES = {
  fr: ['Est-ce que la mer sera calme demain à Salé ?', 'Quelle technique choisir ce week-end à Agadir ?', 'Quand sera la prochaine pleine mer à Tanger ?', 'Rock fishing demain à Mohammedia ?', 'Compare Salé et Mohammedia demain', 'Quels poissons sont saisonniers à Dakhla ?'],
  ar: ['واش البحر غادي يكون هادئ غدا في سلا؟', 'أقصى المد القادم في طنجة', 'قارن سلا والمحمدية غدا', 'الصيد من الصخور غدا في أكادير'],
};

export default function Assistant() {
  const { t, lang, backend, place, refPlaceId } = useApp();
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState<{ q: string; a: AssistantAnswer }[]>([]);

  const ask = async (question: string) => {
    if (!question.trim()) return;
    setBusy(true);
    let a = await backend.assistant(question, lang, refPlaceId).catch(() => null);
    if (!a) {
      // Same engine on-device (demo mode or server unavailable) — still only BHAR data
      a = await answer(question, lang, {
        defaultPlaceId: refPlaceId,
        getForecast: (p) => loadForecast(p.lat, p.lon),
        calendar: await backend.listCalendar(),
        recentObservations: async (p) => (await backend.listObservations(p.region)).slice(0, 2).map((o) => ({ author: '@' + o.username, createdAt: o.observed_at, text: [o.sea_state, o.body].filter(Boolean).join(' — ') })),
      });
    }
    setHistory((h) => [{ q: question, a: a! }, ...h]);
    setQ('');
    setBusy(false);
  };

  return (
    <Screen noRefresh>
      <Field label={t('assistant.title')} value={q} onChangeText={setQ} placeholder={t('assistant.placeholder')} onSubmitEditing={() => ask(q)} returnKeyType="send" />
      <Button label={t('common.send')} onPress={() => ask(q)} disabled={busy} />
      <ChipRow>{EXAMPLES[baseLang(lang)].map((e) => <Chip key={e} label={e} onPress={() => ask(e)} />)}</ChipRow>
      {busy ? <Loading /> : null}
      {history.map((h, k) => (
        <Card key={k}>
          <Txt style={{ fontWeight: '800' }}>❓ {h.q}</Txt>
          <Gap h={S.sm} />
          {h.a.parts.map((p, j) => (
            <Card key={j} style={{ padding: S.md, backgroundColor: KIND_STYLE[p.kind].bg, borderWidth: 0 }}>
              <Badge label={t('assistant.' + p.kind)} fg={KIND_STYLE[p.kind].fg} bg={C.card} />
              <Txt style={{ marginTop: 4 }}>{p.text}</Txt>
            </Card>
          ))}
        </Card>
      ))}
      <Muted style={{ fontSize: 11 }}>{t('activity.disclaimer')} {t('risk.computed_note')}</Muted>
    </Screen>
  );
}
