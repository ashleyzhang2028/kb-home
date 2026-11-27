import {VStack, HStack} from '@astryxdesign/core/Layout';
import {Text} from '@astryxdesign/core/Text';
import {KuibuLogo} from './Logo';
import {useI18n} from '../i18n';

export function Footer() {
  const {t} = useI18n();

  return (
    <VStack gap={4} paddingBlock={6} paddingInline={3} width="100%">
      {/* Brand block: logo + QR on the left, copyright on the right.
          Tablet: copyright only. Phone: nothing at all. */}
      <HStack
        gap={6}
        wrap="wrap"
        vAlign="center"
        hAlign="center"
        justify="center"
        width="100%"
        className="kuibu-footer-brand"
      >
        <VStack gap={2} hAlign="center" vAlign="end">
          <KuibuLogo height={34} />
        </VStack>
        <VStack gap={1} hAlign="center">
          <img
            src="/img/qrcode_kuibu.app.png"
            alt={t({zh: 'kuibu.app 二维码', en: 'QR code for kuibu.app'})}
            width={72}
            height={72}
            style={{
              borderRadius: 'var(--radius-element)',
              display: 'block',
            }}
          />
        </VStack>
      </HStack>
      <HStack
        className="kuibu-footer-brand kuibu-footer-legal"
        justify="start"
        width="100%"
      >
        <Text type="body" color="secondary" justify="start">
          {t({
            zh: `© ${new Date().getFullYear()} 跬步 Kuibu`,
            en: `© ${new Date().getFullYear()} Kuibu`,
          })}
        </Text>
      </HStack>
    </VStack>
  );
}
