import { Link, type Href } from 'expo-router';

import { AppText } from './AppText';
import { Touchable } from './Touchable';
import { space, touch } from '@/theme/tokens';

/** Tautan teks emas tua dengan target sentuh 44 dan cincin fokus yang sama dengan kontrol lain. */
export function TextLink({ href, label }: { href: Href; label: string }) {
  return (
    <Link href={href} asChild>
      <Touchable role="link" aria-label={label}
        style={{ minHeight: touch.min, justifyContent: 'center', paddingHorizontal: space.sm, borderRadius: 8 }}>
        <AppText variant="link" tone="goldDeep">{label}</AppText>
      </Touchable>
    </Link>
  );
}
