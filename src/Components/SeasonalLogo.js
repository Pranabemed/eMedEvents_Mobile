import React, { memo } from 'react';
import { Image, StyleSheet } from 'react-native';
import Imagepath from '../Themes/Imagepath';
import { useChristmasSeason } from '../Utils/Helpers/ChristmasSeason';

const SMALL_LOGO_WIDTH_SCALE = 1.3;
const SMALL_LOGO_HEIGHT_SCALE = 1.2;
const BIG_LOGO_ASPECT_RATIO = 1024 / 281;
const BIG_LOGO_SCALE = 1.18;

/** Preserve each logo's normal source, sizing and accessibility outside the season. */
function SeasonalLogo({ source, variant = 'large', style, festiveScale, ...props }) {
  const festive = useChristmasSeason();
  const festiveSource = variant === 'small' ? Imagepath.SmallLogo : Imagepath.BigLogo;

  let resolvedStyle = style;
  if (festive && variant === 'small') {
    const flat = StyleSheet.flatten(style) || {};
    const baseWidth = typeof flat.width === 'number' ? flat.width : 40;
    const baseHeight = typeof flat.height === 'number' ? flat.height : 40;
    resolvedStyle = [
      style,
      {
        width: Math.round(baseWidth * SMALL_LOGO_WIDTH_SCALE),
        height: Math.round(baseHeight * SMALL_LOGO_HEIGHT_SCALE),
      },
    ];
  } else if (festive) {
    const flat = StyleSheet.flatten(style) || {};
    if (typeof flat.width === 'number' || typeof flat.height === 'number') {
      const fittedWidth = typeof flat.height === 'number'
        ? Math.round(flat.height * BIG_LOGO_ASPECT_RATIO)
        : flat.width;
      const baseWidth = typeof flat.width === 'number'
        ? Math.min(flat.width, fittedWidth)
        : fittedWidth;
      const scaleFactor = typeof festiveScale === 'number' ? festiveScale : BIG_LOGO_SCALE;
      const targetWidth = Math.round(baseWidth * scaleFactor);
      const targetHeight = Math.round(targetWidth / BIG_LOGO_ASPECT_RATIO);
      resolvedStyle = [
        style,
        {
          width: targetWidth,
          height: targetHeight,
          maxWidth: '92%',
        },
      ];
    }
  }

  return <Image {...props} style={resolvedStyle} source={festive ? festiveSource : source} />;
}
export default memo(SeasonalLogo);
