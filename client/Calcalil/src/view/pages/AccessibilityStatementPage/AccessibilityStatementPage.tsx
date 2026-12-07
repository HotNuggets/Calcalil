import { Link } from 'react-router-dom'
import styles from '../PrivacyPolicyPage/LegalPage.module.scss'
import PageHeader from '../../components/HeaderComponent/PageHeader/PageHeader'

const AccessibilityStatementPage = () => {
  return (
    <div className={styles.container}>
      <div className={styles.content}>
        <PageHeader />

        <h1 className={styles.title}>הצהרת נגישות – CalCalil</h1>
        <p className={styles.lastUpdated}>עודכן לאחרונה: {new Date().toLocaleDateString('he-IL')}</p>

        <section className={styles.section}>
          <h2>מחויבות לנגישות</h2>
          <p>
            אנו ב-CalCalil רואים חשיבות רבה במתן שירות שוויוני לכלל המשתמשים, ובכלל זה לאנשים עם מוגבלות.
            אנו פועלים להנגיש את האתר כך שיהיה נוח וקל לשימוש עבור כולם.
          </p>
        </section>

        <section className={styles.section}>
          <h2>רמת הנגישות באתר</h2>
          <p>
            האתר פותח בשאיפה לעמוד בדרישות תקנות שוויון זכויות לאנשים עם מוגבלות (התאמות נגישות לשירות),
            התשע"ג-2013, ובהתאם לתקן הישראלי ת"י 5568 המבוסס על הנחיות WCAG 2.1 ברמה AA.
          </p>
        </section>

        <section className={styles.section}>
          <h2>התאמות הנגישות באתר</h2>
          <p>בכל עמוד באתר מופיע כפתור "נגישות" צף, הפותח תפריט עם האפשרויות הבאות:</p>
          <ul>
            <li>הגדלה והקטנה של גודל הטקסט</li>
            <li>מצב ניגודיות גבוהה</li>
            <li>תצוגה בגווני אפור</li>
            <li>היפוך צבעים</li>
            <li>הדגשת קישורים</li>
            <li>מעבר לגופן קריא</li>
            <li>הגדלת ריווח בין שורות, אותיות ומילים</li>
            <li>עצירת אנימציות ותנועה</li>
            <li>סמן עכבר מוגדל</li>
            <li>הדגשת הרכיב הממוקד בעת ניווט במקלדת</li>
            <li>איפוס כל הגדרות הנגישות</li>
          </ul>
          <p>
            ההגדרות נשמרות בדפדפן ונשארות בתוקף גם במעבר בין עמודים ובביקורים חוזרים.
            בנוסף, ניתן לנווט בתפריט הנגישות באמצעות המקלדת (Tab, Enter, ו-Esc לסגירה), והוא מותאם לקוראי מסך.
          </p>
        </section>

        <section className={styles.section}>
          <h2>מגבלות ידועות</h2>
          <p>
            למרות מאמצינו, ייתכן שחלקים מסוימים באתר טרם הונגשו במלואם. בפרט, גרפים ותרשימים אינטראקטיביים
            (למשל בעמודי S&amp;P 500, נאסד"ק וסיכומי הוצאות) עשויים שלא להיות נגישים באופן מלא לקוראי מסך.
            אנו ממשיכים לפעול לשיפור הנגישות באופן שוטף.
          </p>
        </section>

        <section className={styles.section}>
          <h2>פנייה בנושא נגישות</h2>
          <p>
            נתקלתם בבעיית נגישות או שיש לכם הצעה לשיפור? נשמח לשמוע מכם.
            ניתן לפנות אלינו דרך <Link to="/contact">עמוד יצירת הקשר</Link>, ואנו נשתדל להשיב ולטפל בפנייה בהקדם.
          </p>
          <p>כדי שנוכל לטפל בפנייה ביעילות, נא לציין את תיאור הבעיה, העמוד בו נתקלתם בה, והדפדפן או הטכנולוגיה המסייעת בה השתמשתם.</p>
        </section>
      </div>
    </div>
  )
}

export default AccessibilityStatementPage
