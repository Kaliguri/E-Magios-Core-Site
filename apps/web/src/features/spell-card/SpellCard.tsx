import { useState } from 'react';
import type { Spell } from '@/entities/compendium/types';
import { getScene } from '@/features/spell-demo/scenes';
import { SpellDemo } from '@/features/spell-demo/SpellDemo';
import { readSpell } from './model';
import { Cost, Facts, Frames, Heading, Rolls, Rules, Story } from './parts';
import styles from './SpellCard.module.css';

export type CardLayout = 'console' | 'cinema' | 'grimoire';

/** Full spell card. The three layouts share the parts and differ only in their places. */
export function SpellCard({ spell, layout }: { spell: Spell; layout: CardLayout }) {
  const model = readSpell(spell);
  const scene = getScene(spell.id);
  const [seek, setSeek] = useState<{ at: number } | null>(null);

  const demo = scene && (
    <div className={styles.demo}>
      <SpellDemo key={spell.id} scene={scene} spell={spell} seek={seek} title={false} />
    </div>
  );
  const frames = scene && (
    <section className={styles.shots}>
      <h2>Кадры</h2>
      <Frames scene={scene} spell={spell} onPick={(at) => setSeek({ at })} />
    </section>
  );
  const heading = <Heading model={model} />;
  const cost = <Cost model={model} />;
  const facts = <Facts model={model} />;
  const rolls = <Rolls spell={spell} model={model} />;
  const story = <Story spell={spell} model={model} />;
  const rules = <Rules spell={spell} model={model} />;
  const className = [styles.card, styles[layout], scene ? '' : styles.still].join(' ');
  const style = { '--school': model.color } as React.CSSProperties;

  if (layout === 'cinema') {
    return (
      <article className={className} style={style}>
        <div className={styles.top}>
          {heading}
          {cost}
        </div>
        {demo}
        {facts}
        <div className={styles.columns}>
          {story}
          {rules}
        </div>
        {frames}
        <div className={styles.dock}>{rolls}</div>
      </article>
    );
  }
  if (layout === 'grimoire') {
    return (
      <article className={className} style={style}>
        <aside className={styles.panel}>
          {heading}
          {cost}
          {facts}
          {rolls}
        </aside>
        <div className={styles.page}>
          {story}
          {rules}
          {demo}
          {frames}
        </div>
      </article>
    );
  }
  return (
    <article className={className} style={style}>
      {demo}
      <aside className={styles.panel}>
        {heading}
        {cost}
        {facts}
        {rolls}
        {frames}
      </aside>
      <div className={styles.text}>
        {story}
        {rules}
      </div>
    </article>
  );
}
