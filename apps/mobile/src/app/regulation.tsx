import React, { useEffect, useState } from 'react';
import { Linking } from 'react-native';
import type { RegulationRecord } from '@bhar/core';
import { Badge, Button, Card, Empty, Gap, Muted, Screen, Txt } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { C, S } from '@/lib/theme';

export default function Regulation() {
  const { t, backend } = useApp();
  const [list, setList] = useState<RegulationRecord[]>([]);
  useEffect(() => { backend.listRegulations().then(setList); }, [backend]);
  const status = (r: RegulationRecord) => r.verification === 'verified' ? 'reg.status.verified' : r.verification === 'outdated' ? 'reg.status.outdated' : 'reg.status.to_verify';
  return (
    <Screen title={t('reg.title')}>
      <Card style={{ backgroundColor: C.warnBg }}><Txt>{t('reg.disclaimer')}</Txt></Card>
      {list.length === 0 ? <Empty text={t('species.no_data')} /> : list.map((r) => (
        <Card key={r.id}>
          <Badge label={t(status(r))} fg={r.verification === 'verified' ? C.ok : C.warn} bg={r.verification === 'verified' ? C.okBg : C.warnBg} />
          <Gap h={S.sm} />
          <Txt style={{ fontWeight: '700' }}>{r.title}</Txt>
          <Muted>{t('reg.scope')} : {r.scope}</Muted>
          {/* Values are displayed ONLY when verified with an official source and a date */}
          {r.verification === 'verified' && r.value ? <Txt style={{ fontWeight: '800', marginTop: 4 }}>{r.value}</Txt> : null}
          {r.verification === 'verified' ? <Muted>{t('reg.verified_on')} : {r.verifiedAt}</Muted> : null}
          {r.officialSource ? (
            <>
              <Gap h={S.sm} />
              <Muted>{t('reg.source')} : {r.officialSource.title}</Muted>
              {r.officialSource.note ? <Muted style={{ fontSize: 11 }}>{r.officialSource.note}</Muted> : null}
              <Gap h={S.sm} />
              <Button small kind="ghost" label={`↗ ${t('ui.open_source')}`} onPress={() => { Linking.openURL(r.officialSource!.url).catch(() => {}); }} />
            </>
          ) : null}
        </Card>
      ))}
      <Card>
        <Txt style={{ fontWeight: '700' }}>{t('reg.dpm')}</Txt>
        <Gap h={S.sm} />
        <Button small kind="ghost" label="↗ www.mpm.gov.ma" onPress={() => { Linking.openURL('https://www.mpm.gov.ma').catch(() => {}); }} />
      </Card>
    </Screen>
  );
}
