import type {ComponentType, SVGProps} from 'react';
import {HStack, VStack} from '@astryxdesign/core/Layout';
import {Grid} from '@astryxdesign/core/Grid';
import {Text, Heading} from '@astryxdesign/core/Text';
import {Card} from '@astryxdesign/core/Card';
import {Icon} from '@astryxdesign/core/Icon';
import {Section} from '@astryxdesign/core/Section';
import {
  DevicePhoneMobileIcon,
  FaceSmileIcon,
  GlobeAltIcon,
  ShieldCheckIcon,
} from '@heroicons/react/24/outline';
import {useI18n, type Bi} from '../i18n';
import {useReveal, revealProps} from '../useReveal';
import type {CSSProperties} from 'react';

type Feature = {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  hue: 'accent' | 'success' | 'warning' | 'info';
  title: Bi;
  desc: Bi;
};

const FEATURES: Feature[] = [
  {
    icon: GlobeAltIcon,
    hue: 'accent',
    title: {zh: '中英双语', en: 'Bilingual'},
    desc: {
      zh: '中文 / English 一键切换，界面与题目同步翻译。',
      en: 'One tap switches Chinese / English across the whole site.',
    },
  },
  {
    icon: ShieldCheckIcon,
    hue: 'success',
    title: {zh: '免登录 · 本地保存', en: 'No login, local data'},
    desc: {
      zh: '不用注册账号，进度保存在你的设备上，随时可以清空。',
      en: 'No accounts. Progress lives on your device and can be cleared anytime.',
    },
  },
  {
    icon: FaceSmileIcon,
    hue: 'warning',
    title: {zh: '为孩子设计', en: 'Kid-friendly'},
    desc: {
      zh: '大按钮、清楚的图标，没有广告和弹窗，家长更放心。',
      en: 'Big buttons, clear icons, no ads or pop-ups — parent approved.',
    },
  },
  {
    icon: DevicePhoneMobileIcon,
    hue: 'info',
    title: {zh: '全设备都好用', en: 'Works everywhere'},
    desc: {
      zh: '手机、平板、电脑自适应排版，走到哪学到哪。',
      en: 'Responsive on phones, tablets and desktops — learn anywhere.',
    },
  },
];

function FeatureCard({
  feature,
  reveal,
}: {
  feature: Feature;
  reveal: {className: string; style: CSSProperties};
}) {
  const {t} = useI18n();
  return (
    <Card
      variant="muted"
      className={`kuibu-lift ${reveal.className}`}
      style={reveal.style}
    >
      <VStack gap={2} align="start">
        <HStack gap={2} vAlign="center">
          <Icon icon={feature.icon} size="lg" color={feature.hue} />
          <Heading level={3}>{t(feature.title)}</Heading>
        </HStack>
        <Text type="body" color="secondary">
          {t(feature.desc)}
        </Text>
      </VStack>
    </Card>
  );
}

export function Features() {
  const {t} = useI18n();
  const {ref, shown} = useReveal<HTMLDivElement>();

  return (
    <Section id="features" variant="transparent" padding={0} paddingInline={6}>
      <VStack ref={ref} gap={5} hAlign="center">
        <VStack {...revealProps(shown, 0)} gap={2} hAlign="center">
          <Heading level={2} justify="center" textWrap="balance">
            {t({zh: '为什么选跬步', en: 'Why Kuibu'})}
          </Heading>
          <Text type="body" color="secondary" justify="center" textWrap="balance">
            {t({
              zh: '把学习变得轻松、安全和有一点点好玩。',
              en: 'Learning that feels light, safe and a little bit fun.',
            })}
          </Text>
        </VStack>
        <Grid
          columns={{minWidth: 230, max: 4}}
          gap={3}
          width="100%"
          justify="stretch"
          align="stretch"
        >
          {FEATURES.map((feature, i) => (
            <FeatureCard
              key={feature.title.en}
              feature={feature}
              reveal={revealProps(shown, 0.08 * (i + 1))}
            />
          ))}
        </Grid>
      </VStack>
    </Section>
  );
}
