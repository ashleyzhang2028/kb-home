import {useEffect, useState} from 'react';
import {VStack, HStack} from '@astryxdesign/core/Layout';
import {Text, Heading} from '@astryxdesign/core/Text';
import {Button} from '@astryxdesign/core/Button';
import {Icon} from '@astryxdesign/core/Icon';
import {ExclamationTriangleIcon} from '@heroicons/react/24/outline';
import {useAuth} from '../cloud/auth';
import {useI18n} from '../i18n';

/**
 * /auth/callback — landing point for OAuth (GitHub/Google) and email
 * links (signup confirm / password reset). supabase-js consumes the code
 * in the URL automatically (detectSessionInUrl), then we route on.
 */
export function AuthCallback() {
  const {t} = useI18n();
  const {session, authReady} = useAuth();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    // detectSessionInUrl needs a moment to consume the code; authReady flips
    // once the initial session check settles.
    if (!authReady) return;
    const params = new URLSearchParams(window.location.search);
    const next = params.get('next') ?? '/';
    const error = params.get('error_description') ?? params.get('error');
    if (error) {
      setFailed(true);
      return;
    }
    if (session) {
      // Clean the URL so refreshes don't re-consume anything.
      window.history.replaceState({}, '', next);
      window.location.assign(next);
    } else {
      // Link expired / already used.
      setFailed(true);
    }
  }, [authReady, session]);

  return (
    <VStack gap={4} hAlign="center" paddingBlock={10}>
      {failed ? (
        <>
          <HStack gap={2} vAlign="center">
            <Icon icon={ExclamationTriangleIcon} size="lg" color="warning" />
            <Heading level={2} justify="center">
              {t({zh: '链接已失效', en: 'This link has expired'})}
            </Heading>
          </HStack>
          <Text type="body" color="secondary" justify="center" textWrap="balance">
            {t({
              zh: '该链接已被使用或已过期。请回到登录页重新获取验证码或链接。',
              en: 'The link was already used or has expired. Head back to sign-in and request a fresh one.',
            })}
          </Text>
          <Button
            variant="primary"
            label={t({zh: '回到登录页', en: 'Back to sign-in'})}
            href="/login"
          />
        </>
      ) : (
        <Text type="body" color="secondary">
          {t({zh: '正在完成登录……', en: 'Finishing sign-in…'})}
        </Text>
      )}
    </VStack>
  );
}

export default AuthCallback;
