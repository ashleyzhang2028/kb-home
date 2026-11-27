import {HStack, VStack} from '@astryxdesign/core/Layout';
import {Text} from '@astryxdesign/core/Text';
import {useI18n} from '../i18n';
import type {CSSProperties} from 'react';

/**
 * 跬步 Kuibu brand lockup: the step-mark as inline SVG (inherits theme text
 * color via currentColor) plus the wordmark and tagline as real HTML text,
 * so they render with the theme's font stack on every system. Text follows
 * the UI language: 跬步/学习 · 成长 · 闪耀 or Kuibu/LEARN · GROW · SHINE.
 */
export function KuibuLogo({height = 34}: {height?: number}) {
  const {lang} = useI18n();
  const wordmark = lang === 'zh' ? '跬步' : 'Kuibu';
  const tagline = lang === 'zh' ? '学习 · 成长 · 闪耀' : 'LEARN · GROW · SHINE';
  return (
    <HStack gap={2} vAlign="center">
      <svg
        viewBox="0 -100 367 332"
        height={height}
        role="img"
        className="kuibu-logo"
        aria-label="跬步 Kuibu"
        style={{display: 'block', width: 'auto'}}>
        <title>跬步 Kuibu</title>
        {/* Four ascending steps */}
        <path
          className="kuibu-logo-step"
          style={{'--step-i': 0} as CSSProperties}
          d="M32 214 V158 Q32 140 50 140 H80 Q98 140 98 158 V214 Z"
          fill="#3978F6"
        />
        <path
          className="kuibu-logo-step"
          style={{'--step-i': 1} as CSSProperties}
          d="M101 214 V123 Q101 105 119 105 H149 Q167 105 167 123 V214 Z"
          fill="#20B98A"
        />
        <path
          className="kuibu-logo-step"
          style={{'--step-i': 2} as CSSProperties}
          d="M170 214 V88 Q170 70 188 70 H218 Q236 70 236 88 V214 Z"
          fill="#8CE2CF"
        />
        <path
          className="kuibu-logo-step"
          style={{'--step-i': 3} as CSSProperties}
          d="M239 214 V53 Q239 35 257 35 H287 Q305 35 305 53 V214 Z"
          fill="#FFB83F"
        />
        {/* Baseline */}
        <rect
          className="kuibu-logo-base"
          x="18"
          y="214"
          width="301"
          height="1"
          rx="7.5"
          fill="currentColor"
        />
        {/* Star on the summit — 2x, scaled about its own center.
            The animated <g> wraps the positioned one so the CSS transform
            never clobbers the SVG transform attribute. */}
        <g transform="translate(0, -30)">
          <g className="kuibu-logo-star">
            <g transform="translate(272, 2) scale(2) translate(-272, -27.5)">
              <path
                d="M272 2 L280 19 L299 21 L285 34 L289 53 L272 43 L255 53 L259 34 L245 21 L264 19 Z"
                fill="#FF805E"
              />
            </g>
          </g>
          {/* Sparkles — three rays radiating at the star's right:
              upper-right (↗), right (→), lower-right (↘) */}
          <g className="kuibu-logo-sparkle">
            <path
              d="M346 -25 L358 -33 M344 3 L360 3 M346 31 L356 43"
              fill="none"
              stroke="#FFB83F"
              strokeWidth={8}
              strokeLinecap="round"
            />
          </g>
        </g>
      </svg>
      <VStack gap={0.5} hAlign="start">
        <Text
          type="body"
          color="primary"
          className="kuibu-logo-text"
          style={{
            fontSize: Math.round(height * 0.62),
            fontWeight: 800,
            lineHeight: 1.05,
            letterSpacing: 2,
          }}>
          {wordmark}
        </Text>
        <Text
          type="body"
          color="secondary"
          className="kuibu-logo-tagline"
          style={{
            fontSize: Math.max(10, Math.round(height * 0.24)),
            fontWeight: 700,
            lineHeight: 1,
            letterSpacing: '0.18em',
          }}>
          {tagline}
        </Text>
      </VStack>
    </HStack>
  );
}
