import { SpellDemo } from '@/features/spell-demo/SpellDemo';
import { gadgets, lineup } from '@/features/spell-demo/scenes/stand';
import styles from '../spell-demos/SpellDemosPage.module.css';

const VARIANTS = [
  { title: '1. Кубик с приметой (советую)', scene: lineup('part') },
  { title: '2. Сборка из кубов', scene: lineup('built') },
  { title: '3. Гладкий кубик со знаком', scene: lineup('sign') },
  { title: 'Приспособления на Заклинателе', scene: gadgets() },
];

/** Temporary stand: how automatons and devices look in the demos. */
export function StandPage() {
  return (
    <div className={styles.page}>
      <h1>Вид автоматонов</h1>
      <div className={styles.grid}>
        {VARIANTS.map(({ title, scene }) => (
          <article key={title} className={styles.item}>
            <h3 className={styles.name}>{title}</h3>
            <SpellDemo scene={scene} spell={{ name: title }} title={false} />
          </article>
        ))}
      </div>
    </div>
  );
}
