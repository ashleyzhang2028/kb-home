import {useEffect, useRef, useState} from 'react';
import {VStack, HStack} from '@astryxdesign/core/Layout';
import {Text, Heading} from '@astryxdesign/core/Text';
import {Button} from '@astryxdesign/core/Button';
import {Badge} from '@astryxdesign/core/Badge';
import {Card} from '@astryxdesign/core/Card';
import {Section} from '@astryxdesign/core/Section';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl';
import {TextInput} from '@astryxdesign/core/TextInput';
import {Icon} from '@astryxdesign/core/Icon';
import {
  CloudIcon,
  DevicePhoneMobileIcon,
  TrophyIcon,
} from '@heroicons/react/24/outline';
import {
  githubIcon,
  googleIcon,
} from './oauthIcons';
import {useAuth, type AuthError} from '../cloud/auth';
import {KuibuLogo} from './Logo';
import {
  MAX_CODE_ATTEMPTS,
  MIN_PASSWORD_LENGTH,
  OTP_LENGTH,
  OTP_VALID_SECONDS,
  RESEND_COOLDOWN_SECONDS,
} from '../cloud/constants';
import {useI18n, type Bi} from '../i18n';

type Tab = 'login' | 'register';
type LoginMethod = 'password' | 'code';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function navigate(path: string) {
  history.pushState({}, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo({top: 0, behavior: 'auto'});
}

/** Cooldown button with a 60 s resend timer. */
function ResendButton({
  onResend,
  cooldownStart,
}: {
  onResend: () => void;
  cooldownStart: number;
}) {
  const {t} = useI18n();
  const [left, setLeft] = useState(
    Math.max(0, RESEND_COOLDOWN_SECONDS - Math.floor((Date.now() - cooldownStart) / 1000)),
  );
  useEffect(() => {
    if (left <= 0) return;
    const timer = window.setInterval(() => setLeft((s) => s - 1), 1000);
    return () => window.clearInterval(timer);
  }, [left]);
  return (
    <Button
      size="sm"
      variant="ghost"
      isDisabled={left > 0}
      label={
        left > 0
          ? t({zh: `重新发送（${left}s）`, en: `Resend (${left}s)`})
          : t({zh: '重新发送验证码', en: 'Resend the code'})
      }
      onClick={onResend}
    />
  );
}

export function LoginPage() {
  const {t} = useI18n();
  const {
    cloudEnabled,
    authReady,
    session,
    signInWithPassword,
    signUp,
    verifySignupCode,
    resendSignupCode,
    requestLoginCode,
    verifyLoginCode,
    requestPasswordReset,
    signInWithOAuth,
  } = useAuth();

  const [tab, setTab] = useState<Tab>('login');
  const [method, setMethod] = useState<LoginMethod>('password');
  const [resetting, setResetting] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [code, setCode] = useState('');

  const [registerStep, setRegisterStep] = useState<'form' | 'code'>('form');
  const [codeSent, setCodeSent] = useState(false);
  const [cooldownStart, setCooldownStart] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Bi | null>(null);
  const [error, setError] = useState<AuthError | null>(null);

  // ?next= — where to land after a successful sign-in.
  const next = useRef(
    new URLSearchParams(window.location.search).get('next') ?? '/',
  );

  // Already signed in (or just became): bounce to the target page.
  useEffect(() => {
    if (authReady && session) navigate(next.current);
  }, [authReady, session]);

  // The cloud is not configured: hide auth entirely.
  if (!cloudEnabled) {
    return (
      <Section variant="transparent" padding={0} paddingInline={6} className="kuibu-auth-page">
        <Card maxWidth={420}>
          <Text type="body" color="secondary">
            {t({
              zh: '登录功能暂未开放。',
              en: 'Sign-in is not available right now.',
            })}
          </Text>
        </Card>
      </Section>
    );
  }

  function clear() {
    setNotice(null);
    setError(null);
  }

  function emailStatus() {
    if (!email) return undefined;
    return EMAIL_RE.test(email)
      ? undefined
      : {type: 'error' as const, message: t({zh: '邮箱格式不正确', en: 'Invalid email address'})};
  }

  function passwordStatus() {
    if (!password) return undefined;
    return password.length >= MIN_PASSWORD_LENGTH
      ? undefined
      : {
          type: 'error' as const,
          message: t({
            zh: `密码至少 ${MIN_PASSWORD_LENGTH} 位`,
            en: `At least ${MIN_PASSWORD_LENGTH} characters`,
          }),
        };
  }

  function confirmStatus() {
    if (!confirm) return undefined;
    return confirm === password
      ? undefined
      : {type: 'error' as const, message: t({zh: '两次输入的密码不一致', en: 'Passwords do not match'})};
  }

  function codeStatus() {
    if (!code) return undefined;
    return code.replace(/\s/g, '').length === OTP_LENGTH
      ? undefined
      : {
          type: 'error' as const,
          message: t({zh: `请输入 ${OTP_LENGTH} 位验证码`, en: `Enter the ${OTP_LENGTH}-digit code`}),
        };
  }

  const codeLocked = attempts >= MAX_CODE_ATTEMPTS;

  /* ---------- actions ---------- */

  async function doPasswordLogin() {
    if (!EMAIL_RE.test(email) || busy) return;
    setBusy(true);
    clear();
    const err = await signInWithPassword(email, password);
    setBusy(false);
    if (err) setError(err);
    // On success the session effect navigates.
  }

  async function doSendLoginCode() {
    if (!EMAIL_RE.test(email) || busy) return;
    setBusy(true);
    clear();
    const err = await requestLoginCode(email);
    setBusy(false);
    if (err) setError(err);
    else {
      setCodeSent(true);
      setCooldownStart(Date.now());
      setAttempts(0);
      setNotice({
        zh: `验证码已发送（${OTP_VALID_SECONDS / 60} 分钟内有效）。收不到请检查垃圾邮件，发件人为 noreply@kuibu.app。`,
        en: `Code sent (valid ${OTP_VALID_SECONDS / 60} min). Check spam if it's missing — sender: noreply@kuibu.app.`,
      });
    }
  }

  async function doVerifyLoginCode() {
    if (busy || codeLocked) return;
    setBusy(true);
    clear();
    const err = await verifyLoginCode(email, code.replace(/\s/g, ''));
    setBusy(false);
    if (err) {
      setError(err);
      setAttempts((a) => a + 1);
    }
    // On success the session effect navigates.
  }

  async function doRegister() {
    if (busy) return;
    if (!EMAIL_RE.test(email) || password.length < MIN_PASSWORD_LENGTH || confirm !== password) {
      return;
    }
    setBusy(true);
    clear();
    const err = await signUp(email, password);
    setBusy(false);
    if (err) setError(err);
    else {
      setRegisterStep('code');
      setCooldownStart(Date.now());
      setAttempts(0);
      setNotice({
        zh: '确认码已发送到您的邮箱，10 分钟内有效。',
        en: 'A confirmation code was sent to your email — valid for 10 minutes.',
      });
    }
  }

  async function doConfirmRegister() {
    if (busy || codeLocked) return;
    setBusy(true);
    clear();
    const err = await verifySignupCode(email, code.replace(/\s/g, ''));
    setBusy(false);
    if (err) {
      setError(err);
      setAttempts((a) => a + 1);
    }
    // Confirmed → session fires → navigate.
  }

  async function doResend() {
    clear();
    const err =
      tab === 'register'
        ? await resendSignupCode(email)
        : await doSendLoginCode();
    if (err) setError(err);
  }

  async function doSendReset() {
    if (!EMAIL_RE.test(email) || busy) return;
    setBusy(true);
    clear();
    const err = await requestPasswordReset(email);
    setBusy(false);
    // Same message regardless of account existence (no enumeration).
    setNotice({
      zh: '如果该邮箱已注册，重置链接已发送，请查收邮件（注意垃圾邮件文件夹）。',
      en: 'If this email is registered, a reset link was sent — check spam too.',
    });
    void err;
  }

  const noticeText = notice ? t(notice) : null;
  const errText = error ? t(error.bi) : null;

  return (
    <Section
      variant="transparent"
      padding={0}
      paddingInline={6}
      width="100%"
      className="kuibu-auth-page"
    >
      <Card className="kuibu-auth-card">
        <HStack gap={0} vAlign="stretch" className="kuibu-auth-layout">
          {/* Brand panel — desktop only */}
          <VStack
            gap={4}
            hAlign="start"
            justify="center"
            className="kuibu-auth-brand"
            style={{padding: 'var(--spacing-6)'}}
          >
            <Heading level={2} justify="start">
              {t({zh: '登录', en: 'Sign in'})}
            </Heading>
            <VStack gap={2} hAlign="start">
              <HStack gap={2} vAlign="center">
                <Icon icon={CloudIcon} size="sm" color="accent" />
                <Text type="body">{t({zh: '进度和纪录云端保存', en: 'Progress saved in the cloud'})}</Text>
              </HStack>
              <HStack gap={2} vAlign="center">
                <Icon icon={DevicePhoneMobileIcon} size="sm" color="accent" />
                <Text type="body">{t({zh: '手机、平板、电脑多设备同步', en: 'Synced across devices'})}</Text>
              </HStack>
              <HStack gap={2} vAlign="center">
                <Icon icon={TrophyIcon} size="sm" color="accent" />
                <Text type="body">{t({zh: '排行榜即将上线', en: 'Leaderboards coming soon'})}</Text>
              </HStack>
            </VStack>
          </VStack>

          {/* Form column */}
          <VStack
            gap={4}
            hAlign="center"
            className="kuibu-auth-form"
            style={{padding: 'var(--spacing-6)'}}
          >
            <Heading level={1} type="display-2" justify="center" className="kuibu-only-mobile kuibu-auth-mobile-title">
              {t({zh: '登录', en: 'Sign in'})}
            </Heading>
            <VStack gap={4} width="100%">
            <HStack gap={2} width="100%">
              <SegmentedControl
                value={tab}
                onChange={(v) => {
                  clear();
                  setTab(v as Tab);
                  setResetting(false);
                  setCodeSent(false);
                  setCode('');
                }}
                label={t({zh: '登录或注册', en: 'Sign in or register'})}
                size="sm"
              >
                <SegmentedControlItem value="login" label={t({zh: '登录', en: 'Sign in'})} />
                <SegmentedControlItem value="register" label={t({zh: '注册', en: 'Register'})} />
              </SegmentedControl>
              {tab === 'login' && !resetting ? (
                <SegmentedControl
                  value={method}
                  onChange={(v) => {
                    clear();
                    setMethod(v as LoginMethod);
                    setCodeSent(false);
                    setCode('');
                  }}
                  label={t({zh: '登录方式', en: 'Sign-in method'})}
                  size="sm"
                >
                  <SegmentedControlItem value="password" label={t({zh: '密码', en: 'Password'})} />
                  <SegmentedControlItem value="code" label={t({zh: '验证码', en: 'Code'})} />
                </SegmentedControl>
              ) : null}
            </HStack>

            {noticeText ? (
              <Badge variant="blue" label={noticeText} role="status" />
            ) : null}
            {errText ? (
              <Badge variant="error" label={errText} role="status" />
            ) : null}
            {codeLocked ? (
              <Badge
                variant="warning"

                role="status"
                label={t({
                  zh: '验证码输错次数太多，请重新发送。',
                  en: 'Too many wrong attempts — request a new code.',
                })}
              />
            ) : null}

            {/* ---------- LOGIN ---------- */}
            {tab === 'login' && !resetting ? (
              <>
                <TextInput
                  label={t({zh: '邮箱', en: 'Email'})}
                  type="email"
                  value={email}
                  onChange={setEmail}
                  status={emailStatus()}
                  autoComplete="email"
                />

                {method === 'password' ? (
                  <>
                    <TextInput
                      label={t({zh: '密码', en: 'Password'})}
                      type="password"
                      value={password}
                      onChange={setPassword}
                      autoComplete="current-password"
                    />
                    <VStack gap={3}>
                      <Button
                        variant="primary"
                       
                        isLoading={busy}
                        label={t({zh: '登录', en: 'Sign in'})}
                        onClick={doPasswordLogin}
                      />
                      <Button
                        size="sm"
                        variant="ghost"
                        label={t({zh: '忘记密码？', en: 'Forgot your password?'})}
                        onClick={() => {
                          clear();
                          setResetting(true);
                          setPassword('');
                        }}
                      />
                    </VStack>
                  </>
                ) : !codeSent ? (
                  <Button
                    variant="primary"
                   
                    isLoading={busy}
                    label={t({zh: '发送登录验证码', en: 'Send the login code'})}
                    onClick={doSendLoginCode}
                  />
                ) : (
                  <>
                    <TextInput
                      label={t({zh: `${OTP_LENGTH} 位验证码`, en: `${OTP_LENGTH}-digit code`})}
                      value={code}
                      onChange={(v) => setCode(v.replace(/\D/g, '').slice(0, OTP_LENGTH))}
                      status={codeStatus()}
                      autoComplete="one-time-code"
                      inputMode="numeric"
                    />
                    <VStack gap={3}>
                      <Button
                        variant="primary"
                       
                        isLoading={busy}
                        isDisabled={codeLocked}
                        label={t({zh: '验证并登录', en: 'Verify and sign in'})}
                        onClick={doVerifyLoginCode}
                      />
                      <ResendButton cooldownStart={cooldownStart} onResend={doResend} />
                    </VStack>
                  </>
                )}

                <HStack gap={2} hAlign="center">
                  <Button
                    variant="secondary"
                    label={t({zh: 'GitHub', en: 'GitHub'})}
                    endContent={githubIcon}
                    onClick={() => signInWithOAuth('github', next.current)}
                  />
                  <Button
                    variant="secondary"
                    label={t({zh: 'Google', en: 'Google'})}
                    endContent={googleIcon}
                    onClick={() => signInWithOAuth('google', next.current)}
                  />
                </HStack>
              </>
            ) : null}

            {/* ---------- FORGOT PASSWORD ---------- */}
            {tab === 'login' && resetting ? (
              <>
                <TextInput
                  label={t({zh: '注册邮箱', en: 'Account email'})}
                  type="email"
                  value={email}
                  onChange={setEmail}
                  status={emailStatus()}
                  autoComplete="email"
                />
                <VStack gap={3}>
                  <Button
                    variant="primary"
                   
                    isLoading={busy}
                    label={t({zh: '发送重置链接', en: 'Send the reset link'})}
                    onClick={doSendReset}
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    label={t({zh: '返回登录', en: 'Back to sign-in'})}
                    onClick={() => {
                      clear();
                      setResetting(false);
                    }}
                  />
                </VStack>
              </>
            ) : null}

            {/* ---------- REGISTER ---------- */}
            {tab === 'register' && registerStep === 'form' ? (
              <>
                <TextInput
                  label={t({zh: '邮箱', en: 'Email'})}
                  type="email"
                  value={email}
                  onChange={setEmail}
                  status={emailStatus()}
                  autoComplete="email"
                />
                <HStack justify="between" width="100%" vAlign="center">
                  <Text type="body" color="primary">
                    {t({zh: '密码', en: 'Password'})}
                  </Text>
                  <Text type="body" color="secondary">
                    {t({
                      zh: `至少 ${MIN_PASSWORD_LENGTH} 位，建议字母加数字`,
                      en: `At least ${MIN_PASSWORD_LENGTH} characters, letters and digits`,
                    })}
                  </Text>
                </HStack>
                <TextInput
                  label={t({zh: '密码', en: 'Password'})}
                  isLabelHidden
                  type="password"
                  value={password}
                  onChange={setPassword}
                  status={passwordStatus()}
                  autoComplete="new-password"
                />
                <TextInput
                  label={t({zh: '确认密码', en: 'Confirm password'})}
                  type="password"
                  value={confirm}
                  onChange={setConfirm}
                  status={confirmStatus()}
                  autoComplete="new-password"
                />
                <Button
                  variant="primary"
                 
                  isLoading={busy}
                  label={t({zh: '注册', en: 'Create account'})}
                  onClick={doRegister}
                />
                <Text type="body" color="secondary" justify="center">
                  {t({
                    zh: '注册仅需邮箱，不收集其他个人信息。',
                    en: 'An email is all we ask — no other personal data.',
                  })}
                </Text>
              </>
            ) : null}

            {tab === 'register' && registerStep === 'code' ? (
              <>
                <Text type="body" color="secondary">
                  {t({
                    zh: `确认码已发送至 ${email}`,
                    en: `A confirmation code was sent to ${email}`,
                  })}
                </Text>
                <TextInput
                  label={t({zh: `${OTP_LENGTH} 位确认码`, en: `${OTP_LENGTH}-digit code`})}
                  value={code}
                  onChange={(v) => setCode(v.replace(/\D/g, '').slice(0, OTP_LENGTH))}
                  status={codeStatus()}
                  autoComplete="one-time-code"
                  inputMode="numeric"
                />
                <VStack gap={3}>
                  <Button
                    variant="primary"
                   
                    isLoading={busy}
                    isDisabled={codeLocked}
                    label={t({zh: '确认并完成注册', en: 'Confirm and finish'})}
                    onClick={doConfirmRegister}
                  />
                  <ResendButton cooldownStart={cooldownStart} onResend={doResend} />
                </VStack>
              </>
            ) : null}
          </VStack>
          </VStack>
        </HStack>
      </Card>
    </Section>
  );
}

export default LoginPage;
