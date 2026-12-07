import React, { useEffect, useState } from 'react';
import { Image, View, useWindowDimensions } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { PHONE_COUNTRIES, baseLang, isValidEmail, isValidEmailOtp, isValidOtp, normalizePhone, phoneCountryById } from '@bhar/core';
import { Button, Card, Chip, ChipRow, Field, Gap, Muted, Screen, Txt } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import type { AuthMethods, OAuthProvider } from '@/lib/backend/types';
import { C, S } from '@/lib/theme';

type Method = 'phone' | 'email';

export default function Auth() {
  const { t, backend, lang } = useApp();
  const params = useLocalSearchParams<{ mode?: string }>();
  // Petit écran (téléphone compact) → logo et titre plus petits ; grand écran → taille normale.
  const { width: winW, height: winH } = useWindowDimensions();
  const compact = winH < 700 || winW < 360;
  const logo = compact ? 64 : 88;
  const titleSize = compact ? 26 : 32;
  // E-mail first: a code by e-mail is free, SMS is not. The phone option only appears when switched on in Supabase.
  const [method, setMethod] = useState<Method>('email');
  const [mode, setMode] = useState<'code' | 'in' | 'reset' | 'update'>(params.mode === 'update' ? 'update' : 'code');
  const [methods, setMethods] = useState<AuthMethods | null>(null);
  const [emailSentTo, setEmailSentTo] = useState<string | null>(null);
  useEffect(() => { backend.authMethods().then(setMethods); }, [backend]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null); // E.164 number the SMS was sent to
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // "Resend the code": Supabase refuses a new code within 60 s (max_frequency), so the button waits.
  const RESEND_S = 60;
  const [resendAt, setResendAt] = useState(0);
  const [nowTick, setNowTick] = useState(Date.now());
  useEffect(() => {
    if (!resendAt || nowTick >= resendAt) return;
    const id = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(id);
  }, [resendAt, nowTick]);
  const resendLeft = Math.max(0, Math.ceil((resendAt - nowTick) / 1000));
  const [countryId, setCountryId] = useState('MA');
  const country = phoneCountryById(countryId) ?? PHONE_COUNTRIES[0];
  const countryName = (c: (typeof PHONE_COUNTRIES)[number]) => (baseLang(lang) === 'ar' ? c.name.ar : lang === 'en' ? c.name.en : c.name.fr);

  // Errors thrown with an i18n key (e.g. 'auth.phone_invalid') are translated; provider messages shown as is.
  const showError = (e: unknown) => {
    const m = (e as Error).message ?? String(e);
    if (m.startsWith('auth.')) return setErr(t(m));
    // Messages Supabase courants → texte compréhensible (le message brut reste visible pour les autres cas).
    if (/phone provider|sms|phone signups/i.test(m)) return setErr(t('auth.sms_unavailable'));
    if (/email rate limit|over_email_send_rate/i.test(m)) return setErr(t('auth.email_unavailable'));
    if (/error sending .*email/i.test(m)) return setErr(t('auth.email_send_failed'));
    if (/provider is not enabled|unsupported provider/i.test(m)) return setErr(t('auth.provider_disabled'));
    if (/token has expired|invalid.*(otp|token)/i.test(m)) return setErr(t('auth.code_wrong'));
    if (/only request this after|security purposes|over_request_rate|rate limit/i.test(m)) return setErr(t('auth.too_soon'));
    if (/invalid login credentials/i.test(m)) return setErr(t('auth.invalid_credentials'));
    if (/email not confirmed/i.test(m)) return setErr(t('auth.email_not_confirmed'));
    setErr(m);
  };
  const run = async (fn: () => Promise<void>) => {
    setErr(null); setMsg(null); setBusy(true);
    try { await fn(); } catch (e) { showError(e); }
    setBusy(false);
  };

  const withProvider = (p: OAuthProvider) => run(async () => {
    const r = await backend.signInWithProvider(p, lang);
    if (r === 'signed_in') router.replace('/');
    else if (r === 'cancelled') setMsg(t('auth.cancelled'));
  });

  const sendCode = () => run(async () => {
    const e164 = normalizePhone(phone, country.dial);
    if (!e164) throw new Error('auth.phone_invalid');
    await backend.sendPhoneOtp(e164, lang);
    setSentTo(e164); setCode('');
    setMsg(t('auth.code_sent', { phone: e164 }));
  });

  const verifyCode = () => run(async () => {
    if (!sentTo) return;
    if (!isValidOtp(code)) throw new Error('auth.code_invalid');
    await backend.verifyPhoneOtp(sentTo, code.trim());
    router.replace('/');
  });

  const sendEmailCode = () => run(async () => {
    const e = email.trim().toLowerCase();
    if (!isValidEmail(e)) throw new Error('auth.email_invalid');
    await backend.sendEmailOtp(e, lang);
    setEmailSentTo(e); setCode('');
    setResendAt(Date.now() + RESEND_S * 1000); setNowTick(Date.now());
    setMsg(t('auth.email_code_sent', { email: e }));
  });

  const resendEmailCode = () => run(async () => {
    if (!emailSentTo || resendLeft > 0) return;
    await backend.sendEmailOtp(emailSentTo, lang);
    setCode('');
    setResendAt(Date.now() + RESEND_S * 1000); setNowTick(Date.now());
    setMsg(t('auth.resent', { email: emailSentTo }));
  });

  const verifyEmailCode = () => run(async () => {
    if (!emailSentTo) return;
    if (!isValidEmailOtp(code)) throw new Error('auth.code_invalid');
    await backend.verifyEmailOtp(emailSentTo, code.trim());
    router.replace('/');
  });

  const submitEmail = () => run(async () => {
    if (mode === 'in') { await backend.signIn(email.trim(), password); router.replace('/'); }
    else if (mode === 'reset') { await backend.resetPassword(email.trim()); setMsg(t('auth.reset_sent')); }
    else { await backend.updatePassword(password); router.replace('/'); }
  });

  const feedback = (
    <>
      {err ? <Txt style={{ color: C.danger, marginBottom: S.sm }}>{err}</Txt> : null}
      {msg ? <Txt style={{ color: C.ok, marginBottom: S.sm }}>{msg}</Txt> : null}
    </>
  );

  // Password update (link from the reset e-mail): only this form.
  if (mode === 'update') {
    return (
      <Screen noRefresh>
        <Card>
          <Field label={t('auth.password')} value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" />
          {feedback}
          <Button label={t('common.send')} onPress={submitEmail} disabled={busy} />
        </Card>
      </Screen>
    );
  }

  const switchMethod = (m: Method) => { setMethod(m); setErr(null); setMsg(null); };
  const switchMode = (m: typeof mode) => { setMode(m); setErr(null); setMsg(null); setEmailSentTo(null); setCode(''); };
  const showGoogle = methods?.google ?? true;
  const showPhone = !!methods?.phone;
  const showEmail = methods?.email ?? true;

  return (
    <Screen noRefresh>
      <Image source={require('../../assets/images/logo.png')} style={{ width: logo, height: logo, alignSelf: 'center', marginBottom: S.sm }} accessibilityIgnoresInvertColors />
      {/* lineHeight explicite + paddingTop : le haut des lettres arabes (« موجة ») n'est jamais coupé */}
      <Txt style={{ fontSize: titleSize, lineHeight: Math.ceil(titleSize * 1.5), paddingTop: 2, fontWeight: '900', color: C.deep, textAlign: 'center' }}>{t('app.name')}</Txt>
      <Muted style={{ textAlign: 'center' }}>{t('app.slogan')}</Muted>
      <Gap h={S.sm} />
      <Muted style={{ textAlign: 'center', fontSize: 13 }}>{t('auth.why')}</Muted>
      <Gap />

      {/* 1. Google — 2. code par e-mail — 3. téléphone (Afrique du Nord), seulement si activé dans Supabase */}
      {showGoogle ? <Button label={t('auth.with_google')} icon="G" kind="ghost" onPress={() => withProvider('google')} disabled={busy} /> : null}

      {showGoogle && (showEmail || showPhone) ? <Muted style={{ textAlign: 'center', marginVertical: S.md }}>— {t('auth.or')} —</Muted> : null}

      {method === 'phone' && showPhone ? (
        <Card>
          {!sentTo ? (
            <>
              <Muted style={{ fontSize: 13 }}>{t('auth.country')}</Muted>
              <ChipRow>
                {PHONE_COUNTRIES.map((c) => (
                  <Chip key={c.id} label={`${c.flag} ${countryName(c)} +${c.dial}`} active={c.id === countryId} onPress={() => { setCountryId(c.id); setErr(null); }} />
                ))}
              </ChipRow>
              <Field label={`${t('auth.phone')} (+${country.dial})`} value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" placeholder={country.example} />
              <Muted style={{ fontSize: 12, marginBottom: S.sm }}>{t('auth.phone_hint')}</Muted>
              {feedback}
              <Button label={t('auth.send_code')} onPress={sendCode} disabled={busy} />
            </>
          ) : (
            <>
              <Field label={t('auth.code')} value={code} onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" autoComplete="sms-otp" textContentType="oneTimeCode" maxLength={6} />
              {feedback}
              <Button label={t('auth.verify')} onPress={verifyCode} disabled={busy} />
              <Gap h={S.sm} />
              <Button label={t('auth.change_number')} kind="ghost" small onPress={() => { setSentTo(null); setCode(''); setMsg(null); setErr(null); }} disabled={busy} />
            </>
          )}
        </Card>
      ) : showEmail && mode === 'code' ? (
        <Card>
          {!emailSentTo ? (
            <>
              <Field label={t('auth.email')} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" />
              <Muted style={{ fontSize: 12, marginBottom: S.sm }}>{t('auth.email_hint')}</Muted>
              {feedback}
              <Button label={t('auth.send_code')} onPress={sendEmailCode} disabled={busy} />
            </>
          ) : (
            <>
              <Field label={t('auth.email_code')} value={code} onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 10))} keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" maxLength={10} />
              {feedback}
              <Button label={t('auth.verify')} onPress={verifyEmailCode} disabled={busy} />
              <Gap h={S.sm} />
              <Button
                label={resendLeft > 0 ? t('auth.resend_in', { s: resendLeft }) : t('auth.resend')}
                kind="secondary" small onPress={resendEmailCode} disabled={busy || resendLeft > 0} />
              <Gap h={S.xs} />
              <Button label={t('auth.change_email')} kind="ghost" small onPress={() => switchMode('code')} disabled={busy} />
            </>
          )}
        </Card>
      ) : showEmail ? (
        <>
          <ChipRow>
            <Chip label={t('auth.sign_in')} active={mode === 'in'} onPress={() => switchMode('in')} />
            <Chip label={t('auth.forgot')} active={mode === 'reset'} onPress={() => switchMode('reset')} />
          </ChipRow>
          <Card>
            <Field label={t('auth.email')} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
            {mode !== 'reset' ? <Field label={t('auth.password')} value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" /> : null}
            {feedback}
            <Button label={mode === 'in' ? t('auth.sign_in') : t('common.send')} onPress={submitEmail} disabled={busy} />
          </Card>
        </>
      ) : null}

      {showEmail && method === 'email' ? (
        <Button label={mode === 'code' ? t('auth.with_password') : t('auth.with_code')} kind="ghost" small onPress={() => switchMode(mode === 'code' ? 'in' : 'code')} />
      ) : null}
      {showPhone && showEmail ? (
        <Button
          label={method === 'phone' ? t('auth.with_email') : t('auth.with_phone')}
          kind="ghost" small
          onPress={() => switchMethod(method === 'phone' ? 'email' : 'phone')}
        />
      ) : null}
      <Button label={t('auth.skip')} kind="ghost" small onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      <Gap h={S.sm} />
      <Muted style={{ fontSize: 12, textAlign: 'center' }}>{t('auth.new_account_note')}</Muted>
      <Muted style={{ fontSize: 12 }}>{t('community.rules_text')}</Muted>
    </Screen>
  );
}
