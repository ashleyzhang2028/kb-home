import {useState} from 'react';
import {VStack} from '@astryxdesign/core/Layout';
import {Text, Heading} from '@astryxdesign/core/Text';
import {Button} from '@astryxdesign/core/Button';
import {Badge} from '@astryxdesign/core/Badge';
import {Card} from '@astryxdesign/core/Card';
import {TextInput} from '@astryxdesign/core/TextInput';
import {useAuth} from '../cloud/auth';
import {MIN_PASSWORD_LENGTH} from '../cloud/constants';
import {useI18n} from '../i18n';

/**
 * /reset-password — reachable only through the recovery link (which creates
 * a recovery session). The new password must be set before anything else
 * renders; afterwards every other session of the user is revoked.
 */
export function ResetPasswordPage() {
  const {t} = useI18n();
  const {session, authReady, updatePassword} = useAuth();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const status = (a: string, b: string) => {
    if (!a) return undefined;
    if (a.length < MIN_PASSWORD_LENGTH) {
      return {
        type: 'error' as const,
        message: t({zh: `密码至少 ${MIN_PASSWORD_LENGTH} 位`, en: `At least ${MIN_PASSWORD_LENGTH} characters`}),
      };
    }
    if (b && a !== b) {
      return {
        type: 'error' as const,
        message: t({zh: '两次输入的密码不一致', en: 'Passwords do not match'}),
      };
    }
    return undefined;
  };

  async function submit() {
    if (busy) return;
    if (password.length < MIN_PASSWORD_LENGTH || password !== confirm) return;
    setBusy(true);
    setError(null);
    const err = await updatePassword(password);
    setBusy(false);
    if (err) setError(t(err.bi));
    else setDone(true);
  }

  if (!done && (!authReady || !session)) {
    // No recovery session: the link expired or was opened directly.
    return (
      <VStack gap={4} hAlign="center" paddingBlock={10}>
        <Badge
          variant="warning"
          label={t({
            zh: '请先通过邮件里的「重置密码」链接进入本页。',
            en: 'Open this page through the reset link in your email.',
          })}
        />
        <Button
          variant="primary"
          label={t({zh: '回到登录页', en: 'Back to sign-in'})}
          href="/login"
        />
      </VStack>
    );
  }

  return (
    <VStack
      gap={5}
      hAlign="center"
      paddingBlock={6}
      className="kuibu-auth-page"
      style={{justifyContent: 'center'}}
    >
      <Heading level={1} type="display-2" justify="center">
        {t({zh: '设置新密码', en: 'Set a new password'})}
      </Heading>
      {done ? (
        <>
          <Badge
            variant="success"
            label={t({
              zh: '密码已更新，其他设备的登录已全部退出。',
              en: 'Password updated — all other sessions were signed out.',
            })}
          />
          <Button
            variant="primary"
            label={t({zh: '去逛逛', en: 'Continue'})}
            onClick={() => {
              history.pushState({}, '', '/');
              window.dispatchEvent(new PopStateEvent('popstate'));
            }}
          />
        </>
      ) : (
        <Card maxWidth={420}>
          <VStack gap={4}>
            {error ? <Badge variant="error" label={error} role="status" /> : null}
            <TextInput
              label={t({zh: '新密码', en: 'New password'})}
              type="password"
              value={password}
              onChange={setPassword}
              status={status(password, confirm)}
              description={t({
                zh: `至少 ${MIN_PASSWORD_LENGTH} 位，建议字母加数字`,
                en: `At least ${MIN_PASSWORD_LENGTH} characters, letters and digits`,
              })}
              autoComplete="new-password"
            />
            <TextInput
              label={t({zh: '确认新密码', en: 'Confirm new password'})}
              type="password"
              value={confirm}
              onChange={setConfirm}
              status={status(confirm, password)}
              autoComplete="new-password"
            />
            <Button
              variant="primary"
             
              isLoading={busy}
              label={t({zh: '保存新密码', en: 'Save the new password'})}
              onClick={submit}
            />
            <Text type="body" color="secondary">
              {t({
                zh: '保存后将自动退出其他所有已登录的设备。',
                en: 'Saving signs out every other device for safety.',
              })}
            </Text>
          </VStack>
        </Card>
      )}
    </VStack>
  );
}

export default ResetPasswordPage;
