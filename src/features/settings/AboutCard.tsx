// The Settings about card: the community logo and the disclaimer (spec section 4).
import { siteInfo } from '../../config/site';
import styles from './settings.module.css';
import { Card } from './SettingsCard';

export function AboutCard() {
  return (
    <Card title="About">
      <div className={styles.about}>
        <img src="./community/ccc-parchment.png" alt="Community Created Content" width={96} height={96} />
        <div>
          <p><strong>{siteInfo.name}</strong>. {siteInfo.description}</p>
          <p>{siteInfo.disclaimer}</p>
          <p className={styles.small}>Free to use. Character data, icons and jinxes come from the official release data. Everything is stored only in this browser; nothing is sent anywhere.</p>
        </div>
      </div>
    </Card>
  );
}
