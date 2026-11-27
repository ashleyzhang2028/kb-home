import {lazy, Suspense, type CSSProperties} from 'react';
import {VStack, HStack} from '@astryxdesign/core/Layout';
import {Text, Heading} from '@astryxdesign/core/Text';
import {Button} from '@astryxdesign/core/Button';
import {Badge} from '@astryxdesign/core/Badge';
import {Icon} from '@astryxdesign/core/Icon';
import {rtlStyles} from '@astryxdesign/core/utils';
import {ArrowRightIcon} from '@heroicons/react/20/solid';
import {SparklesIcon} from '@heroicons/react/24/outline';
import {useI18n} from '../i18n';
import {useReveal, revealProps} from '../useReveal';
import type {ThemeMode} from '../App';

// The WebGPU shader engine (~1.3 MB) is loaded only when it is actually
// needed, keeping the initial bundle small for fast first paints.
const HeroShader = lazy(() => import('./HeroShader'));

const stageFrame: CSSProperties = {
  width: '100%',
  position: 'relative',
  minHeight: 360,
};

// The shader stage: WebGPU canvas behind the hero copy. Rounded like a card,
// with a warm fallback surface for browsers without WebGPU.
const shaderFrame: CSSProperties = {
  position: 'absolute',
  inset: 0,
  borderRadius: 'var(--radius-container)',
  overflow: 'hidden',
  backgroundColor: 'var(--color-background-surface)',
};

export function Hero({scheme}: {scheme: 'light' | 'dark'}) {
  const {t} = useI18n();
  // #074 trigger for the hero group: fires on mount (above the fold),
  // resets when scrolled out of view and replays on the way back.
  const {ref, shown} = useReveal<HTMLDivElement>();

  return (
    <VStack ref={ref} gap={6} hAlign="center">
      <VStack style={stageFrame}>
        <Suspense fallback={null}>
          <HeroShader scheme={scheme} />
        </Suspense>
        <VStack gap={3} hAlign="center" padding={8} style={{position: 'relative', flex: 1, justifyContent: 'center'}}>
          <VStack {...revealProps(shown, 0)} hAlign="center" width="100%">
            <Badge
              variant="yellow"
              icon={<Icon icon={SparklesIcon} size="sm" color="inherit" />}
              label={t({
                zh: '为孩子们设计',
                en: 'Made for kids',
              })}
            />
          </VStack>
          {/* #005 Mask reveal: the headline rises from behind a clip edge. */}
          <VStack className="kuibu-mask">
            <Heading
              level={1}
              type="display-2"
              justify="center"
              textWrap="balance"
              style={{animationDelay: '0.35s'}}>
              {t({zh: '每天进步一点点', en: 'Little steps, big journeys'})}
            </Heading>
          </VStack>
          <Text
            type="body"
            color="primary"
            justify="center"
            textWrap="balance"
            {...revealProps(shown, 0.55)}>
            {t({
              zh: '跬步，是为中小学生打造的语文、数学、英语、科学和 AI 学习乐园。',
              en: 'Kuibu is a playful learning home for Chinese, Math, English, Science and AI — made for primary and middle school kids.',
            })}
          </Text>
          <HStack gap={3} wrap="wrap" {...revealProps(shown, 0.75)} hAlign="center">
            <Button
              label={t({zh: '开始学习', en: 'Start exploring'})}
              variant="primary"
              href="#subjects"
              endContent={
                <Icon
                  icon={ArrowRightIcon}
                  size="sm"
                  color="inherit"
                  xstyle={rtlStyles.mirror}
                />
              }
            />
            <Button
              label={t({zh: 'Takuzu (Binary / Binairo)', en: 'Takuzu (Binary / Binairo)'})}
              variant="secondary"
              href="/math/takuzu"
            />
          </HStack>
        </VStack>
      </VStack>
    </VStack>
  );
}
